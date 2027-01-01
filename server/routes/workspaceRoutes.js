// A teacher's private workspace: download all of it, or delete all of it. Only one's own.
const express = require('express');
const router = express.Router();
const ActivityLog = require('../models/ActivityLog');
const Attendance = require('../models/Attendance');
const Class = require('../models/Class');
const Enrollment = require('../models/Enrollment');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Timetable = require('../models/Timetable');
const authMiddleware = require('../middleware/auth');
const staffMiddleware = require('../middleware/staff');

router.use(authMiddleware, staffMiddleware);

const MODELS = { classes: Class, subjects: Subject, students: Student, attendance: Attendance, enrollments: Enrollment, timetable: Timetable };

// The records that are private and belong to the person asking, never anyone else's
const mine = req => {
  const ownerEmail = String(req.user.email || '').trim().toLowerCase();
  return ownerEmail ? { isPrivate: true, ownerEmail } : { _id: null };
};

router.get('/', async (req, res) => {
  try {
    const entries = await Promise.all(Object.entries(MODELS).map(async ([key, Model]) => [key, await Model.find(mine(req)).lean()]));
    res.json({ success: true, data: Object.fromEntries(entries) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/', async (req, res) => {
  try {
    const counts = {};
    for (const [key, Model] of Object.entries(MODELS)) counts[key] = (await Model.deleteMany(mine(req))).deletedCount;

    await ActivityLog.create({
      action: 'Private Workspace Reset',
      details: `${counts.classes} classes, ${counts.subjects} subjects, ${counts.students} students, ${counts.attendance} attendance sessions, ${counts.timetable} timetable classes`,
      performedBy: req.user.name,
      performedByEmail: String(req.user.email || '').toLowerCase(),
      role: req.user.role,
      entityType: 'backup',
      isPrivate: true,
      canUndo: false
    });

    res.json({ success: true, message: 'Your workspace is now empty', data: counts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
