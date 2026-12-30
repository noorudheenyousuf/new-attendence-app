const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { app, request, useDatabase, makeUser, allowTeacherEdits } = require('./helpers');
const Student = require('../server/models/Student');
const Class = require('../server/models/Class');
const Subject = require('../server/models/Subject');
const User = require('../server/models/User');
const ActivityLog = require('../server/models/ActivityLog');
const Attendance = require('../server/models/Attendance');
const Timetable = require('../server/models/Timetable');
const Event = require('../server/models/Event');

useDatabase();

const student = (extra = {}) => Student.create({ studentId: 2000, name: 'Asha', class: 'Class 10', roll: 1, ...extra });
const undoLatest = async (admin, entityId) => {
  const log = await ActivityLog.findOne({ entityId: String(entityId) }).sort({ createdAt: -1, _id: -1 });
  return admin.as.post(`/api/logs/${log._id}/undo`);
};

test('admin-entered student ids stay numeric and never repeat', async () => {
  const admin = await makeUser('admin', 'Admin');
  const a = await admin.as.post('/api/students').send({ name: 'A', class: 'Class 10', studentId: '2000' }).expect(201);
  assert.equal(a.body.data.studentId, 2000);
  await admin.as.post('/api/students').send({ name: 'Dup', class: 'Class 10', studentId: '2000' }).expect(400);
  const b = await admin.as.post('/api/students').send({ name: 'B', class: 'Class 10' }).expect(201);
  assert.equal(b.body.data.studentId, 2001);
  const edited = await admin.as.put(`/api/students/${b.body.data._id}`).send({ name: 'B2', studentId: '2001' }).expect(200);
  assert.equal(edited.body.data.studentId, 2001);
  await admin.as.put(`/api/students/${b.body.data._id}`).send({ studentId: '2000' }).expect(400);
});

test('ids stored as text by older versions are still counted', async () => {
  const admin = await makeUser('admin', 'Admin');
  await Student.collection.insertOne({ studentId: '2005', name: 'Old', class: 'Class 10', roll: 1 });
  assert.equal((await admin.as.get('/api/students/next-id').expect(200)).body.nextId, 2006);
  await admin.as.post('/api/students').send({ name: 'Dup', class: 'Class 10', studentId: '2005' }).expect(400);
});

test('a deleted student id is not given to the next student', async () => {
  const admin = await makeUser('admin', 'Admin');
  const s = await student({ studentId: 2050 });
  await admin.as.delete(`/api/students/${s._id}`).expect(200);
  const next = await admin.as.post('/api/students').send({ name: 'New', class: 'Class 10' }).expect(201);
  assert.equal(next.body.data.studentId, 2051);
});

test('simultaneous enrolments get different ids', async () => {
  const admin = await makeUser('admin', 'Admin');
  const all = await Promise.all(Array.from({ length: 8 }, (_, i) =>
    admin.as.post('/api/students').send({ name: `S${i}`, class: 'Class 10' })));
  assert.equal(new Set(all.map(r => r.body.data.studentId)).size, 8);
});

test('changing a student id carries the attendance along, and undo carries it back', async () => {
  const admin = await makeUser('admin', 'Admin');
  const s = await student();
  await Attendance.create({ date: '2026-01-05', class: 'Class 10', records: [{ studentId: 2000, status: 'P' }, { studentId: 2001, status: 'A' }] });
  const res = await admin.as.put(`/api/students/${s._id}`).send({ studentId: '3000' }).expect(200);
  assert.equal(res.body.data.attendanceSessions, 1);
  assert.deepEqual((await Attendance.findOne().lean()).records.map(r => r.studentId), [3000, 2001]);
  await undoLatest(admin, s._id);
  assert.deepEqual((await Attendance.findOne().lean()).records.map(r => r.studentId), [2000, 2001]);
});

