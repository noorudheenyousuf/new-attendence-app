const Attendance = require('../models/Attendance');
const Enrollment = require('../models/Enrollment');
const LeaveRequest = require('../models/LeaveRequest');

// Public ids made only of digits are stored as numbers; anything else (e.g. "P-101", "007") stays text
function normalizeStudentId(value) {
  const text = String(value === undefined || value === null ? '' : value).trim();
  return /^(0|[1-9]\d{0,14})$/.test(text) ? Number(text) : text;
}

// Older records may hold the same id as text, so lookups match both forms
function studentIdVariants(value) {
  const text = String(value).trim();
  const normalized = normalizeStudentId(text);
  return normalized === text ? [text] : [text, normalized];
}

// Moves a student's records from oldId to newId
async function moveStudentRecords(student, oldId, newId) {
  if (String(oldId) === String(newId)) return;
  const ids = { $in: studentIdVariants(oldId) };
  const scope = student.isPrivate ? { isPrivate: true, ownerEmail: student.ownerEmail } : { isPrivate: { $ne: true } };
  await Attendance.updateMany(
    { ...scope, 'records.studentId': ids },
    { $set: { 'records.$[rec].studentId': newId } },
    { arrayFilters: [{ 'rec.studentId': ids }] }
  );
  await Enrollment.updateMany({ studentRef: student._id }, { $set: { studentId: newId } });
  await LeaveRequest.updateMany({ studentRef: student._id }, { $set: { studentId: newId } });
}

module.exports = { normalizeStudentId, studentIdVariants, moveStudentRecords };
