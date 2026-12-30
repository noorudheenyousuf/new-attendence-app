const mongoose = require('mongoose');

const appSettingsSchema = new mongoose.Schema({
  appName: {
    type: String,
    default: 'MAMBA HAJAR APP',
    trim: true
  },
  schoolName: {
    type: String,
    default: '',
    trim: true
  },
  appLogo: {
    type: String,
    default: '/icons/mamba-logo.png',
    trim: true
  },
  headerActionButton: {
    type: String,
    enum: ['guide', 'theme', 'language'],
    default: 'theme'
  },
  allowNonAdminEditDelete: {
    type: Boolean,
    default: false
  },
  showTeachersTabToAll: {
    type: Boolean,
    default: true
  },
  allowStudentDetailsPrint: {
    type: Boolean,
    default: true
  },
  showAnnouncementsOnDashboard: {
    type: Boolean,
    default: true
  },
  showEventsOnDashboard: {
    type: Boolean,
    default: true
  },
  studentFormFields: {
    type: Array,
    default: []
  },
  // First class of the course that ends with Class 10 (reports can show the whole course together)
  juniorCourseStart: {
    type: Number,
    default: 6,
    min: 1,
    max: 9
  },
  currentAcademicYear: {
    type: String,
    default: '2026-27',
    trim: true
  },
  lastYearBackupAt: {
    type: Date,
    default: null
  },
  lastYearBackupYear: {
    type: String,
    default: '',
    trim: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('AppSettings', appSettingsSchema);

