const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppSettings = require('../models/AppSettings');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const ActivityLog = require('../models/ActivityLog');

const seedInitialData = async () => {
  try {
    // 1. App Settings
    let settings = await AppSettings.findOne();
    if (!settings) {
      settings = await AppSettings.create({
        appName: 'MAMBA HAJAR APP',
        schoolName: '',
        appLogo: '/icons/mamba-logo.png'
      });
      console.log('[Seed] Default App Settings initialized');
    } else {
      let changed = false;
      if (!settings.appName || settings.appName === 'REGISTERLY') {
        settings.appName = 'MAMBA HAJAR APP';
        changed = true;
      }
      if (!settings.appLogo || settings.appLogo === '/icons/logo.png' || settings.appLogo === '/icons/icon-192.png') {
        settings.appLogo = '/icons/mamba-logo.png';
        changed = true;
      }
      if (changed) {
        await settings.save();
        console.log('[Seed] Updated default branding to MAMBA HAJAR APP & /icons/mamba-logo.png');
      }
    }

    // Ensure sparse unique index on email
    await User.syncIndexes();

    // Clean up any previously seeded demo teacher
    await User.deleteMany({ email: 'teacher@stxavier.edu' });

    // 2. Default First User (Admin)
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      const configuredSeedPass = (process.env.ADMIN_SEED_PASSWORD || '').trim();
      const initialAdminPass = configuredSeedPass.length >= 8
        ? configuredSeedPass
        : crypto.randomBytes(12).toString('base64url');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(initialAdminPass, salt);

      await User.create({
        name: 'Admin',
        email: 'admin@school.internal',
        password: hashedPassword,
        role: 'admin',
        isFirstAccount: true,
        avatarUrl: ''
      });
      if (configuredSeedPass.length >= 8) {
        console.log('[Seed] First user created as Admin (admin@school.internal using ADMIN_SEED_PASSWORD)');
      } else {
        console.log(`[Seed] First user created as Admin (admin@school.internal | One-time generated password: ${initialAdminPass})`);
      }
    }

    // Demo records are opt-in and only for a brand-new database, never after a reset or cleanup
    if (process.env.SEED_DEMO_DATA !== 'true' || userCount > 0) return;

    // 3. Classes
    const classCount = await Class.countDocuments();
    if (classCount === 0) {
      await Class.insertMany([
        { name: 'Class 10', classTeacher: '' },
        { name: 'Class 9', classTeacher: '' },
        { name: 'Class 11', classTeacher: '' }
      ]);
      console.log('[Seed] Sample classes initialized');
    }

    // 4. Subjects
    const subjectCount = await Subject.countDocuments();
    if (subjectCount === 0) {
      await Subject.insertMany([
        { name: 'Mathematics', subjectCode: 'MATH101', teacher: '', assignedClasses: ['Class 10', 'Class 9'] },
        { name: 'Physics', subjectCode: 'PHY201', teacher: '', assignedClasses: ['Class 10', 'Class 11'] },
        { name: 'English', subjectCode: 'ENG102', teacher: '', assignedClasses: ['Class 10', 'Class 9'] }
      ]);
      console.log('[Seed] Sample subjects initialized');
    }

    // 5. Students (IDs starting at 2000)
    const studentCount = await Student.countDocuments();
    if (studentCount === 0) {
      await Student.insertMany([
        {
          studentId: 2000,
          name: 'Aaron Davis',
          class: 'Class 10',
          roll: 101,
          photoUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop&crop=face',
          address: { fullAddress: 'Rose Villa, MG Road', place: 'Kochi', district: 'Ernakulam', state: 'Kerala' },
          familyDetails: { fatherName: 'Robert Davis', motherName: 'Mary Davis', fatherMobile: '+91 9847012345', fatherWhatsapp: '+91 9847012345' },
          academicStatus: { yearJoined: '2024', admissionStatus: 'Confirmed', rank: '4', previousCollege: 'St. Pauls High' }
        },
        {
          studentId: 2001,
          name: 'Bella Thorne',
          class: 'Class 10',
          roll: 102,
          photoUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&h=100&fit=crop&crop=face',
          address: { fullAddress: 'Green Valley House', place: 'Aluva', district: 'Ernakulam', state: 'Kerala' },
          familyDetails: { fatherName: 'Edward Thorne', motherName: 'Clara Thorne', fatherMobile: '+91 9447123456', fatherWhatsapp: '+91 9447123456' },
          academicStatus: { yearJoined: '2024', admissionStatus: 'Confirmed', rank: '1', previousCollege: 'Model School' }
        },
        {
          studentId: 2002,
          name: 'Charlie Evans',
          class: 'Class 10',
          roll: 103,
          photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face',
          address: { fullAddress: 'Lake View Apt', place: 'Edappally', district: 'Ernakulam', state: 'Kerala' },
          familyDetails: { fatherName: 'John Evans', motherName: 'Sarah Evans', fatherMobile: '+91 9895001122', fatherWhatsapp: '+91 9895001122' },
          academicStatus: { yearJoined: '2023', admissionStatus: 'Provisional', rank: '9', previousCollege: 'Central School' }
        }
      ]);
      console.log('[Seed] Sample students initialized with IDs starting from 2000');
    }

    // 6. Initial Attendance Session
    const attendanceCount = await Attendance.countDocuments();
    if (attendanceCount === 0) {
      const d = new Date();
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      await Attendance.create({
        date: today,
        class: 'Class 10',
        subject: 'all',
        records: [
          { studentId: 2000, status: 'P', note: '' },
          { studentId: 2001, status: 'P', note: '' },
          { studentId: 2002, status: 'A', note: 'Fever' }
        ],
        summary: { total: 3, present: 2, absent: 1, leave: 0, late: 0, percentage: 66.7 },
        markedBy: 'Admin'
      });

      await ActivityLog.create({
        action: 'Attendance Marked: Class 10',
        details: '2 Present, 1 Absent, 0 Leave (66.7%) • Initial Setup',
        performedBy: 'Admin',
        role: 'admin',
        counts: { present: 2, absent: 1, leave: 0, late: 0 },
        entityType: 'attendance',
        canUndo: true
      });
      console.log('[Seed] Initial attendance record created');
    }
  } catch (error) {
    console.error('[Seed Error]', error);
  }
};

module.exports = seedInitialData;