test('attendance rejects bad statuses and outsiders, and merges duplicates', async () => {
  const admin = await makeUser('admin', 'Admin');
  await Class.create({ name: 'Class 10' });
  await student();
  await student({ studentId: 2001, name: 'Other', class: 'Class 9' });
  const post = records => admin.as.post('/api/attendance').send({ date: '2026-01-05', class: 'Class 10', subject: 'Maths', records });
  await post([{ studentId: 2000, status: 'X' }]).expect(400);
  await post([{ studentId: 2001, status: 'P' }]).expect(400);
  await post([]).expect(400);
  const ok = await post([{ studentId: 2000, status: 'P' }, { studentId: '2000', status: 'A' }]).expect(200);
  assert.equal(ok.body.data.summary.total, 1);
  assert.equal(ok.body.data.summary.absent, 1);
  await Student.updateOne({ studentId: 2000 }, { class: 'Class 9' });
  await post([{ studentId: 2000, status: 'P' }]).expect(200);
});

test('a private class with a public name does not capture public attendance', async () => {
  const teacher = await makeUser('teacher', 'Teacher One', { assignedClasses: ['Class 10'] });
  await Class.create({ name: 'Class 10', isPrivate: true, ownerEmail: teacher.user.email });
  await Class.create({ name: 'Class 10' });
  await student();
  const res = await teacher.as.post('/api/attendance').send({ date: '2026-01-05', class: 'Class 10', records: [{ studentId: 2000, status: 'P' }] }).expect(200);
  assert.equal(res.body.data.isPrivate, false);
  assert.ok((await teacher.as.get('/api/attendance?date=2026-01-05&class=Class 10')).body.data);
});

test('marked dates cover only the class, subject and range asked for', async () => {
  const admin = await makeUser('admin', 'Admin');
  const teacher = await makeUser('teacher', 'Teacher One');
  await Class.create({ name: 'Class 10' });
  const add = (date, extra = {}) => Attendance.create({ date, class: 'Class 10', subject: 'Maths', records: [], ...extra });
  await add('2026-01-06');
  await add('2026-01-05');
  await add('2026-01-20');
  await add('2026-01-07', { subject: 'Fiqh' });
  await add('2026-01-08', { isPrivate: true, ownerEmail: 'other@example.test' });
  const url = '/api/attendance/dates?from=2026-01-04&to=2026-01-10&class=class 10&subject=maths';
  assert.deepEqual((await admin.as.get(url).expect(200)).body.data, ['2026-01-05', '2026-01-06']);
  assert.deepEqual((await teacher.as.get(url).expect(200)).body.data, ['2026-01-05', '2026-01-06']);
  await admin.as.get('/api/attendance/dates?from=2026-01-04&to=x&class=Class 10').expect(400);
  await request(app).get(url).expect(401);
});

test('students without sessions do not raise the class average', async () => {
  const admin = await makeUser('admin', 'Admin');
  await student();
  await student({ studentId: 2001, name: 'New', roll: 2 });
  await Attendance.create({ date: '2026-01-05', class: 'Class 10', records: [{ studentId: 2000, status: 'A' }] });
  const { body } = await admin.as.get('/api/reports/class?class=Class 10').expect(200);
  assert.equal(Number(body.summary.classAverage), 0);
  assert.equal(body.data[1].percent, null);
  assert.equal(body.data[1].status, 'No data');
});

test('undoing a class rename moves students and attendance back', async () => {
  const admin = await makeUser('admin', 'Admin');
  const cls = await Class.create({ name: 'Class 10' });
  await student();
  await Attendance.create({ date: '2026-01-05', class: 'Class 10', records: [] });
  await admin.as.put(`/api/classes/${cls._id}`).send({ name: 'Class X' }).expect(200);
  assert.equal((await Student.findOne()).class, 'Class X');
  assert.equal((await undoLatest(admin, cls._id)).status, 200);
  assert.equal((await Class.findById(cls._id)).name, 'Class 10');
  assert.equal((await Student.findOne()).class, 'Class 10');
  assert.equal((await Attendance.findOne()).class, 'Class 10');
});

test('a class with students cannot be deleted', async () => {
  const admin = await makeUser('admin', 'Admin');
  const cls = await Class.create({ name: 'Class 10' });
  const s = await student();
  await admin.as.delete(`/api/classes/${cls._id}`).expect(409);
  await Student.deleteOne({ _id: s._id });
  await admin.as.delete(`/api/classes/${cls._id}`).expect(200);
});

