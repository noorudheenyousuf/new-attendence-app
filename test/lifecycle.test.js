const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { useDatabase, makeUser } = require('./helpers');
const Student = require('../server/models/Student');
const ActivityLog = require('../server/models/ActivityLog');
const Class = require('../server/models/Class');
const Subject = require('../server/models/Subject');
const User = require('../server/models/User');
const Attendance = require('../server/models/Attendance');
const AppSettings = require('../server/models/AppSettings');
const Enrollment = require('../server/models/Enrollment');
const PromotionBatch = require('../server/models/PromotionBatch');
const Announcement = require('../server/models/Announcement');
const Event = require('../server/models/Event');
const LeaveRequest = require('../server/models/LeaveRequest');

useDatabase();

const student = (studentId, extra = {}) => Student.create({ studentId, name: `S${studentId}`, class: 'Class 9', roll: 1, ...extra });
const classes = (...names) => Class.create(names.map((name, order) => ({ name, order })));
const years = { fromAcademicYear: '2026-27', toAcademicYear: '2027-28' };

test('promotion continues roll numbers after students already in the target class', async () => {
  const admin = await makeUser('admin', 'Admin');
  await classes('Class 9', 'Class 10');
  await student(2000, { class: 'Class 10', roll: 4 });
  const a = await student(2001);
  const rejected = await student(2002, { registrationStatus: 'rejected', roll: 2 });
  await admin.as.post('/api/promotion/execute').send({ ...years, sourceClasses: ['Class 9'] }).expect(200);
  const moved = await Student.findById(a._id);
  assert.equal(moved.class, 'Class 10');
  assert.equal(moved.roll, 5);
  assert.equal((await Student.findById(rejected._id)).class, 'Class 9');
});

test('whole-school promotion starts rolls at 1', async () => {
  const admin = await makeUser('admin', 'Admin');
  await classes('Class 9', 'Class 10');
  const a = await student(2000);
  const b = await student(2001, { class: 'Class 10', roll: 7 });
  await admin.as.post('/api/promotion/execute').send({ ...years, mode: 'whole-school' }).expect(200);
  assert.equal((await Student.findById(a._id)).roll, 1);
  assert.equal((await Student.findById(b._id)).lifecycleStatus, 'alumni');
});

test('class names with a dot keep their mapping', async () => {
  const admin = await makeUser('admin', 'Admin');
  await classes('B.Com 1', 'Other', 'B.Com 2');
  await student(2000, { class: 'B.Com 1' });
  const { body } = await admin.as.post('/api/promotion/preview')
    .send({ sourceClasses: ['B.Com 1'], classMappings: [{ from: 'B.Com 1', to: 'B.Com 2' }] }).expect(200);
  assert.equal(body.data.items[0].newClass, 'B.Com 2');
  const old = await admin.as.post('/api/promotion/preview').send({ sourceClasses: ['Other'], classMappings: { Other: 'B.Com 1' } }).expect(200);
  assert.equal(old.body.data.items.length, 0);
});

test('running the same promotion twice moves students once', async () => {
  const admin = await makeUser('admin', 'Admin');
  await classes('Class 8', 'Class 9', 'Class 10');
  const s = await student(2000, { class: 'Class 8' });
  const run = () => admin.as.post('/api/promotion/execute').send({ ...years, mode: 'whole-school' });
  const results = await Promise.all([run(), run()]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 400]);
  assert.equal((await Student.findById(s._id)).class, 'Class 9');
  assert.equal(await PromotionBatch.countDocuments(), 1);
  assert.equal(await Enrollment.countDocuments(), 1);
});

test('a failure part-way through promotion changes nothing', async () => {
  const admin = await makeUser('admin', 'Admin');
  await classes('Class 9', 'Class 10');
  await student(2000);
  const original = Enrollment.insertMany;
  Enrollment.insertMany = () => Promise.reject(new Error('boom'));
  try {
    await admin.as.post('/api/promotion/execute').send({ ...years, sourceClasses: ['Class 9'] }).expect(500);
  } finally {
    Enrollment.insertMany = original;
  }
  assert.equal((await Student.findOne()).class, 'Class 9');
  assert.equal(await PromotionBatch.countDocuments(), 0);
});

test('undoing a promotion restores the students and the academic year, newest first', async () => {
  const admin = await makeUser('admin', 'Admin');
  await AppSettings.create({ currentAcademicYear: '2026-27' });
  await classes('Class 9', 'Class 10', 'Class 11');
  const s = await student(2000);
  const first = await admin.as.post('/api/promotion/execute').send({ ...years, mode: 'whole-school' }).expect(200);
  assert.equal((await AppSettings.findOne()).currentAcademicYear, '2027-28');
  const second = await admin.as.post('/api/promotion/execute')
    .send({ fromAcademicYear: '2027-28', toAcademicYear: '2028-29', mode: 'whole-school' }).expect(200);
  await admin.as.post(`/api/promotion/undo/${first.body.data.batchId}`).expect(409);
  await admin.as.post(`/api/promotion/undo/${second.body.data.batchId}`).expect(200);
  assert.equal((await AppSettings.findOne()).currentAcademicYear, '2027-28');
  await admin.as.post(`/api/promotion/undo/${first.body.data.batchId}`).expect(200);
  assert.equal((await AppSettings.findOne()).currentAcademicYear, '2026-27');
  assert.equal((await Student.findById(s._id)).class, 'Class 9');
});

