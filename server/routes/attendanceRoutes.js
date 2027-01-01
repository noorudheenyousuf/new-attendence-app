const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Class = require('../models/Class');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const AppSettings = require('../models/AppSettings');
const ActivityLog = require('../models/ActivityLog');
const authMiddleware = require('../middleware/auth');
const staffMiddleware = require('../middleware/staff');
const { caseInsensitiveRegex } = require('../utils/caseHelper');
const { normalizeStudentId } = require('../utils/studentId');

const DATE_ISO_REGEX = /^\d{4}-\d{2}-\d{2}$/;

router.use(authMiddleware, staffMiddleware);

async function isTeacherAssignedToSession(user, classDoc, cleanClass, targetSubject) {
  const normUser = (user.name || '').trim().toLowerCase();
  const normEmail = (user.email || '').toLowerCase().trim();
  const isClassTeacher = Boolean(
    classDoc && (
      ((classDoc.classTeacher || '').trim().toLowerCase() === normUser && normUser) ||
      ((classDoc.classTeacherEmail || '').trim().toLowerCase() === normEmail && normEmail)
    )
  );
  const userCTOf = ((user.classTeacherOf || '').trim().toLowerCase() === cleanClass.toLowerCase());

  const subjectDoc = await Subject.findOne({
    name: caseInsensitiveRegex(targetSubject),
    isPrivate: { $ne: true },
    $and: [
      {
        $or: [
          { assignedClasses: caseInsensitiveRegex(cleanClass) },
          { class: caseInsensitiveRegex(cleanClass) }
        ]
      },
      {
        $or: [
          { teacher: caseInsensitiveRegex(user.name) },
          ...(normEmail ? [{ teacherEmail: normEmail }, { ownerEmail: normEmail }] : [])
        ]
      }
    ]
  }).lean();

  const hasAssignedClass = (user.assignedClasses || []).some(c => String(c).trim().toLowerCase() === cleanClass.toLowerCase());
  return Boolean(isClassTeacher || userCTOf || subjectDoc || hasAssignedClass);
}

// A teacher's private class can share its name with a public one. The public class wins whenever the user may take
// its attendance; otherwise the private one is meant.
// A scope of 'private' or 'public' says which is meant.
async function resolveSessionClass(user, cleanClass, targetSubject, scope) {
  const userEmail = (user.email || '').toLowerCase().trim();
  const name = caseInsensitiveRegex(cleanClass);
  const [publicClass, privateClass] = await Promise.all([
    scope === 'private' ? null : Class.findOne({ name, isPrivate: { $ne: true } }),
    userEmail && scope !== 'public' ? Class.findOne({ name, isPrivate: true, ownerEmail: userEmail }) : null
  ]);
  if (!publicClass || !privateClass) return publicClass || privateClass;
  if (user.role === 'admin' || await isTeacherAssignedToSession(user, publicClass, cleanClass, targetSubject)) return publicClass;
  return privateClass;
}

// Returns clean records, or an error message. Students who have since left the class stay valid
// when the session being updated already contains them.
async function cleanSessionRecords(records, { cleanClass, isPrivate, userEmail, previousDoc }) {
  const byId = new Map();
  for (const rec of records) {
    if (!rec || !['P', 'A', 'L'].includes(rec.status)) return { error: 'Each student must be marked P, A or L' };
    byId.set(String(rec.studentId), rec);
  }
  if (byId.size === 0) return { error: 'There are no students to record attendance for' };

  const classStudents = await Student.find({
    class: caseInsensitiveRegex(cleanClass),
    registrationStatus: { $nin: ['pending', 'rejected'] },
    lifecycleStatus: { $nin: ['alumni', 'tc'] },
    ...(isPrivate ? { isPrivate: true, ownerEmail: userEmail } : { isPrivate: { $ne: true } })
  }).select('studentId').lean();
  const allowed = new Set([
    ...classStudents.map(s => String(s.studentId)),
    ...(previousDoc ? previousDoc.records.map(r => String(r.studentId)) : [])
  ]);
  if ([...byId.keys()].some(id => !allowed.has(id))) {
    return { error: `The list includes a student who is not in ${cleanClass}. Reload the page and try again.` };
  }
  return {
    records: [...byId].map(([id, rec]) => ({
      studentId: isPrivate ? rec.studentId : normalizeStudentId(id),
      status: rec.status,
      note: typeof rec.note === 'string' ? rec.note.trim().slice(0, 300) : ''
    }))
  };
}

