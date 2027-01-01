const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Timetable = require('../models/Timetable');
const Subject = require('../models/Subject');
const User = require('../models/User');
const { caseInsensitiveRegex } = require('./caseHelper');

const scopeOf = (doc) => (doc.isPrivate ? { isPrivate: true, ownerEmail: doc.ownerEmail } : { isPrivate: { $ne: true } });

// Carries a class rename into every record that stores the class by name
async function renameClassReferences(cls, oldName, newName) {
  if (oldName === newName) return;
  const old = caseInsensitiveRegex(oldName);
  const scope = scopeOf(cls);
  const swapInArray = [{ $set: { 'assignedClasses.$[c]': newName } }, { arrayFilters: [{ c: old }] }];

  await Student.updateMany({ ...scope, class: old }, { $set: { class: newName } });
  await Attendance.updateMany({ ...scope, class: old }, { $set: { class: newName } });
  await Subject.updateMany({ ...scope, assignedClasses: old }, ...swapInArray);
  await Timetable.updateMany({ ...scope, class: old }, { $set: { class: newName } });
  if (!cls.isPrivate) {
    await User.updateMany({ classTeacherOf: old }, { $set: { classTeacherOf: newName } });
    await User.updateMany({ assignedClasses: old }, ...swapInArray);
  }
}

// Carries a subject rename into the attendance and timetable of the classes that subject belongs to
async function renameSubjectReferences(subject, oldName, newName) {
  const classes = (subject.assignedClasses || []).map(caseInsensitiveRegex);
  if (oldName === newName || classes.length === 0) return;
  const filter = { class: { $in: classes }, subject: caseInsensitiveRegex(oldName) };
  await Attendance.updateMany({ ...scopeOf(subject), ...filter }, { $set: { subject: newName } });
  await Timetable.updateMany({ ...scopeOf(subject), ...filter }, { $set: { subject: newName } });
}

module.exports = { renameClassReferences, renameSubjectReferences };