async function fillEverything() {
  const admin = await makeUser('admin', 'Admin');
  const login = await makeUser('student', 'Login', { password: 'hash' });
  await classes('Class 9', 'Class 10');
  await Subject.create([
    { name: 'Maths', subjectCode: 'MATH101', assignedClasses: ['Class 9'] },
    { name: 'Maths', subjectCode: 'MATH101', assignedClasses: ['Class 10'] }
  ]);
  const s = await student(2000, { userId: login.user._id });
  await User.updateOne({ _id: login.user._id }, { studentRef: s._id });
  await Attendance.create({ date: '2026-01-05', class: 'Class 9', records: [{ studentId: 2000, status: 'P' }] });
  await Announcement.create({ title: 'T', description: 'D' });
  await Event.create({ name: 'E', date: '2026-02-01' });
  await LeaveRequest.create({ studentId: 2000, studentRef: s._id, userId: login.user._id, studentName: 'S', class: 'Class 9', fromDate: '2026-01-01', toDate: '2026-01-02', reason: 'r' });
  await Enrollment.create({ studentRef: s._id, studentId: 2000, academicYear: '2026-27', className: 'Class 9', roll: 1 });
  return { admin, login, s };
}

test('a backup restored into a new database keeps every record and link', async () => {
  const { admin, s } = await fillEverything();
  const backup = JSON.parse((await admin.as.get('/api/backup/export').expect(200)).text);
  await Promise.all(Object.values(mongoose.connection.collections).map(c => c.deleteMany({})));
  // The new database has its own admin and its own copy of the login under a different _id
  const fresh = await makeUser('admin', 'Admin');
  await fresh.as.post('/api/backup/import').send(backup).expect(200);
  const restored = await Student.findOne({ studentId: 2000 });
  assert.equal(String(restored._id), String(s._id));
  const login = await User.findById(restored.userId);
  assert.equal(login.name, 'Login');
  assert.equal(String(login.studentRef), String(restored._id));
  assert.equal(await Subject.countDocuments(), 2);
  assert.equal(await User.countDocuments({ role: 'admin' }), 1);
  for (const M of [Announcement, Event, LeaveRequest, Enrollment, Attendance]) assert.equal(await M.countDocuments(), 1, M.modelName);
  await fresh.as.post('/api/backup/import').send(backup).expect(200);
  assert.equal(await Student.countDocuments(), 1);
  assert.equal(await Subject.countDocuments(), 2);
});

test('restore remaps links when the login already exists under another id', async () => {
  const { admin, login } = await fillEverything();
  const backup = JSON.parse((await admin.as.get('/api/backup/export')).text);
  await Student.deleteMany({});
  await User.deleteOne({ _id: login.user._id });
  const other = await makeUser('student', 'Login', { password: 'keep-me' });
  await admin.as.post('/api/backup/import').send(backup).expect(200);
  const restored = await Student.findOne({ studentId: 2000 });
  assert.equal(String(restored.userId), String(other.user._id));
  assert.equal((await User.findById(other.user._id).select('+password')).password, 'keep-me');
});

test('a damaged backup is refused and changes nothing', async () => {
  const { admin } = await fillEverything();
  const backup = JSON.parse((await admin.as.get('/api/backup/export')).text);
  backup.students[0].name = 'Changed';
  backup.attendance[0].records = 'broken';
  await admin.as.post('/api/backup/import').send(backup).expect(400);
  assert.equal((await Student.findOne()).name, 'S2000');
  await admin.as.post('/api/backup/import').send({ students: 'x' }).expect(400);
});

test('one finished year is deleted, only after its file was saved', async () => {
  const { admin } = await fillEverything();
  await Attendance.deleteMany({});
  const add = date => Attendance.create({ date, class: 'Class 9', records: [{ studentId: 2000, status: 'P' }] });
  await add('2024-06-01');
  await add('2025-05-31');
  await add('2025-06-01');
  await add('2026-06-01');
  const students = await Student.countDocuments();
  const remove = year => admin.as.post('/api/backup/cleanup-year').send({ year });

  await remove('2024-25').expect(400);   // not saved yet
  const file = JSON.parse((await admin.as.get('/api/backup/year-archive?year=2024-25').expect(200)).text);
  assert.deepEqual(file.attendance.map(a => a.date), ['2024-06-01', '2025-05-31']);
  await remove('2026-27').expect(400);   // the running year
  await remove('2025-26').expect(400);   // the year before it is kept
  await new Promise(r => setTimeout(r, 20));
  await add('2024-07-01');               // recorded after the file

  const before = (await admin.as.get('/api/backup/storage').expect(200)).body.data;
  assert.deepEqual(before.years.map(y => [y.year, y.sessions, y.canDelete]), [['2026-27', 1, false], ['2025-26', 1, false], ['2024-25', 3, false]]);
  assert.ok(before.used > 0 && before.parts.length === 5);

  await remove('2024-25').expect(200);
  assert.deepEqual((await Attendance.find().sort({ date: 1 })).map(a => a.date), ['2024-07-01', '2025-06-01', '2026-06-01']);
  assert.equal(await Student.countDocuments(), students);
});

