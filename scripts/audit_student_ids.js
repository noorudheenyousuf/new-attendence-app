// Reports public student ids stored as text and ids shared by more than one student.
//   node scripts/audit_student_ids.js           report only, changes nothing
//   node scripts/audit_student_ids.js --apply   convert text ids to numbers and give a new id to every
//                                               newer duplicate. Download a backup from the app first.
// Attendance stored under a shared id stays with the oldest student, because it cannot be told apart.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const Student = require('../server/models/Student');
const Attendance = require('../server/models/Attendance');
const Enrollment = require('../server/models/Enrollment');
const LeaveRequest = require('../server/models/LeaveRequest');
const { normalizeStudentId } = require('../server/utils/studentId');

async function audit({ apply = false, log = console.log } = {}) {
  const students = await Student.find({ isPrivate: { $ne: true } })
    .select('studentId name class createdAt').sort({ createdAt: 1, _id: 1 }).lean();
  const groups = new Map();
  for (const s of students) {
    const key = String(normalizeStudentId(s.studentId));
    groups.set(key, [...(groups.get(key) || []), s]);
  }
  const asText = students.filter(s => typeof s.studentId === 'string' && typeof normalizeStudentId(s.studentId) === 'number');
  const shared = [...groups].filter(([, list]) => list.length > 1);

  log(`Students checked: ${students.length}`);
  log(`Ids stored as text: ${asText.length}`);
  log(`Ids used by more than one student: ${shared.length}`);
  for (const [id, list] of shared) log(`  ${id}: ${list.map(s => `${s.name} (${s.class})`).join(', ')}`);
  if (!apply) {
    log('Report only. Nothing was changed.');
    return { asText: asText.length, shared: shared.length };
  }

  const setId = async (student, id) => {
    await Student.collection.updateOne({ _id: student._id }, { $set: { studentId: id } });
    await Enrollment.updateMany({ studentRef: student._id }, { $set: { studentId: id } });
    await LeaveRequest.updateMany({ studentRef: student._id }, { $set: { studentId: id } });
  };
  for (const s of asText) await setId(s, normalizeStudentId(s.studentId));
  const sessions = await Attendance.find({ isPrivate: { $ne: true }, 'records.studentId': { $type: 'string' } });
  for (const session of sessions) {
    session.records.forEach(r => { r.studentId = normalizeStudentId(r.studentId); });
    session.markModified('records');
    await session.save();
  }
  for (const [id, list] of shared) {
    for (const s of list.slice(1)) {
      const newId = await Student.getNextStudentId();
      await setId(s, newId);
      log(`  ${s.name} (${s.class}): ${id} -> ${newId}`);
    }
  }
  log('Done.');
  return { asText: asText.length, shared: shared.length };
}

module.exports = { audit };

if (require.main === module) {
  mongoose.connect(process.env.MONGODB_URI, { autoIndex: false })
    .then(() => audit({ apply: process.argv.includes('--apply') }))
    .catch(error => { console.error(error.message); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
}
