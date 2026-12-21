const mongoose = require('mongoose');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const Student = require('../models/Student');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const AppSettings = require('../models/AppSettings');
const ActivityLog = require('../models/ActivityLog');
const Message = require('../models/Message');
const Timetable = require('../models/Timetable');
const Enrollment = require('../models/Enrollment');
const PromotionBatch = require('../models/PromotionBatch');
const Announcement = require('../models/Announcement');
const Event = require('../models/Event');
const LeaveRequest = require('../models/LeaveRequest');
const { withTransaction } = require('./transaction');

const lower = value => String(value || '').trim().toLowerCase();
const owner = doc => (doc.isPrivate ? lower(doc.ownerEmail) : '');

// keyOf names the same record in another database when its _id differs; without it only _id is compared
const COLLECTIONS = [
  { field: 'teachers', Model: User, fields: 'email username', keyOf: d => lower(d.email) || lower(d.username) },
  { field: 'classes', Model: Class, fields: 'name isPrivate ownerEmail', keyOf: d => `${owner(d)}|${lower(d.name)}` },
  {
    field: 'subjects',
    Model: Subject,
    fields: 'name assignedClasses isPrivate ownerEmail',
    keyOf: d => `${owner(d)}|${lower(d.name)}|${lower((d.assignedClasses || [])[0])}`
  },
  { field: 'students', Model: Student, fields: 'studentId isPrivate ownerEmail', keyOf: d => `${owner(d)}|${lower(d.studentId)}` },
  {
    field: 'attendance',
    Model: Attendance,
    fields: 'date class subject isPrivate ownerEmail',
    keyOf: d => [owner(d), d.date, lower(d.class), lower(d.subject || 'all')].join('|')
  },
  { field: 'enrollments', Model: Enrollment },
  { field: 'promotionBatches', Model: PromotionBatch },
  { field: 'announcements', Model: Announcement },
  { field: 'events', Model: Event },
  { field: 'leaveRequests', Model: LeaveRequest },
  { field: 'messages', Model: Message },
  { field: 'timetable', Model: Timetable },
  { field: 'activityLogs', Model: ActivityLog }
];

const NEVER_RESTORED = ['_id', '__v', 'password', 'passwordChangedAt', 'resetOtpHash', 'resetOtpExpires', 'resetOtpAttempts'];
const isHexId = value => typeof value === 'string' && /^[0-9a-f]{24}$/i.test(value);

function fail(message) {
  return Object.assign(new Error(message), { statusCode: 400 });
}

function replaceIds(value, idMap) {
  if (typeof value === 'string') return idMap.get(value) || value;
  if (Array.isArray(value)) return value.map(item => replaceIds(item, idMap));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceIds(v, idMap)]));
  }
  return value;
}

// Old backups name the timetable teacher instead of storing the email
async function fillTimetableEmails(slots) {
  if (!slots.some(slot => slot.teacher && !slot.teacherEmail)) return slots;
  const users = await User.find().select('name email').lean();
  return slots
    .map(slot => {
      if (slot.teacherEmail || !slot.teacher) return slot;
      const match = users.find(u => lower(u.name) === lower(slot.teacher));
      return match ? { ...slot, teacherEmail: lower(match.email), teacherId: String(match._id) } : slot;
    })
    .filter(slot => slot.teacherEmail);
}

async function restoreBackup(data, currentUserId) {
  const present = COLLECTIONS.filter(c => data[c.field] !== undefined && data[c.field] !== null);
  if (!['students', 'classes', 'teachers'].some(field => Array.isArray(data[field]))) {
    throw fail('Invalid backup file format');
  }
  for (const { field } of present) {
    if (!Array.isArray(data[field]) || data[field].some(doc => !doc || typeof doc !== 'object' || Array.isArray(doc))) {
      throw fail(`Invalid backup file: "${field}" is damaged`);
    }
  }

  // 1. Decide which _id every record gets here, so links between records can be rewritten
  const idMap = new Map();
  const plan = [];
  for (const { field, Model, fields, keyOf } of present) {
    const docs = Model === Timetable ? await fillTimetableEmails(data[field]) : data[field];
    const existing = await Model.find().select(fields || '_id').lean();
    const knownIds = new Set(existing.map(d => String(d._id)));
    const idByKey = new Map(keyOf ? existing.map(d => [keyOf(d), String(d._id)]) : []);
    const claimed = new Set();
    const items = [];
    for (const doc of docs) {
      const backupId = isHexId(doc._id) ? doc._id : null;
      const key = keyOf ? keyOf(doc) : '';
      const candidates = [backupId && knownIds.has(backupId) ? backupId : null, key ? idByKey.get(key) : null, backupId];
      const id = candidates.find(c => c && !claimed.has(c)) || String(new mongoose.Types.ObjectId());
      claimed.add(id);
      if (backupId) idMap.set(backupId, id);
      items.push({ id, doc });
    }
    plan.push({ field, Model, items });
  }

  // 2. Check and convert everything before the first write
  const writes = await Promise.all(plan.map(async ({ field, Model, items }) => ({
    Model,
    operations: await Promise.all(items.map(async ({ id, doc }) => {
      const source = replaceIds(doc, idMap);
      for (const key of NEVER_RESTORED) delete source[key];
      // The admin running the restore must not lose access
      if (Model === User && id === String(currentUserId)) delete source.role;
      if (Model === User && !source.email) delete source.email;
      const hydrated = new Model({ ...source, _id: id });
      const problems = await hydrated.validate().then(() => ({}), error => error.errors || {});
      const invalid = Object.values(problems)
        .find(err => err.name === 'CastError' || err.kind === 'enum' || err.name === 'ValidationError');
      if (invalid) throw fail(`Invalid backup file: "${field}" is damaged (${invalid.path || 'record'})`);
      const values = hydrated.toObject({ flattenMaps: true });
      const $set = {};
      const $setOnInsert = {};
      for (const [key, value] of Object.entries(values)) {
        if (key === '_id' || value === undefined) continue;
        (key in source ? $set : $setOnInsert)[key] = value;
      }
      return {
        updateOne: {
          filter: { _id: hydrated._id },
          update: {
            ...(Object.keys($set).length ? { $set } : {}),
            ...(Object.keys($setOnInsert).length ? { $setOnInsert } : {})
          },
          upsert: true
        }
      };
    }))
  })));

  // 3. Write it all, or nothing
  await withTransaction(async (session) => {
    for (const { Model, operations } of writes) {
      if (operations.length) await Model.collection.bulkWrite(operations, session ? { session } : {});
    }
    // Promotions made after this backup was taken are reversed by restoring the students, so they must not block a re-run
    const takenAt = new Date(data.exportDate);
    if (data.students && !Number.isNaN(takenAt.getTime())) {
      const later = await PromotionBatch.find({ isUndone: { $ne: true }, createdAt: { $gt: takenAt } })
        .select('_id').session(session).lean();
      const ids = later.map(batch => batch._id);
      await Enrollment.deleteMany({ promotionBatchId: { $in: ids } }).session(session);
      await PromotionBatch.updateMany(
        { _id: { $in: ids } },
        { $set: { isUndone: true, undoneAt: new Date(), undoneBy: 'Backup restore' } }
      ).session(session);
    }
    const { settings } = data;
    if (settings && (settings.appName || settings.schoolName)) {
      const { _id, __v, ...values } = settings;
      await AppSettings.findOneAndUpdate({}, { $set: values }, { upsert: true, session });
    }
  });
}

module.exports = { restoreBackup, COLLECTIONS };
