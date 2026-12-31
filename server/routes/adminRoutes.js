const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const AppSettings = require('../models/AppSettings');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Message = require('../models/Message');
const Timetable = require('../models/Timetable');
const Enrollment = require('../models/Enrollment');
const PromotionBatch = require('../models/PromotionBatch');
const Announcement = require('../models/Announcement');
const Event = require('../models/Event');
const LeaveRequest = require('../models/LeaveRequest');
const Counter = require('../models/Counter');
const ActivityLog = require('../models/ActivityLog');
const authMiddleware = require('../middleware/auth');
const adminMiddleware = require('../middleware/admin');
const { sanitizeImageUrl, isTrustedRemoteImageUrl } = require('../utils/caseHelper');

// @route   GET /api/admin/settings
// @desc    Get App Name, School Name, and Edit/Delete permissions (Accessible to all authenticated users)
router.get('/settings', authMiddleware, async (req, res) => {
  try {
    let settings = await AppSettings.findOne();
    if (!settings) {
      settings = await AppSettings.create({
        appName: 'MAMBA HAJAR APP',
        schoolName: '',
        appLogo: '/icons/mamba-logo.png',
        allowNonAdminEditDelete: false
      });
    }
    res.json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// All following admin routes require admin role
router.use(authMiddleware);
router.use(adminMiddleware);

// @route   PUT /api/admin/settings
// @desc    Update App Name & School Name & Permissions & App Logo
router.put('/settings', async (req, res) => {
  try {
    const { appName, schoolName, appLogo, headerActionButton, allowNonAdminEditDelete, showTeachersTabToAll, allowStudentDetailsPrint, studentFormFields, currentAcademicYear, juniorCourseStart } = req.body;
    let settings = await AppSettings.findOne();
    if (!settings) {
      settings = new AppSettings();
    }
    if (appName !== undefined) settings.appName = String(appName).trim() || 'MAMBA HAJAR APP';
    if (schoolName !== undefined) settings.schoolName = (schoolName || '').trim();
    if (headerActionButton !== undefined) settings.headerActionButton = ['theme', 'language', 'guide'].includes(headerActionButton) ? headerActionButton : 'guide';
    if (appLogo !== undefined) {
      const cleanLogo = sanitizeImageUrl(appLogo, '/icons/mamba-logo.png');
      settings.appLogo = (cleanLogo.startsWith('https://') && !isTrustedRemoteImageUrl(cleanLogo))
        ? '/icons/mamba-logo.png'
        : (cleanLogo || '/icons/mamba-logo.png');
    }
    if (allowNonAdminEditDelete !== undefined) settings.allowNonAdminEditDelete = Boolean(allowNonAdminEditDelete);
    if (showTeachersTabToAll !== undefined) settings.showTeachersTabToAll = Boolean(showTeachersTabToAll);
    if (allowStudentDetailsPrint !== undefined) settings.allowStudentDetailsPrint = Boolean(allowStudentDetailsPrint);
    if (Number.isInteger(juniorCourseStart) && juniorCourseStart >= 1 && juniorCourseStart <= 9) settings.juniorCourseStart = juniorCourseStart;
    if (currentAcademicYear !== undefined && String(currentAcademicYear).trim()) {
      settings.currentAcademicYear = String(currentAcademicYear).trim();
    }


    if (Array.isArray(studentFormFields)) settings.studentFormFields = studentFormFields;
    settings.updatedAt = new Date();
    await settings.save();

    await ActivityLog.create({
      action: 'App & School Settings Updated',
      details: `App Name: ${settings.appName} • School Name: ${settings.schoolName} • App Logo: ${settings.appLogo ? 'Custom Photo' : 'Default'} • Edit/Delete: ${settings.allowNonAdminEditDelete ? 'Enabled' : 'Disabled'} • Student Print: ${settings.allowStudentDetailsPrint ? 'Enabled' : 'Disabled'}`,
      performedBy: req.user.name,
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: 'admin',
      entityType: 'settings',
      canUndo: false
    });

    res.json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/admin/student-fields
// @desc    Update student form input fields configuration (labels, size/width, position, enabled)
router.put('/student-fields', async (req, res) => {
  try {
    const { fields } = req.body;
    let settings = await AppSettings.findOne();
    if (!settings) {
      settings = new AppSettings();
    }
    if (Array.isArray(fields)) {
      settings.studentFormFields = fields;
    }
    settings.updatedAt = new Date();
    await settings.save();

    await ActivityLog.create({
      action: 'Student Form Fields Layout Updated',
      details: `Customized by Admin ${req.user.name}`,
      performedBy: req.user.name,
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: 'admin',
      entityType: 'settings',
      canUndo: false
    });

    res.json({ success: true, data: settings.studentFormFields });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/admin/toggle-edit-delete-access
// @desc    Toggle non-admin access for edit and delete buttons across the app
router.put('/toggle-edit-delete-access', async (req, res) => {
  try {
    const { enabled } = req.body;
    let settings = await AppSettings.findOne();
    if (!settings) {
      settings = new AppSettings();
    }
    settings.allowNonAdminEditDelete = enabled !== undefined ? Boolean(enabled) : !settings.allowNonAdminEditDelete;
    settings.updatedAt = new Date();
    await settings.save();

    await ActivityLog.create({
      action: `Edit/Delete Button Access ${settings.allowNonAdminEditDelete ? 'Enabled' : 'Disabled'}`,
      details: `Access for non-admin edit/delete buttons ${settings.allowNonAdminEditDelete ? 'granted' : 'revoked'} by Admin`,
      performedBy: req.user.name,
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: 'admin',
      entityType: 'settings',
      canUndo: false
    });

    res.json({
      success: true,
      allowNonAdminEditDelete: settings.allowNonAdminEditDelete,
      data: settings
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/admin/teachers
// @desc    Get all teachers and entering accounts list
router.get('/teachers', async (req, res) => {
  try {
    const teachers = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, data: teachers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/admin/teachers
// @desc    Admin manually adds a new teacher
router.post('/teachers', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || typeof name !== 'string' || !email || typeof email !== 'string') {
      return res.status(400).json({ success: false, message: 'Name and email are required' });
    }

    const cleanName = name.trim();
    const cleanEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already exists' });
    }

    let hashedPassword = '';
    if (password && typeof password === 'string' && password.trim()) {
      if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
      }
      const salt = await bcrypt.genSalt(10);
      hashedPassword = await bcrypt.hash(password, salt);
    }

    const newTeacher = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role: 'teacher'
    });

    await ActivityLog.create({
      action: `Teacher Added: ${cleanName}`,
      details: `Email: ${cleanEmail}`,
      performedBy: req.user.name,
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: 'admin',
      entityType: 'settings',
      canUndo: false
    });

    res.status(201).json({
      success: true,
      data: {
        id: newTeacher._id,
        name: newTeacher.name,
        email: newTeacher.email,
        role: newTeacher.role
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/admin/teachers/:id
// @desc    Edit teacher name / details
router.put('/teachers/:id', async (req, res) => {
  try {
    const { name } = req.body;
    const teacher = await User.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    const oldName = teacher.name;
    teacher.name = name || teacher.name;
    await teacher.save();

    await ActivityLog.create({
      action: `Teacher Renamed: ${oldName} -> ${teacher.name}`,
      details: `Updated by Admin ${req.user.name}`,
      performedBy: req.user.name,
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: 'admin',
      entityType: 'settings',
      canUndo: false
    });

    res.json({ success: true, data: teacher });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/admin/teachers/:id/toggle-admin (also supports /make-admin)
// @desc    Toggle account between Admin and Teacher role
router.put(['/teachers/:id/toggle-admin', '/teachers/:id/make-admin'], async (req, res) => {
  try {
    const teacher = await User.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Account not found' });
    }

    if (teacher.role === 'student') {
      return res.status(400).json({ success: false, message: 'Student accounts cannot be given a staff role' });
    }
    if (teacher.role === 'admin' && await User.countDocuments({ role: 'admin' }) <= 1) {
      return res.status(400).json({ success: false, message: 'Cannot remove admin rights from the only remaining admin' });
    }

    // Toggle role: if admin, become teacher; if teacher, become admin
    const newRole = teacher.role === 'admin' ? 'teacher' : 'admin';
    teacher.role = newRole;
    await teacher.save();

    const isNowAdmin = newRole === 'admin';
    await ActivityLog.create({
      action: isNowAdmin ? `Account Promoted to Admin: ${teacher.name}` : `Admin Privileges Removed: ${teacher.name}`,
      details: isNowAdmin ? `Promoted by Admin ${req.user.name}` : `Demoted to Teacher by Admin ${req.user.name}`,
      performedBy: req.user.name,
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: 'admin',
      entityType: 'settings',
      canUndo: false
    });

    res.json({
      success: true,
      message: isNowAdmin ? `${teacher.name} is now an Admin` : `${teacher.name} is now a Teacher`,
      data: teacher
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/admin/accounts/:id/reset-password
// @desc    Set a random temporary password for any other account; it is returned only in this response
router.put('/accounts/:id/reset-password', async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Account not found' });
    }
    if (String(req.user._id) === req.params.id.toLowerCase()) {
      return res.status(400).json({ success: false, message: 'Use Change Password for your own account' });
    }
    const account = await User.findById(req.params.id);
    if (!account) {
      return res.status(404).json({ success: false, message: 'Account not found' });
    }

    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    const temporaryPassword = Array.from({ length: 8 }, () => chars[crypto.randomInt(chars.length)]).join('');
    account.password = await bcrypt.hash(temporaryPassword, 10);
    // Signs the account out everywhere and cancels any pending OTP
    account.passwordChangedAt = new Date();
    account.resetOtpHash = '';
    account.loginAttempts = 0;
    account.loginAttemptAt = null;
    account.resetOtpExpires = null;
    await account.save();

    await ActivityLog.create({
      action: `Password Reset: ${account.name}`,
      details: `Password reset by Admin ${req.user.name}`,
      performedBy: req.user.name,
      performedByEmail: (req.user.email || '').toLowerCase(),
      role: 'admin',
      entityType: 'settings',
      canUndo: false
    });

    res.set('Cache-Control', 'no-store');
    res.json({
      success: true,
      data: { loginId: account.email || account.username || account.name, temporaryPassword }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/admin/teachers/:id
// @desc    USER DIRECTIVE: Remove a teacher / entering account
router.delete('/teachers/:id', async (req, res) => {
  try {
    const teacher = await User.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher account not found' });
    }

    // Safety: prevent deleting the last admin
    if (teacher.role === 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Cannot remove the only remaining admin account'
        });
      }
    }

    await User.findByIdAndDelete(req.params.id);

    await ActivityLog.create({
      action: `Teacher Account Removed: ${teacher.name}`,
      details: `Email: ${teacher.email} (${teacher.role}) deleted by admin ${req.user ? req.user.name : ''}`,
      performedBy: req.user ? req.user.name : 'Admin',
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: 'admin',
      entityType: 'settings',
      canUndo: false
    });

    res.json({
      success: true,
      message: `Account "${teacher.name}" removed successfully`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/admin/clear-data
// @desc    USER DIRECTIVE: Clear ONLY whole class attendance data (keeps teachers, students, class, subjects, details intact)
router.post('/clear-data', async (req, res) => {
  try {
    await Attendance.deleteMany({});

    await ActivityLog.create({
      action: 'Attendance Records Cleared',
      details: 'All class attendance records cleared by Admin (students, classes, subjects preserved)',
      performedBy: req.user.name,
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: 'admin',
      entityType: 'attendance',
      canUndo: false
    });

    res.json({ success: true, message: 'All class attendance records have been cleared. Students, classes, and subjects remain intact.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/admin/toggle-student-print-access
// @desc    Toggle student details print/export button access
router.put('/toggle-student-print-access', async (req, res) => {
  try {
    const { enabled } = req.body;
    let settings = await AppSettings.findOne();
    if (!settings) {
      settings = new AppSettings();
    }
    settings.allowStudentDetailsPrint = enabled !== undefined ? Boolean(enabled) : !settings.allowStudentDetailsPrint;
    settings.updatedAt = new Date();
    await settings.save();

    await ActivityLog.create({
      action: `Student Details Print/Export Access ${settings.allowStudentDetailsPrint ? 'Enabled' : 'Disabled'}`,
      details: `Student Details Print/Export button ${settings.allowStudentDetailsPrint ? 'enabled' : 'disabled'} by Admin`,
      performedBy: req.user.name,
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: 'admin',
      entityType: 'settings',
      canUndo: false
    });

    res.json({
      success: true,
      allowStudentDetailsPrint: settings.allowStudentDetailsPrint,
      data: settings
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/admin/reset-app
// @desc    USER DIRECTIVE: Clear all app data like new (including teachers, messages, and timetable)
router.post('/reset-app', async (req, res) => {
  try {
    // Clear all app records like brand new
    await Student.deleteMany({});
    await Attendance.deleteMany({});
    await Subject.deleteMany({});
    await Class.deleteMany({});
    await Message.deleteMany({});
    await Timetable.deleteMany({});
    await ActivityLog.deleteMany({});
    await Enrollment.deleteMany({});
    await PromotionBatch.deleteMany({});
    await Announcement.deleteMany({});
    await Event.deleteMany({});
    await LeaveRequest.deleteMany({});
    await Counter.deleteMany({});
    // Remove teacher and student accounts (preserve admin accounts)
    await User.deleteMany({ role: { $ne: 'admin' } });
    await User.updateMany({}, { $set: { classTeacherOf: '', assignedClasses: [], assignedSubjects: [] } });

    let settings = await AppSettings.findOne();
    if (settings) {
      settings.appName = 'MAMBA HAJAR APP';
      settings.schoolName = '';
      settings.appLogo = '/icons/mamba-logo.png';
      settings.lastYearBackupAt = null;
      settings.lastYearBackupYear = '';
      settings.allowNonAdminEditDelete = false;
      settings.showTeachersTabToAll = true;
      settings.allowStudentDetailsPrint = true;
      await settings.save();
    }

    await ActivityLog.create({
      action: 'Application Reset Like New',
      details: 'All data (students, teachers, student logins, classes, subjects, attendance, messages, timetable, events, announcements) cleared like brand new by Admin',
      performedBy: req.user.name,
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: 'admin',
      entityType: 'settings',
      canUndo: false
    });

    res.json({ success: true, message: 'Application has been reset like brand new. All data cleared.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