test('the Admin chooses when a year starts and ends, and the next one follows', async () => {
  const admin = await makeUser('admin', 'Head');
  await Attendance.create({ date: '2026-04-10', class: 'Class 9', records: [] });
  const set = body => admin.as.put('/api/backup/years/2025-26').send(body);
  await set({ from: '2024-04-01', to: '2026-03-31' }).expect(400);
  await set({ from: '2025-04-01', to: '2026-03-31' }).expect(200);
  const { years } = (await admin.as.get('/api/backup/storage').expect(200)).body.data;
  assert.deepEqual(years.map(y => [y.year, y.from, y.to, y.sessions]),
    [['2026-27', '2026-04-01', '2027-05-31', 1], ['2025-26', '2025-04-01', '2026-03-31', 0]]);
});

test('a year file is not accepted as a backup, and old events are removed', async () => {
  const admin = await makeUser('admin', 'Head');
  const file = JSON.parse((await admin.as.get('/api/backup/year-archive').expect(200)).text);
  await admin.as.post('/api/backup/import').send(file).expect(400);
  await Event.create([{ name: 'Old', date: '2020-01-01' }, { name: 'New', date: '2999-01-01' }]);
  await require('../server/utils/retention').removeOldEvents();
  assert.deepEqual((await Event.find()).map(e => e.name), ['New']);
});

test('a year file keeps a deleted student and says which dates it covers', async () => {
  const { admin } = await fillEverything();
  await Attendance.deleteMany({});
  await Attendance.create({ date: '2025-06-02', class: 'Class 9', records: [{ studentId: 2000, status: 'P' }] });
  await Attendance.create({ date: '2026-03-28', class: 'Class 9', records: [{ studentId: 2000, status: 'A' }] });
  const student = await Student.findOne({ studentId: 2000 });
  await admin.as.delete(`/api/students/${student._id}`).expect(200);

  const res = await admin.as.get('/api/backup/year-archive?year=2025-26').expect(200);
  assert.match(res.headers['content-disposition'], /2025-26_02-Jun-2025_to_28-Mar-2026\.json/);
  const file = JSON.parse(res.text);
  assert.deepEqual(file.removedStudents.map(s => s.studentId), [2000]);
  assert.ok(!file.students.some(s => s.studentId === 2000));
  const csv = await admin.as.get('/api/backup/year-csv?type=attendance&year=2025-26').expect(200);
  assert.match(csv.text, /S2000/);

  await admin.as.post('/api/backup/import').send(file).expect(400);   // Restore takes full backups only
  assert.equal(await Student.countDocuments({ studentId: 2000 }), 0);
});

test('the Activity Log page gets every entry, other lists the last 100', async () => {
  const admin = await makeUser('admin', 'Head');
  await ActivityLog.insertMany(Array.from({ length: 130 }, (_, i) => ({ action: `Entry ${i}` })));
  assert.equal((await admin.as.get('/api/logs').expect(200)).body.data.length, 100);
  assert.equal((await admin.as.get('/api/logs?all=1').expect(200)).body.data.length, 130);
});

test('Clear Attendance removes attendance only', async () => {
  const { admin } = await fillEverything();
  await Attendance.create({ date: '2026-06-02', class: 'Class 9', records: [] });
  const students = await Student.countDocuments();
  await admin.as.post('/api/admin/clear-data').expect(200);
  assert.equal(await Attendance.countDocuments({ isPrivate: { $ne: true } }), 0);
  assert.equal(await Student.countDocuments(), students);
});

test('reset clears all school data and keeps only admins', async () => {
  const { admin } = await fillEverything();
  await admin.as.post('/api/admin/reset-app').expect(200);
  for (const M of [Student, Class, Subject, Attendance, Announcement, Event, LeaveRequest, Enrollment, PromotionBatch]) {
    assert.equal(await M.countDocuments(), 0, M.modelName);
  }
  assert.deepEqual((await User.find()).map(u => u.role), ['admin']);
});

test('a promotion made after the restored backup can be run again', async () => {
  const { admin } = await fillEverything();
  const backup = JSON.parse((await admin.as.get('/api/backup/export')).text);
  const promote = () => admin.as.post('/api/promotion/execute').send({ ...years, sourceClasses: ['Class 9'] });
  await promote().expect(200);
  await admin.as.post('/api/backup/import').send(backup).expect(200);
  assert.equal((await Student.findOne()).class, 'Class 9');
  await promote().expect(200);
  assert.equal((await Student.findOne()).class, 'Class 10');
});
