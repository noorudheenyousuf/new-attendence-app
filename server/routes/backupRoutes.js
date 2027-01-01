const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const { sanitizeMongoObject } = require('../utils/caseHelper');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const Student = require('../models/Student');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const AppSettings = require('../models/AppSettings');
const ActivityLog = require('../models/ActivityLog');
const Message    = require('../models/Message');
const Timetable  = require('../models/Timetable');
const Announcement = require('../models/Announcement');
const Event = require('../models/Event');
const LeaveRequest = require('../models/LeaveRequest');
const Enrollment = require('../models/Enrollment');
const PromotionBatch = require('../models/PromotionBatch');
const { attendancePercent } = require('../utils/attendancePercent');
const authMiddleware = require('../middleware/auth');
const adminMiddleware = require('../middleware/admin');
const { restoreBackup } = require('../utils/backupRestore');
const { ensureClassSubjects } = require('../utils/subjectSync');
const { todayIso } = require('../utils/dateHelper');
const { yearLabel, yearStartOf, startOfLabel, yearRange, yearPeriod, shiftDay } = require('../utils/academicYear');
const { isIsoDate } = require('../utils/dateHelper');
const { isCloudinaryConfigured, photoUsage } = require('../services/uploadService');

// A free Atlas cluster holds 512 MB of data and indexes together
const STORAGE_LIMIT_MB = Number(process.env.STORAGE_LIMIT_MB) || 512;