test('renaming a subject updates attendance and timetable, and undo reverts it', async () => {
  const admin = await makeUser('admin', 'Admin');
  await Class.create({ name: 'Class 10', assignedSubjects: ['Maths'] });
  const sub = await Subject.create({ name: 'Maths', assignedClasses: ['Class 10'] });
  await Attendance.create({ date: '2026-01-05', class: 'Class 10', subject: 'Maths', records: [] });
  await Attendance.create({ date: '2026-01-05', class: 'Class 9', subject: 'Maths', records: [] });
  await Timetable.create({ day: 'Monday', timeSlot: '9', class: 'Class 10', subject: 'Maths', teacherEmail: 'a@example.test' });
  await admin.as.put(`/api/subjects/${sub._id}`).send({ name: 'Algebra' }).expect(200);
  assert.deepEqual((await Subject.findById(sub._id)).assignedClasses, ['Class 10']);
  assert.equal((await Attendance.findOne({ class: 'Class 10' })).subject, 'Algebra');
  assert.equal((await Attendance.findOne({ class: 'Class 9' })).subject, 'Maths');
  assert.equal((await Timetable.findOne()).subject, 'Algebra');
  await undoLatest(admin, sub._id);
  assert.equal((await Attendance.findOne({ class: 'Class 10' })).subject, 'Maths');
  assert.deepEqual([...(await Class.findOne()).assignedSubjects], ['Maths']);
});

test('the last subject of a class can be removed', async () => {
  const admin = await makeUser('admin', 'Admin');
  const cls = await Class.create({ name: 'Class 10', assignedSubjects: ['Maths'] });
  await Subject.create({ name: 'Maths', assignedClasses: ['Class 10'] });
  await admin.as.put(`/api/classes/${cls._id}`).send({ assignedSubjects: [] }).expect(200);
  assert.equal((await Class.findById(cls._id)).assignedSubjects.length, 0);
  assert.equal(await Subject.countDocuments(), 0);
});

test('login by display name works only when one account has that name', async () => {
  const password = await bcrypt.hash('secret123', 4);
  await makeUser('teacher', 'Fathima', { password });
  const login = email => request(app).post('/api/auth/login').send({ email, password: 'secret123' });
  await login('Fathima').expect(200);
  await User.create({ name: 'fathima', email: 'second@example.test', password, role: 'teacher' });
  await login('Fathima').expect(401);
  assert.equal((await login('second@example.test').expect(200)).body.user.email, 'second@example.test');
});

test('a database failure is reported as 503, not as a bad session', async () => {
  const admin = await makeUser('admin', 'Admin');
  const original = User.findById;
  User.findById = () => ({ select: () => Promise.reject(new Error('down')) });
  try {
    await admin.as.get('/api/auth/me').expect(503);
    await request(app).get('/api/auth/me').set('Authorization', 'Bearer junk').expect(401);
  } finally {
    User.findById = original;
  }
});

test('the student dashboard uses Indian time and hides past events', async () => {
  const login = await makeUser('student', 'Login');
  await student({ userId: login.user._id });
  await Event.create([{ name: 'Past', date: '2020-01-01' }, { name: 'Future', date: '2999-01-01' }]);
  await Timetable.create({ day: 'Tuesday', timeSlot: '9', class: 'Class 10', subject: 'Maths', teacherEmail: 'a@example.test' });
  const { todayIso, weekdayName } = require('../server/utils/dateHelper');
  const mondayNightUtc = new Date('2026-01-05T20:00:00Z');
  assert.equal(todayIso(mondayNightUtc), '2026-01-06');
  assert.equal(weekdayName(mondayNightUtc), 'Tuesday');
  const { body } = await login.as.get('/api/student-portal/dashboard').expect(200);
  assert.deepEqual(body.upcomingEvents.map(e => e.name), ['Future']);
});

test('teachers cannot edit a message by sharing the sender display name', async () => {
  const Message = require('../server/models/Message');
  const teacher = await makeUser('teacher', 'Same Name');
  const m = await Message.create({ senderId: new mongoose.Types.ObjectId(), senderName: 'same name', senderEmail: 'x@example.test', text: 'hi' });
  await teacher.as.put(`/api/messages/${m._id}`).send({ text: 'changed' }).expect(403);
  await teacher.as.delete(`/api/messages/${m._id}`).expect(403);
});

