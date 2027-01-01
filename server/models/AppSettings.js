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
  // The last day of each school year the Admin has changed (otherwise 31 May)
  yearEnds: {
    type: [{ _id: false, start: Number, end: String }],
    default: []
  },
  // When each year's attendance file was last downloaded
  yearBackups: {
    type: [{ _id: false, year: String, at: Date }],
    default: []
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('AppSettings', appSettingsSchema);

