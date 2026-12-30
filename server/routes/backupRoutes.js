const express = require('express');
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
    res.setHeader('Content-Disposition', `attachment; filename="REGISTERLY_backup_${todayIso()}.json"`);
    res.send(JSON.stringify(backupData));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/backup/import
// @desc    Admin import / restore database from JSON file (preserves private workspace data)
router.post('/import', async (req, res) => {
  try {
    const { classes, subjects, students, teachers, attendance } = req.body || {};
    await restoreBackup(req.body || {}, req.user._id);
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

    const archivedAt = new Date();
    const [classes, subjects, students, teachers, attendance, enrollments, promotionBatches] = await Promise.all([
      Class.find().sort({ order: 1, name: 1 }).lean(),
      Subject.find().lean(),
      Student.find().sort({ class: 1, roll: 1 }).lean(),
      User.find().select('-password').lean(),
      Attendance.find().sort({ date: 1 }).lean(),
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
      teachers,
      attendance,
      enrollments,
      promotionBatches,
      settings: settings.toObject()
    };

    settings.lastYearBackupAt = archivedAt;
    settings.lastYearBackupYear = academicYear;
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
    res.setHeader('Content-Disposition', `attachment; filename="REGISTERLY_Archive_${safeYear}.json"`);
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
    const academicYear = (settings && settings.currentAcademicYear) ? settings.currentAcademicYear : '2026-27';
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
      res.setHeader('Content-Disposition', `attachment; filename="REGISTERLY_Alumni_TC_${safeYear}.csv"`);
      return res.send(csv);
    }

    const attendance = await Attendance.find({ isPrivate: { $ne: true } }, 'records').lean();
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
      const rows = activeStudents.map(s => {
        const st = statsMap.get(String(s.studentId)) || { sessions: 0, present: 0, absent: 0, leave: 0 };
        const pct = st.sessions > 0 ? `${((st.present / st.sessions) * 100).toFixed(1)}%` : '0.0%';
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
      res.setHeader('Content-Disposition', `attachment; filename="REGISTERLY_Attendance_Summary_${safeYear}.csv"`);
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
    res.setHeader('Content-Disposition', `attachment; filename="REGISTERLY_Students_${safeYear}.csv"`);
    return res.send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/backup/cleanup-year
// @desc    Safe Cleanup Gate: purge old Attendance logs ONLY after Year-End JSON Archive has been downloaded
router.post('/cleanup-year', async (req, res) => {
  try {
    const settings = await AppSettings.findOne();
    if (!settings || !settings.lastYearBackupAt) {
      return res.status(400).json({
        success: false,
        message: 'Safe Cleanup Locked: Please download the Full Year JSON Archive first before purging attendance logs.'
      });
    }

    const { beforeDate, includePrivate = false } = req.body || {};
    // Sessions saved after the archive are not in it, so they always stay
    const filter = {
      $or: [{ updatedAt: { $lte: settings.lastYearBackupAt } }, { updatedAt: { $exists: false } }]
    };
    if (!includePrivate) {
      filter.isPrivate = { $ne: true };
    }
    if (beforeDate && String(beforeDate).trim()) {
      filter.date = { $lte: String(beforeDate).trim() };
    }

    const result = await Attendance.deleteMany(filter);

    await ActivityLog.create({
      action: 'Year-End Safe Cleanup Completed',
      details: `Purged ${result.deletedCount} attendance session records to free database space (Backup verified: ${settings.lastYearBackupYear || settings.currentAcademicYear})`,
      performedBy: (req.user && req.user.name) ? req.user.name : 'Admin',
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: (req.user && req.user.role) ? req.user.role : 'admin',
      entityType: 'backup',
      canUndo: false
    });

    res.json({
      success: true,
      message: `Safe Cleanup complete! Removed ${result.deletedCount} attendance records. Students, classes, Alumni & TC directory remain intact.`,
      data: {
        deletedCount: result.deletedCount
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