// The filter that finds one class and subject's sessions, on the public or the private side
async function sessionQuery(user, cleanClassName, subject, scope) {
  const targetSubject = (typeof subject === 'string' && subject && subject !== 'undefined' && subject !== 'null') ? subject.trim() : 'all';
  const userEmail = (user && user.email) ? user.email.toLowerCase().trim() : '';
  const classDoc = await resolveSessionClass(user, cleanClassName, targetSubject, scope);
  const query = {
    class: caseInsensitiveRegex(cleanClassName),
    subject: caseInsensitiveRegex(targetSubject)
  };
  if (scope === 'private' || (classDoc && classDoc.isPrivate)) {
    query.isPrivate = true;
    if (userEmail) query.ownerEmail = userEmail;
  } else {
    query.isPrivate = { $ne: true };
  }
  return query;
}

// @route   GET /api/attendance/dates
// @desc    Dates between from and to that already have attendance for a class and subject
router.get('/dates', async (req, res) => {
  try {
    const { from, to, class: className, subject, scope } = req.query;
    const cleanClassName = typeof className === 'string' ? className.trim() : '';
    if (!DATE_ISO_REGEX.test(String(from)) || !DATE_ISO_REGEX.test(String(to)) || !cleanClassName) {
      return res.status(400).json({ success: false, message: 'A class and valid from and to dates are required' });
    }
    const query = await sessionQuery(req.user, cleanClassName, subject, scope);
    const dates = await Attendance.distinct('date', { ...query, date: { $gte: String(from), $lte: String(to) } });
    res.json({ success: true, data: dates.sort() });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/attendance
// @desc    Get attendance for date, class, and subject (or all records for date if class not specified)
router.get('/', async (req, res) => {
  try {
    const { date, class: className, subject, scope } = req.query;
    const cleanDate = typeof date === 'string' ? date.trim() : '';
    if (!cleanDate || !DATE_ISO_REGEX.test(cleanDate)) {
      return res.status(400).json({ success: false, message: 'Valid YYYY-MM-DD date is required' });
    }

    const cleanClassName = (typeof className === 'string' && className !== 'undefined' && className !== 'null') ? className.trim() : '';
    const userEmail = (req.user && req.user.email) ? req.user.email.toLowerCase().trim() : '';

    // If className is not provided, return all attendance records for date (used for Live Campus Overview)
    if (!cleanClassName) {
      let query = { date: cleanDate };
      if (scope === 'public') {
        query.isPrivate = { $ne: true };
      } else if (scope === 'private') {
        if (!userEmail) return res.json({ success: true, data: [] });
        query.isPrivate = true;
        query.ownerEmail = userEmail;
      } else {
        // When no explicit scope is passed:
        // Exclude other users' private attendance records!
        if (!userEmail) {
          query.isPrivate = { $ne: true };
        } else {
          query.$or = [
            { isPrivate: { $ne: true } },
            { isPrivate: true, ownerEmail: userEmail }
          ];
        }
      }
      const records = await Attendance.find(query);
      return res.json({ success: true, data: records });
    }

    const query = { date: cleanDate, ...await sessionQuery(req.user, cleanClassName, subject, scope) };
    const record = await Attendance.findOne(query);
    res.json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/attendance
// @desc    Save or update attendance session
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { date, class: className, subject, records: submittedRecords, scope } = req.body;
    const cleanDate = typeof date === 'string' ? date.trim() : '';
    if (!cleanDate || !DATE_ISO_REGEX.test(cleanDate) || typeof className !== 'string' || !className.trim() || !Array.isArray(submittedRecords)) {
      return res.status(400).json({ success: false, message: 'Invalid attendance submission payload' });
    }

    const cleanClass = className.trim();
    const targetSubject = (typeof subject === 'string' && subject.trim()) ? subject.trim() : 'all';
    const userEmail = (req.user && req.user.email) ? req.user.email.toLowerCase().trim() : '';
    const markedBy = req.user ? req.user.name : 'Teacher';
    const markedByEmail = userEmail;

    // Check if class is private
    const classDoc = await resolveSessionClass(req.user, cleanClass, targetSubject, scope);
    if (scope === 'private' && !classDoc) {
      return res.status(404).json({ success: false, message: `"${cleanClass}" is not a class in your workspace` });
    }
    const isPrivate = Boolean(classDoc && classDoc.isPrivate);

    // Permission check: teachers can only mark attendance for their assigned classes/subjects
    if (req.user && req.user.role !== 'admin' && !isPrivate) {
      const assigned = await isTeacherAssignedToSession(req.user, classDoc, cleanClass, targetSubject);
      if (!assigned) {
        return res.status(403).json({
          success: false,
          message: `Permission denied: You are not assigned to take attendance for Class "${cleanClass}" and Subject "${targetSubject}".`
        });
      }
    }

    let findQuery = {
      date: cleanDate,
      class: caseInsensitiveRegex(cleanClass),
      subject: caseInsensitiveRegex(targetSubject)
    };
    if (isPrivate) {
      findQuery.isPrivate = true;
      findQuery.ownerEmail = userEmail;
    } else {
      findQuery.isPrivate = { $ne: true };
    }

    const previousDoc = await Attendance.findOne(findQuery);
    const previousSnapshot = previousDoc ? previousDoc.toObject() : null;

    const { records, error: recordsError } = await cleanSessionRecords(submittedRecords, { cleanClass, isPrivate, userEmail, previousDoc });
    if (recordsError) {
      return res.status(400).json({ success: false, message: recordsError });
    }

    // Calculate counts
    const total = records.length;
    const present = records.filter(r => r.status === 'P').length;
    const absent = records.filter(r => r.status === 'A').length;
    const leave = records.filter(r => r.status === 'L').length;
    const percentage = total > 0 ? Number(((present / total) * 100).toFixed(1)) : 0;

    const summary = { total, present, absent, leave, late: leave, percentage };

    let updatedAttendance;
    if (previousDoc) {
      previousDoc.class = cleanClass;
      previousDoc.subject = targetSubject;
      previousDoc.records = records;
      previousDoc.summary = summary;
      previousDoc.markedBy = markedBy;
      previousDoc.markedByEmail = markedByEmail;
      previousDoc.isPrivate = isPrivate;
      previousDoc.ownerEmail = isPrivate ? userEmail : '';
      updatedAttendance = await previousDoc.save();
    } else {
      updatedAttendance = await Attendance.create({
        date: cleanDate,
        class: cleanClass,
        subject: targetSubject,
        records,
        summary,
        markedBy,
        markedByEmail,
        isPrivate,
        ownerEmail: isPrivate ? userEmail : ''
      });
    }

    await ActivityLog.create({
      action: `${isPrivate ? 'Private Attendance Marked' : 'Attendance Marked'}: ${cleanClass}`,
      details: `${present} Present, ${absent} Absent, ${leave} Leave (${percentage}%) • Date: ${cleanDate}`,
      performedBy: markedBy,
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: req.user ? req.user.role : 'teacher',
      counts: { present, absent, leave, late: leave },
      entityType: 'attendance',
      entityId: updatedAttendance._id.toString(),
      canUndo: true,
      previousState: previousSnapshot,
      isPrivate,
      ownerEmail: isPrivate ? userEmail : ''
    });

    res.json({ success: true, data: updatedAttendance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/attendance
// @desc    Delete recorded attendance for date, class, and subject
router.delete('/', authMiddleware, async (req, res) => {
  try {
    const { date, class: className, subject, scope } = req.query;
    const cleanDate = typeof date === 'string' ? date.trim() : '';
    const cleanClass = typeof className === 'string' ? className.trim() : '';
    if (!cleanDate || !DATE_ISO_REGEX.test(cleanDate) || !cleanClass) {
      return res.status(400).json({ success: false, message: 'Valid Date and Class are required' });
    }

    const targetSubject = (typeof subject === 'string' && subject.trim()) ? subject.trim() : 'all';
    const userEmail = (req.user && req.user.email) ? req.user.email.toLowerCase().trim() : '';

    const classDoc = await resolveSessionClass(req.user, cleanClass, targetSubject, scope);
    if (scope === 'private' && !classDoc) {
      return res.status(404).json({ success: false, message: `"${cleanClass}" is not a class in your workspace` });
    }
    const isPrivate = Boolean(classDoc && classDoc.isPrivate);

    if (!isPrivate && req.user && req.user.role !== 'admin') {
      const settings = await AppSettings.findOne().lean();
      if (!settings || !settings.allowNonAdminEditDelete) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: Deleting attendance sessions is restricted by Administrator settings.'
        });
      }
      const assigned = await isTeacherAssignedToSession(req.user, classDoc, cleanClass, targetSubject);
      if (!assigned) {
        return res.status(403).json({
          success: false,
          message: `Permission denied: You are not assigned to Class "${cleanClass}" and Subject "${targetSubject}".`
        });
      }
    }

    let query = {
      date: cleanDate,
      class: caseInsensitiveRegex(cleanClass),
      subject: caseInsensitiveRegex(targetSubject)
    };
    if (isPrivate) {
      query.isPrivate = true;
      query.ownerEmail = userEmail;
    } else {
      query.isPrivate = { $ne: true };
    }

    const deletedRecord = await Attendance.findOneAndDelete(query);

    if (deletedRecord) {
      await ActivityLog.create({
        action: `${isPrivate ? 'Private Attendance Deleted' : 'Attendance Deleted'}: ${cleanClass}`,
        details: `Deleted attendance record for ${cleanClass} • Subject: ${targetSubject} • Date: ${cleanDate}`,
        performedBy: req.user ? req.user.name : 'Teacher',
        performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
        role: req.user ? req.user.role : 'teacher',
        entityType: 'attendance',
        canUndo: false,
        isPrivate,
        ownerEmail: isPrivate ? userEmail : ''
      });
    }

    res.json({ success: true, message: 'Attendance record deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
