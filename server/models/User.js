const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: false,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
    default: undefined
  },
  username: {
    type: String,
    required: false,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
    default: undefined
  },
  password: {
    type: String,
    required: false,
    default: '',
    select: false
  },
  passwordChangedAt: {
    type: Date,
    default: null,
    select: false
  },
  role: {
    type: String,
    enum: ['admin', 'teacher', 'student'],
    default: 'teacher'
  },
  studentRef: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    default: null
  },
  avatarUrl: {
    type: String,
    default: ''
  },
  isFirstAccount: {
    type: Boolean,
    default: false
  },
  googleId: {
    type: String,
    default: null
  },
  assignedClasses: [{
    type: String,
    trim: true
  }],
  assignedSubjects: [{
    type: String,
    trim: true
  }],
  classTeacherOf: {
    type: String,
    default: '',
    trim: true
  },
  phone: {
    type: String,
    default: ''
  },
  // Only used to send a password reset code; several students may share one, and it is never a sign-in name
  recoveryEmail: {
    type: String,
    default: '',
    lowercase: true,
    trim: true
  },
  resetOtpHash: {
    type: String,
    default: '',
    select: false
  },
  resetOtpExpires: {
    type: Date,
    default: null,
    select: false
  },
  resetOtpAttempts: {
    type: Number,
    default: 0,
    select: false
  },
  loginAttempts: {
    type: Number,
    default: 0,
    select: false
  },
  loginAttemptAt: {
    type: Date,
    default: null,
    select: false
  },
  order: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', userSchema);