function csvEscape(val) {
  if (val === null || val === undefined) return '';
  let str = String(val);
  // Neutralize CSV / Spreadsheet Formula Injection (=, +, -, @, tab, CR) except pure numbers
  if (/^[=+\-@\t\r]/.test(str) && !/^-?\d+(\.\d+)?%?$/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(headers, rows) {
  const headerLine = headers.map(csvEscape).join(',');
  const bodyLines = rows.map(row => row.map(csvEscape).join(','));
  // Prepend UTF-8 BOM (\uFEFF) so Excel opens Malayalam/Unicode names cleanly
  return '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
}

// 02-Jun-2025, as used in file names
const fileDate = iso => {
  const [y, m, d] = String(iso).split('-');
  return `${d}-${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]}-${y}`;
};

// The first and last attendance date inside a file, or the day it was made when it has none
const coverage = attendance => {
  const dates = attendance.map(a => a.date).filter(Boolean).sort();
  return dates.length ? `${fileDate(dates[0])}_to_${fileDate(dates[dates.length - 1])}` : `as_of_${fileDate(todayIso())}`;
};

// Students deleted since, who have records in this attendance, as they were when deleted
async function removedStudents(current, attendance) {
  const attended = new Set(attendance.flatMap(a => (a.records || []).map(r => String(r.studentId))));
  current.forEach(s => attended.delete(String(s.studentId)));
  if (!attended.size) return [];
  const logs = await ActivityLog.find({ entityType: 'student', action: /^(Private )?Student Deleted:/, isUndone: { $ne: true } })
    .sort({ createdAt: -1 }).select('previousState createdAt').lean();
  const found = [];
  for (const log of logs) {
    const student = log.previousState;
    if (student && attended.delete(String(student.studentId))) found.push({ ...student, removed: true, removedAt: log.createdAt });
  }
  return found;
}

// Only allow Admin to access Backup Export & Import/Restore
router.use(authMiddleware);
router.use(adminMiddleware);
// Backups can be large, so the higher limit applies only after the admin check
router.use(express.json({ limit: '60mb' }));
router.use((req, res, next) => {
  sanitizeMongoObject(req.body);
  next();
});

// @route   GET /api/backup/export
// @desc    Admin export complete database backup as JSON (includes ALL data including private workspace)
router.get('/export', async (req, res) => {
  try {
    const classes = await Class.find().lean();
    const subjects = await Subject.find().lean();
    const students = await Student.find().lean();
    const teachers = await User.find().select('-password').lean();
    const attendance = await Attendance.find().lean();
    const settings = await AppSettings.findOne().lean();
    const messages     = await Message.find().lean();
    const timetable    = await Timetable.find().lean();
    const activityLogs = await ActivityLog.find().lean();
    const [enrollments, promotionBatches, announcements, events, leaveRequests] = await Promise.all([
      Enrollment.find().lean(),
      PromotionBatch.find().lean(),
      Announcement.find().lean(),
      Event.find().lean(),
      LeaveRequest.find().lean()
    ]);

    const privateClasses  = classes.filter(c => c.isPrivate);
    const privateSubjects = subjects.filter(s => s.isPrivate);
    const privateStudents = students.filter(s => s.isPrivate);

    const backupData = {
      appName: (settings && settings.appName) ? settings.appName : 'REGISTERLY',
      exportDate: new Date().toISOString(),
      version: '2.1',
      classes,
      subjects,
      students,
      teachers,
      attendance,
      messages,
      timetable,
      activityLogs,
      enrollments,
      promotionBatches,
      announcements,
      events,
      leaveRequests,
      settings,
      privateWorkspace: {
        classes: privateClasses,
        subjects: privateSubjects,
        students: privateStudents,
        count: {
          classes: privateClasses.length,
          subjects: privateSubjects.length,
          students: privateStudents.length
        }
      }
    };

    await ActivityLog.create({
      action: 'Database Backup Exported',
      details: `${students.length} Students (incl. ${privateStudents.length} private), ${teachers.length} Teachers, ${classes.length} Classes (incl. ${privateClasses.length} private), ${subjects.length} Subjects (incl. ${privateSubjects.length} private), ${attendance.length} Attendance Records`,
      performedBy: (req.user && req.user.name) ? req.user.name : 'Admin',
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: (req.user && req.user.role) ? req.user.role : 'admin',
      entityType: 'backup',
      canUndo: false
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="REGISTERLY_backup_${coverage(backupData.attendance || [])}_saved_${fileDate(todayIso())}.json"`);
    res.send(JSON.stringify(backupData));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/backup/import
// @desc    Admin import / restore database from JSON file (preserves private workspace data)
router.post('/import', async (req, res) => {
  try {
    if (req.body && req.body.archiveType) {
      return res.status(400).json({ success: false, message: 'This is a year file. Open it from Storage. Restore needs a Full Backup file.' });
    }
    const { classes, subjects, students, teachers, attendance } = req.body || {};
    await restoreBackup(req.body || {}, req.user._id);
    // The restored records may not be in the year files downloaded before
    await AppSettings.updateMany({}, { $set: { yearBackups: [], lastYearBackupAt: null, lastYearBackupYear: '' } });
    await ensureClassSubjects();

    const privateStudentsCount = Array.isArray(students) ? students.filter(s => s.isPrivate).length : 0;
    const privateClassesCount = Array.isArray(classes) ? classes.filter(c => c.isPrivate).length : 0;

    await ActivityLog.create({
      action: 'Database Backup Restored',
      details: `${students ? students.length : 0} Students (incl. ${privateStudentsCount} private), ${teachers ? teachers.length : 0} Teachers, ${classes ? classes.length : 0} Classes (incl. ${privateClassesCount} private), ${subjects ? subjects.length : 0} Subjects, ${attendance ? attendance.length : 0} Attendance restored`,
      performedBy: (req.user && req.user.name) ? req.user.name : 'Admin',
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: (req.user && req.user.role) ? req.user.role : 'admin',
      entityType: 'backup',
      canUndo: false
    });

    res.json({
      success: true,
      message: 'Database backup imported successfully. All data including private workspaces restored.'
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/backup/year-archive
// @desc    Download Academic Year-End JSON Snapshot (for Library Backup & Offline Archive Viewer) + stamp AppSettings
router.get('/year-archive', async (req, res) => {
  try {
    let settings = await AppSettings.findOne();
    if (!settings) settings = await AppSettings.create({});

    const academicYear = (req.query.year && String(req.query.year).trim())
      || settings.currentAcademicYear
      || '2026-27';
    const start = startOfLabel(academicYear);
    if (start === null) return res.status(400).json({ success: false, message: 'Year must look like 2026-27' });

    const archivedAt = new Date();
    const [classes, subjects, students, teachers, attendance, enrollments, promotionBatches] = await Promise.all([
      Class.find().sort({ order: 1, name: 1 }).lean(),
      Subject.find().lean(),
      Student.find().sort({ class: 1, roll: 1 }).lean(),
      User.find().select('-password').lean(),
      Attendance.find({ date: yearRange(start, settings.yearEnds) }).sort({ date: 1 }).lean(),
      Enrollment.find({ academicYear }).lean(),
      PromotionBatch.find().sort({ createdAt: -1 }).limit(20).lean()
    ]);

    // Pre-compute attendance summary per student for instant offline viewing
    const studentStatsMap = new Map();
    for (const att of attendance) {
      if (!Array.isArray(att.records)) continue;
      for (const rec of att.records) {
        const key = `${Boolean(att.isPrivate)}|${(att.ownerEmail || '').toLowerCase()}|${String(rec.studentId)}`;
        if (!studentStatsMap.has(key)) {
          studentStatsMap.set(key, { sessions: 0, present: 0, absent: 0, leave: 0 });
        }
        const st = studentStatsMap.get(key);
        st.sessions++;
        if (rec.status === 'P') st.present++;
        else if (rec.status === 'A') st.absent++;
        else if (rec.status === 'L') st.leave++;
      }
    }

    const enrichedStudents = students.map(s => {
      const key = `${Boolean(s.isPrivate)}|${(s.ownerEmail || '').toLowerCase()}|${String(s.studentId)}`;
      const st = studentStatsMap.get(key) || { sessions: 0, present: 0, absent: 0, leave: 0 };
      const percentage = attendancePercent(st.present, st.absent);
      return {
        ...s,
        attendanceSessions: st.sessions,
        attendancePresent: st.present,
        attendanceAbsent: st.absent,
        attendanceLeave: st.leave,
        attendancePercentage: percentage
      };
    });

    const archiveData = {
      archiveType: 'REGISTERLY_YEAR_ARCHIVE',
      version: '3.0',
      academicYear,
      period: yearPeriod(start, settings.yearEnds),
      appName: settings.appName || 'REGISTERLY',
      schoolName: settings.schoolName || '',
      exportDate: new Date().toISOString(),
      counts: {
        classes: classes.length,
        subjects: subjects.length,
        students: enrichedStudents.length,
        activeStudents: enrichedStudents.filter(s => !s.lifecycleStatus || s.lifecycleStatus === 'active').length,
        alumni: enrichedStudents.filter(s => s.lifecycleStatus === 'alumni').length,
        tc: enrichedStudents.filter(s => s.lifecycleStatus === 'tc').length,
        attendanceSessions: attendance.length
      },
      classes,
      subjects,
      students: enrichedStudents,
      // Kept apart, so that restoring this file never brings a deleted student back
      removedStudents: await removedStudents(students, attendance),
      teachers,
      attendance,
      enrollments,
      promotionBatches,
      settings: settings.toObject()
    };

    settings.lastYearBackupAt = archivedAt;
    settings.lastYearBackupYear = academicYear;
    settings.yearBackups = [...settings.yearBackups.filter(b => b.year !== academicYear), { year: academicYear, at: archivedAt }];
    await settings.save();

    await ActivityLog.create({
      action: `Year-End Archive Exported (${academicYear})`,
      details: `${enrichedStudents.length} Students, ${classes.length} Classes, ${attendance.length} Attendance Sessions`,
      performedBy: (req.user && req.user.name) ? req.user.name : 'Admin',
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: (req.user && req.user.role) ? req.user.role : 'admin',
      entityType: 'backup',
      canUndo: false
    });

    const safeYear = academicYear.replace(/[^a-zA-Z0-9_-]/g, '-');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="REGISTERLY_Archive_${safeYear}_${coverage(attendance)}.json"`);
    res.send(JSON.stringify(archiveData, null, 2));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/backup/year-csv?type=students|attendance|alumni
// @desc    Export Excel-ready CSV with UTF-8 BOM (Malayalam-safe)
router.get('/year-csv', async (req, res) => {
  try {
    const type = String(req.query.type || 'students').toLowerCase();
    const settings = await AppSettings.findOne().lean();
    const academicYear = String(req.query.year || (settings && settings.currentAcademicYear) || '2026-27').trim();
    const start = startOfLabel(academicYear);
    const safeYear = academicYear.replace(/[^a-zA-Z0-9_-]/g, '-');

    const students = await Student.find({ isPrivate: { $ne: true }, registrationStatus: { $ne: 'pending' } })
      .sort({ class: 1, roll: 1 })
      .lean();

    if (type === 'alumni') {
      const exited = students.filter(s => s.lifecycleStatus === 'alumni' || s.lifecycleStatus === 'tc');
      const headers = [
        'Student ID', 'Name', 'Status', 'Exit Year', 'Last Class', 'Last Roll',
        'TC Number', 'Exit Date', 'Reason', 'Father Name', 'Father Mobile', 'Place'
      ];
      const rows = exited.map(s => [
        s.studentId,
        s.name,
        (s.lifecycleStatus || '').toUpperCase(),
        (s.exitInfo && s.exitInfo.exitYear) || '',
        (s.exitInfo && s.exitInfo.lastClass) || s.class || '',
        (s.exitInfo && s.exitInfo.lastRoll) || s.roll || '',
        (s.exitInfo && s.exitInfo.tcNumber) || '',
        (s.exitInfo && s.exitInfo.exitDate) || '',
        (s.exitInfo && s.exitInfo.reason) || '',
        (s.familyDetails && s.familyDetails.fatherName) || '',
        (s.familyDetails && s.familyDetails.fatherMobile) || '',
        (s.address && s.address.place) || ''
      ]);
      const csv = buildCsv(headers, rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="REGISTERLY_Alumni_TC_${safeYear}_as_of_${fileDate(todayIso())}.csv"`);
      return res.send(csv);
    }

    const attendance = await Attendance.find({ isPrivate: { $ne: true }, ...(start === null ? {} : { date: yearRange(start, settings && settings.yearEnds) }) }, 'records date').lean();
    const statsMap = new Map();
    for (const att of attendance) {
      if (!Array.isArray(att.records)) continue;
      for (const rec of att.records) {
        const sid = String(rec.studentId);
        if (!statsMap.has(sid)) statsMap.set(sid, { sessions: 0, present: 0, absent: 0, leave: 0 });
        const st = statsMap.get(sid);
        st.sessions++;
        if (rec.status === 'P') st.present++;
        else if (rec.status === 'A') st.absent++;
        else if (rec.status === 'L') st.leave++;
      }
    }

    const activeStudents = students.filter(s => !s.lifecycleStatus || s.lifecycleStatus === 'active');

    if (type === 'attendance') {
      const headers = [
        'Academic Year', 'Student ID', 'Class', 'Roll No', 'Name', 'Rank',
        'Total Sessions', 'Present', 'Absent', 'Leave', 'Attendance %'
      ];
      // Students who left later still belong to the year they attended
      const gone = await removedStudents(students, attendance);
      const rows = [...students, ...gone].filter(s => statsMap.has(String(s.studentId))).map(s => {
        const st = statsMap.get(String(s.studentId)) || { sessions: 0, present: 0, absent: 0, leave: 0 };
        const percent = attendancePercent(st.present, st.absent);
        const pct = percent === null ? '' : `${percent}%`;
        return [
          academicYear,
          s.studentId,
          s.class,
          s.roll,
          s.name,
          (s.academicStatus && s.academicStatus.rank) || '',
          st.sessions,
          st.present,
          st.absent,
          st.leave,
          pct
        ];
      });
      const csv = buildCsv(headers, rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="REGISTERLY_Attendance_Summary_${safeYear}_${coverage(attendance)}.csv"`);
      return res.send(csv);
    }

    // Default: type === 'students'
    const headers = [
      'Student ID', 'Class', 'Roll No', 'Name', 'Rank', 'Gender', 'DOB', 'Blood Group',
      'Admission No', 'Father Name', 'Father Mobile', 'Mother Name', 'Place', 'District', 'Attendance %'
    ];
    const rows = activeStudents.map(s => {
      const st = statsMap.get(String(s.studentId)) || { sessions: 0, present: 0 };
      const pct = st.sessions > 0 ? `${((st.present / st.sessions) * 100).toFixed(1)}%` : '';
      return [
        s.studentId,
        s.class,
        s.roll,
        s.name,
        (s.academicStatus && s.academicStatus.rank) || '',
        (s.personalDetails && s.personalDetails.gender) || '',
        (s.personalDetails && s.personalDetails.dob) || '',
        (s.personalDetails && s.personalDetails.bloodGroup) || '',
        (s.academicStatus && s.academicStatus.admissionNo) || '',
        (s.familyDetails && s.familyDetails.fatherName) || '',
        (s.familyDetails && s.familyDetails.fatherMobile) || '',
        (s.familyDetails && s.familyDetails.motherName) || '',
        (s.address && s.address.place) || '',
        (s.address && s.address.district) || '',
        pct
      ];
    });
    const csv = buildCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="REGISTERLY_Students_${safeYear}_as_of_${fileDate(todayIso())}.csv"`);
    return res.send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/backup/storage
// @desc    How much of the database is used, by what, and the attendance of each school year
router.get('/storage', async (req, res) => {
  try {
    const db = mongoose.connection.db;
    const [stats, collections, settings, months] = await Promise.all([
      db.command({ dbStats: 1 }),
      db.listCollections({}, { nameOnly: true }).toArray(),
      AppSettings.findOne().lean(),
      Attendance.aggregate([{
        $group: {
          _id: '$date',
          sessions: { $sum: 1 },
          bytes: { $sum: { $bsonSize: '$$ROOT' } },
          changed: { $max: '$updatedAt' },
          open: { $sum: { $cond: [{ $eq: ['$isPrivate', true] }, 0, 1] } }
        }
      }])
    ]);

    const sizes = await Promise.all(collections.filter(c => !c.name.startsWith('system.')).map(async ({ name }) => {
      const [info] = await db.collection(name).aggregate([{ $collStats: { storageStats: {} } }]).toArray();
      return { name, bytes: info.storageStats.size, count: info.storageStats.count };
    }));
    const of = name => sizes.find(c => c.name === name) || { bytes: 0, count: 0 };
    const main = [
      { key: 'index', label: 'Search index', bytes: stats.indexSize },
      { key: 'logs', label: 'Activity log', ...of(ActivityLog.collection.name) },
      { key: 'attendance', label: 'Attendance', ...of(Attendance.collection.name) },
      { key: 'students', label: 'Students', ...of(Student.collection.name) }
    ];
    const used = stats.dataSize + stats.indexSize;
    const rest = Math.max(0, used - main.reduce((sum, part) => sum + part.bytes, 0));

    const ends = (settings && settings.yearEnds) || [];
    const current = (settings && settings.currentAcademicYear) || '2026-27';
    const currentStart = startOfLabel(current) ?? yearStartOf(todayIso(), ends);
    const saved = new Map(((settings && settings.yearBackups) || []).map(b => [b.year, b.at]));
    const empty = () => ({ sessions: 0, bytes: 0, open: 0, changed: null });
    const years = new Map([[currentStart, empty()], [currentStart - 1, empty()]]);
    for (const m of months) {
      const start = yearStartOf(m._id, ends);
      const y = years.get(start) || empty();
      y.sessions += m.sessions;
      y.bytes += m.bytes;
      y.open += m.open;
      if (m.changed > y.changed) y.changed = m.changed;
      years.set(start, y);
    }

    res.json({
      success: true,
      data: {
        used,
        limit: STORAGE_LIMIT_MB * 1024 * 1024,
        parts: [...main.map(({ key, label, bytes, count }) => ({ key, label, bytes, count })), { key: 'other', label: 'Classes, subjects, other', bytes: rest }],
        years: [...years].sort((a, b) => b[0] - a[0]).map(([start, y]) => {
          const year = yearLabel(start);
          const savedAt = saved.get(year) || null;
          return {
            year,
            ...yearPeriod(start, ends),
            sessions: y.sessions,
            bytes: y.bytes,
            current: start >= currentStart,
            // The running year and the one before it always stay in the app
            kept: start >= currentStart - 1,
            savedAt,
            canDelete: start < currentStart - 1 && y.open > 0 && Boolean(savedAt) && !(y.changed > savedAt)
          };
        })
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/backup/photos
// @desc    How much of the photo store (Cloudinary) is used
router.get('/photos', async (req, res) => {
  if (!isCloudinaryConfigured()) return res.json({ success: true, data: { configured: false } });
  try {
    const usage = await photoUsage();
    const part = name => ({ amount: Number(usage[name]?.usage) || 0, credits: Number(usage[name]?.credits_usage) || 0 });
    res.json({
      success: true,
      data: {
        configured: true,
        plan: usage.plan || '',
        photos: Number(usage.resources) || 0,
        storage: part('storage'),
        bandwidth: part('bandwidth'),
        transformations: part('transformations'),
        used: Number(usage.credits?.usage) || 0,
        limit: Number(usage.credits?.limit) || 0
      }
    });
  } catch (error) {
    console.error('[Photo Usage]', error.error?.message || error.message);
    res.status(502).json({ success: false, message: 'Could not read the photo storage. Try again later.' });
  }
});

// @route   PUT /api/backup/years/:year
// @desc    Choose the first and last day of a school year; its neighbours move with it
router.put('/years/:year', async (req, res) => {
  try {
    const start = startOfLabel(req.params.year);
    const { from, to } = req.body || {};
    if (start === null || !isIsoDate(from) || !isIsoDate(to)) {
      return res.status(400).json({ success: false, message: 'Choose both dates' });
    }
    if (Number(from.slice(0, 4)) !== start || Number(to.slice(0, 4)) !== start + 1) {
      return res.status(400).json({ success: false, message: `${req.params.year} must start in ${start} and end in ${start + 1}` });
    }
    const settings = (await AppSettings.findOne()) || new AppSettings();
    const changed = [{ start: start - 1, end: shiftDay(from, -1) }, { start, end: to }];
    settings.yearEnds = [...settings.yearEnds.filter(e => e.start !== start - 1 && e.start !== start), ...changed];
    // Files saved with the old dates no longer hold exactly these years
    const moved = [start - 1, start, start + 1].map(yearLabel);
    settings.yearBackups = settings.yearBackups.filter(b => !moved.includes(b.year));
    await settings.save();

    await ActivityLog.create({
      action: `School Year Dates Changed (${req.params.year})`,
      details: `${from} to ${to}`,
      performedBy: (req.user && req.user.name) ? req.user.name : 'Admin',
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: 'admin',
      entityType: 'settings',
      canUndo: false
    });
    res.json({ success: true, message: `${req.params.year}: dates saved`, data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/backup/cleanup-year
// @desc    Delete the attendance of one finished school year, after its file was downloaded
router.post('/cleanup-year', async (req, res) => {
  try {
    const year = String((req.body || {}).year || '').trim();
    const start = startOfLabel(year);
    if (start === null) return res.status(400).json({ success: false, message: 'Choose the year to delete' });

    const settings = await AppSettings.findOne().lean();
    const ends = (settings && settings.yearEnds) || [];
    const currentStart = startOfLabel(settings && settings.currentAcademicYear) ?? yearStartOf(todayIso(), ends);
    if (start >= currentStart - 1) {
      return res.status(400).json({ success: false, message: 'The running year and the one before it are kept in the app' });
    }
    const backup = ((settings && settings.yearBackups) || []).find(b => b.year === year);
    if (!backup) {
      return res.status(400).json({ success: false, message: `Save ${year} first, then delete it` });
    }

    // Private workspace records stay, and so does anything changed after the file was made
    const result = await Attendance.deleteMany({
      date: yearRange(start, ends),
      isPrivate: { $ne: true },
      $or: [{ updatedAt: { $lte: backup.at } }, { updatedAt: { $exists: false } }]
    });

    await ActivityLog.create({
      action: `Attendance Deleted (${year})`,
      details: `${result.deletedCount} attendance sessions of ${year} deleted after its file was saved`,
      performedBy: (req.user && req.user.name) ? req.user.name : 'Admin',
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: (req.user && req.user.role) ? req.user.role : 'admin',
      entityType: 'backup',
      canUndo: false
    });

    res.json({
      success: true,
      message: `Deleted ${result.deletedCount} attendance sessions of ${year}. Students, classes and subjects are unchanged.`,
      data: { deletedCount: result.deletedCount }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