test('the language header button can be saved', async () => {
  const admin = await makeUser('admin', 'Admin');
  const res = await admin.as.put('/api/admin/settings').send({ headerActionButton: 'language' }).expect(200);
  assert.equal(res.body.data.headerActionButton, 'language');
});

test('teacher edits still work when the setting allows them', async () => {
  await allowTeacherEdits();
  const teacher = await makeUser('teacher', 'Teacher One');
  await teacher.as.post('/api/classes').send({ name: 'Class 11', assignedSubjects: ['Maths'] }).expect(201);
  await teacher.as.post('/api/subjects').send({ name: 'Physics', assignedClasses: ['Class 11'] }).expect(201);
  assert.deepEqual([...(await Class.findOne()).assignedSubjects].sort(), ['Maths', 'Physics']);
});

test('the id audit reports first and repairs only when asked', async () => {
  const { audit } = require('../scripts/audit_student_ids');
  await Student.collection.dropIndexes();
  await Student.collection.insertMany([
    { studentId: 2000, name: 'First', class: 'Class 10', createdAt: new Date(1) },
    { studentId: '2000', name: 'Second', class: 'Class 10', createdAt: new Date(2) }
  ]);
  await Attendance.collection.insertOne({ date: '2026-01-05', class: 'Class 10', records: [{ studentId: '2000', status: 'P' }] });
  const log = () => {};
  assert.deepEqual(await audit({ log }), { asText: 1, shared: 1 });
  assert.equal((await Student.findOne({ name: 'Second' })).studentId, '2000');
  await audit({ apply: true, log });
  assert.equal((await Student.findOne({ name: 'First' })).studentId, 2000);
  assert.equal((await Student.findOne({ name: 'Second' })).studentId, 2001);
  assert.equal((await Attendance.findOne().lean()).records[0].studentId, 2000);
  assert.deepEqual(await audit({ log }), { asText: 0, shared: 0 });
});

test('leave requests need real dates in the right order', async () => {
  const login = await makeUser('student', 'Login');
  await student({ userId: login.user._id });
  const send = (fromDate, toDate) => login.as.post('/api/student-portal/leave-requests').send({ fromDate, toDate, reason: 'Fever' });
  assert.equal((await send('2026-02-31', '2026-03-01')).status, 400);
  assert.equal((await send('2026-03-02', '2026-03-01')).status, 400);
  assert.equal((await send('2026-03-01', '2026-03-02')).status, 201);
});

test('class subjects without a record are created once, and reading subjects writes nothing', async () => {
  const { ensureClassSubjects } = require('../server/utils/subjectSync');
  const admin = await makeUser('admin', 'Admin');
  await Subject.create({ name: 'Maths', subjectCode: 'M1', assignedClasses: ['Class 9'] });
  await Class.create({ name: 'Class 10', assignedSubjects: ['maths', 'Physics'] });
  await admin.as.get('/api/subjects').expect(200);
  assert.equal(await Subject.countDocuments(), 1);
  await ensureClassSubjects();
  await ensureClassSubjects();
  assert.equal(await Subject.countDocuments(), 3);
  assert.equal((await Subject.findOne({ name: 'maths' })).subjectCode, 'M1');
});

test('approved leave does not lower the percentage', async () => {
  const admin = await makeUser('admin', 'Admin');
  const st = await student();
  await student({ studentId: 2001, name: 'Always on leave', roll: 2 });
  const add = (day, status) => Attendance.create({ date: `2026-01-0${day}`, class: 'Class 10', records: [{ studentId: 2000, status }, { studentId: 2001, status: 'L' }] });
  await add(1, 'P'); await add(2, 'P'); await add(3, 'P'); await add(4, 'A'); await add(5, 'L');
  const { body } = await admin.as.get('/api/reports/class?class=Class 10').expect(200);
  assert.deepEqual(body.data.map(r => [r.percent, r.sessions, r.leave]), [[75, 5, 1], [null, 5, 5]]);
  assert.equal(Number(body.summary.classAverage), 75);
  const one = (await admin.as.get(`/api/students/${st._id}`).expect(200)).body.data;
  assert.deepEqual([one.attendancePercentage, one.attendanceSessions], [75, 5]);
});

