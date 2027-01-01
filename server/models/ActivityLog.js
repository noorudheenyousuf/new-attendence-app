const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true
  },
  details: {
    type: String,
    default: ''
  },
  performedBy: {
    type: String,
    default: 'Teacher'
  },
  role: {
    type: String,
    enum: ['admin', 'teacher', 'student'],
    default: 'teacher'
  },
  counts: {
    present: { type: Number, default: 0 },
    absent: { type: Number, default: 0 },
    leave: { type: Number, default: 0 },
    late: { type: Number, default: 0 }
  },
  entityType: {
    type: String,
    enum: ['attendance', 'student', 'subject', 'class', 'backup', 'settings', 'timetable', 'remark', 'promotion'],
    default: 'attendance'
  },
  entityId: {
    type: String,
    default: ''
  },
  previousState: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  canUndo: {
    type: Boolean,
    default: false
  },
  isUndone: {
    type: Boolean,
    default: false
  },
  isPrivate: {
    type: Boolean,
    default: false
  },
  performedByEmail: {
    type: String,
    default: '',
    trim: true,
    lowercase: true
  },
  ownerEmail: {
    type: String,
    default: '',
    trim: true,
    lowercase: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

activityLogSchema.index({ createdAt: -1 });
// MongoDB removes an entry by itself one year after it was written
activityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
