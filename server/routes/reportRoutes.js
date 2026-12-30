const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const authMiddleware = require('../middleware/auth');
const staffMiddleware = require('../middleware/staff');
const { caseInsensitiveRegex } = require('../utils/caseHelper');
const { attendancePercent } = require('../utils/attendancePercent');
const { studentIdVariants } = require('../utils/studentId');

router.use(authMiddleware, staffMiddleware);

// Keeps every private workspace apart: a filter for the students and attendance this user may read, or null for none
function reportScope(req) {
  const isAdmin = Boolean(req.user && req.user.role === 'admin');
  const userEmail = (req.user && req.user.email) ? req.user.email.toLowerCase().trim() : '';
  if (req.query.scope === 'private') {
    if (!userEmail && !isAdmin) return null;
    return isAdmin && !userEmail ? { isPrivate: true } : { isPrivate: true, ownerEmail: userEmail };
  }
  if (req.query.scope === 'public') return { isPrivate: { $ne: true } };
  if (isAdmin) return {};
  return userEmail
    ? { $or: [{ isPrivate: { $ne: true } }, { isPrivate: true, ownerEmail: userEmail }] }
    : { isPrivate: { $ne: true } };
}

// @route   GET /api/reports/class
// @desc    Whole class students report with roll, sessions, present, absent, late, percent (case-insensitive & private-workspace isolated)
router.get('/class', authMiddleware, async (req, res) => {
  try {
    const { class: className, year, period, subject } = req.query;
    const isAllClasses = !className || className === 'all';
    const scopeFilter = reportScope(req);
    if (!scopeFilter) {
      return res.json({ success: true, data: [], summary: { totalStudents: 0, totalSessions: 0, classAverage: null } });
    }

    // 1. Fetch students (all classes or specific class, excluding pending/rejected/exited)
    const studentFilter = {
      ...scopeFilter,
      registrationStatus: { $nin: ['pending', 'rejected'] },
      lifecycleStatus: { $nin: ['alumni', 'tc'] },
      ...(isAllClasses ? {} : { class: caseInsensitiveRegex(className) })
    };
    const students = await Student.find(studentFilter).sort({ class: 1, roll: 1 });

    // 2. Build attendance match filter
    let attendanceFilter = {
      ...scopeFilter,
      ...(isAllClasses ? {} : { class: caseInsensitiveRegex(className) })
    };

    // Subject filter ('whole' means all subjects combined)
    if (subject && typeof subject === 'string' && subject !== 'whole' && subject !== 'all') {
      attendanceFilter.subject = caseInsensitiveRegex(subject);
    }

    // Year and Period / Month filters (strictly validated)
    const hasSpecificYear = year && year !== 'all' && year !== 'all-year' && /^\d{4}$/.test(String(year));
    const hasSpecificMonth = period && period !== 'all-year' && period !== 'all' && /^\d{1,2}$/.test(String(period));

    const yearPattern = hasSpecificYear ? String(year) : '\\d{4}';
    const monthPattern = hasSpecificMonth ? String(period).padStart(2, '0') : '\\d{2}';

    if (hasSpecificYear || hasSpecificMonth) {
      attendanceFilter.date = { $regex: `^${yearPattern}-${monthPattern}-` };
    }

    const attendanceDocs = await Attendance.find(attendanceFilter).lean();

    // 3. Compute student statistics (never cross-contaminate private vs public studentId)
    const statsKey = (doc, studentId) =>
      `${doc.isPrivate ? (doc.ownerEmail || '').toLowerCase() : ''}|${studentId}`;
    const stats = new Map();
    for (const att of attendanceDocs) {
      for (const rec of att.records) {
        const key = statsKey(att, rec.studentId);
        if (!stats.has(key)) stats.set(key, { sessions: 0, P: 0, A: 0, L: 0 });
        const entry = stats.get(key);
        entry.sessions++;
        entry[rec.status]++;
      }
    }

    const reportData = students.map(st => {
      const { sessions, P: present, A: absent, L: leave } = stats.get(statsKey(st, st.studentId)) || { sessions: 0, P: 0, A: 0, L: 0 };
      const percent = attendancePercent(present, absent);

      let status = 'Regular';
      if (percent === null) {
        status = 'No data';
      } else if (percent >= 90) {
        status = 'Excellent';
      } else if (percent >= 75) {
        status = 'Regular';
      } else if (percent >= 60) {
        status = 'Warning';
      } else {
        status = 'Critical';
      }

      return {
        studentId: st.studentId,
        roll: st.roll,
        name: st.name,
        photoUrl: st.photoUrl,
        class: st.class,
        sessions,
        present,
        absent,
        leave,
        late: leave,
        percent,
        status
      };
    });

    const totalSessions = attendanceDocs.length;
    const withSessions = reportData.filter(row => row.percent !== null);
    const avgPercent = withSessions.length > 0
      ? (withSessions.reduce((acc, cur) => acc + cur.percent, 0) / withSessions.length).toFixed(1)
      : null;

    res.json({
      success: true,
      data: reportData,
      summary: {
        totalStudents: students.length,
        totalSessions,
        classAverage: avgPercent
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/reports/months?class=&subject=&year=
// @desc    Month by month counts of the class's present students. Attendance follows the student,
//          so sessions taken in an earlier class (last year, or the start of a course) are included.
router.get('/months', async (req, res) => {
  try {
    const { class: className, subject, year } = req.query;
    if (!className || typeof className !== 'string') {
      return res.status(400).json({ success: false, message: 'Class is required' });
    }
    if (year && !/^\d{4}$/.test(String(year))) {
      return res.status(400).json({ success: false, message: 'Year must have four digits' });
    }
    const scopeFilter = reportScope(req);
    if (!scopeFilter) return res.json({ success: true, data: [] });

    const students = await Student.find({
      ...scopeFilter,
      registrationStatus: { $nin: ['pending', 'rejected'] },
      lifecycleStatus: { $nin: ['alumni', 'tc'] },
      class: caseInsensitiveRegex(className)
    }).select('studentId name roll photoUrl class isPrivate ownerEmail').sort({ roll: 1 }).lean();

    const ids = [...new Set(students.flatMap(st => studentIdVariants(st.studentId)))];
    const match = { ...scopeFilter, 'records.studentId': { $in: ids } };
    if (subject && typeof subject === 'string' && subject !== 'whole' && subject !== 'all') {
      match.subject = caseInsensitiveRegex(subject);
    }
    if (year) match.date = { $regex: `^${year}-` };

    const counted = status => ({ $sum: { $cond: [{ $eq: ['$records.status', status] }, 1, 0] } });
    const rows = await Attendance.aggregate([
      { $match: match },
      { $project: { month: { $substrCP: ['$date', 0, 7] }, class: 1, isPrivate: 1, ownerEmail: 1, 'records.studentId': 1, 'records.status': 1 } },
      { $unwind: '$records' },
      { $match: { 'records.studentId': { $in: ids } } },
      {
        $group: {
          _id: { id: '$records.studentId', isPrivate: '$isPrivate', ownerEmail: '$ownerEmail', month: '$month', class: '$class' },
          present: counted('P'),
          absent: counted('A'),
          leave: counted('L')
        }
      },
      { $sort: { '_id.month': 1 } }
    ]);

    // A private student and a public one can share an id
    const keyOf = (isPrivate, ownerEmail, id) => `${isPrivate ? (ownerEmail || '').toLowerCase() : ''}|${id}`;
    const counts = new Map();
    for (const { _id, present, absent, leave } of rows) {
      const key = keyOf(_id.isPrivate, _id.ownerEmail, _id.id);
      if (!counts.has(key)) counts.set(key, []);
      counts.get(key).push({ month: _id.month, class: _id.class, present, absent, leave });
    }

    res.json({
      success: true,
      data: students.map(st => ({
        studentId: st.studentId,
        name: st.name,
        roll: st.roll,
        photoUrl: st.photoUrl,
        class: st.class,
        counts: counts.get(keyOf(st.isPrivate, st.ownerEmail, st.studentId)) || []
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/reports/student-logs/:studentId
// @desc    Detailed log history for a specific student (date, period/subject, status, note)
router.get('/student-logs/:studentId', authMiddleware, async (req, res) => {
  try {
    const rawParam = String(req.params.studentId || '').trim();
    const numId = Number(rawParam);
    const idCandidates = !isNaN(numId) ? [rawParam, numId] : [rawParam];
    const isAdmin = Boolean(req.user && req.user.role === 'admin');
    const userEmail = (req.user && req.user.email) ? req.user.email.toLowerCase().trim() : '';

    const visibilityFilter = isAdmin
      ? {}
      : (userEmail
          ? { $or: [{ isPrivate: { $ne: true } }, { isPrivate: true, ownerEmail: userEmail }] }
          : { isPrivate: { $ne: true } });

    const student = await Student.findOne({
      studentId: { $in: idCandidates },
      ...visibilityFilter,
      // A private student and a public one can share an id
      ...(req.query.private === '1' ? { isPrivate: true } : req.query.private === '0' ? { isPrivate: { $ne: true } } : {})
    });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const stIdStr = String(student.studentId);
    const attScope = student.isPrivate
      ? { isPrivate: true, ownerEmail: (student.ownerEmail || '').toLowerCase().trim() }
      : { isPrivate: { $ne: true } };

    const attendanceDocs = await Attendance.find({
      ...attScope,
      'records.studentId': { $in: [student.studentId, stIdStr, ...(!isNaN(Number(stIdStr)) ? [Number(stIdStr)] : [])] }
    }).sort({ date: -1 });

    const logs = [];
    attendanceDocs.forEach(doc => {
      const rec = doc.records.find(r => String(r.studentId) === stIdStr);
      if (rec) {
        const subDisplay = (!doc.subject || doc.subject === 'whole' || doc.subject === 'all')
          ? 'General Attendance'
          : doc.subject;
        logs.push({
          date: doc.date,
          subject: subDisplay,
          period: subDisplay,
          status: rec.status,
          statusText: rec.status === 'P' ? 'Present' : rec.status === 'A' ? 'Absent' : 'Leave',
          note: rec.note || ''
        });
      }
    });

    res.json({
      success: true,
      student: {
        name: student.name,
        roll: student.roll,
        studentId: student.studentId,
        class: student.class
      },
      logs
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