test('monthly report follows the students into their earlier classes', async () => {
  const admin = await makeUser('admin', 'Admin');
  const teacher = await makeUser('teacher', 'Teacher One');
  await student({ class: 'BS2' });
  await student({ studentId: 2001, name: 'Other class', class: 'BS1' });
  await student({ studentId: 2000, name: 'Private twin', class: 'BS2', isPrivate: true, ownerEmail: 'other@example.test' });
  const add = (date, cls, records, extra = {}) => Attendance.create({ date, class: cls, subject: 'Fiqh', records, ...extra });
  await add('2025-11-03', 'BS1', [{ studentId: 2000, status: 'A' }, { studentId: 2001, status: 'P' }]);
  await add('2026-06-01', 'BS2', [{ studentId: '2000', status: 'P' }]);
  await add('2026-06-02', 'BS2', [{ studentId: 2000, status: 'L' }], { subject: 'Quran' });
  await add('2026-06-03', 'BS2', [{ studentId: 2000, status: 'A' }], { isPrivate: true, ownerEmail: 'other@example.test' });
  const get = async (who, q) => (await who.as.get(`/api/reports/months?class=bs2${q}`).expect(200)).body.data;
  const sum = rows => rows.counts.map(c => [c.month, c.class, c.present, c.absent, c.leave].join()).sort();

  const all = await get(teacher, '');
  assert.equal(all.length, 1);
  const perMonth = {};
  for (const c of all[0].counts) { const m = perMonth[c.month + c.class] ||= [0, 0, 0]; m[0] += c.present; m[1] += c.absent; m[2] += c.leave; }
  assert.deepEqual(perMonth, { '2025-11BS1': [0, 1, 0], '2026-06BS2': [1, 0, 1] });
  assert.deepEqual(sum((await get(teacher, '&year=2025'))[0]), ['2025-11,BS1,0,1,0']);
  assert.deepEqual(sum((await get(teacher, '&subject=quran'))[0]), ['2026-06,BS2,0,0,1']);
  const twin = (await get(admin, '')).find(r => r.name === 'Private twin');
  assert.deepEqual(sum(twin), ['2026-06,BS2,0,1,0']);
  await teacher.as.get('/api/reports/months').expect(400);
  await teacher.as.get('/api/reports/months?class=BS2&year=20x6').expect(400);
  await request(app).get('/api/reports/months?class=BS2').expect(401);
});

test('the teacher report has the timetable, what was taken and the school days', async () => {
  const teacher = await makeUser('teacher', 'Ustad');
  const slot = await Timetable.create({ day: 'Monday', days: ['Monday'], timeSlot: '09:00 - 09:45', class: 'Class 10', subject: 'Maths', teacherEmail: teacher.user.email });
  await Attendance.create({ date: '2026-01-05', class: 'class 10', subject: 'Maths', records: [], summary: { present: 3, absent: 1 }, markedByEmail: 'other@example.test' });
  await Attendance.create({ date: '2026-01-06', class: 'Class 9', subject: 'Fiqh', records: [] });
  await Attendance.create({ date: '2026-01-07', class: 'Class 10', subject: 'Maths', records: [], isPrivate: true, ownerEmail: 'other@example.test' });
  const { body } = await teacher.as.get(`/api/teachers/${teacher.user._id}/logs`).expect(200);
  assert.equal(body.timetable.length, 1);
  assert.deepEqual(body.marks.map(m => [m.date, m.present, m.absent]), [['2026-01-05', 3, 1]]);
  assert.deepEqual([...body.schoolDays].sort(), ['2026-01-05', '2026-01-06']);

  // A day added later counts from then on, the old day keeps its start
  await teacher.as.put(`/api/timetable/${slot._id}`).send({ days: ['Monday', 'Tuesday'] }).expect(200);
  assert.deepEqual(Object.keys((await Timetable.findById(slot._id)).startedOn), ['Tuesday']);
  await teacher.as.put(`/api/timetable/${slot._id}`).send({ days: ['Monday', 'Tuesday'], subject: 'Algebra' }).expect(200);
  assert.deepEqual(Object.keys((await Timetable.findById(slot._id)).startedOn).sort(), ['Monday', 'Tuesday']);
});
