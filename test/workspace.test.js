const test = require('node:test');
const assert = require('node:assert/strict');
const { useDatabase, makeUser } = require('./helpers');
const Class = require('../server/models/Class');
const Student = require('../server/models/Student');
const Attendance = require('../server/models/Attendance');

useDatabase();

test('resetting a workspace deletes only one\'s own private records, and the saved copy restores', async () => {
  const admin = await makeUser('admin', 'Head');
  const teacher = await makeUser('teacher', 'Asha');
  const email = teacher.user.email.toLowerCase();
  const own = { isPrivate: true, ownerEmail: email };
  const other = { isPrivate: true, ownerEmail: 'other@example.test' };
  await Class.create([{ name: 'Tuition', ...own }, { name: 'Tuition', ...other }, { name: 'Class 9' }]);
  await Student.create({ studentId: 'P-1', name: 'Mine', class: 'Tuition', roll: 1, ...own });
  await Attendance.create({ date: '2026-06-01', class: 'Tuition', records: [], ...own });
  await Attendance.create({ date: '2026-06-01', class: 'Class 9', records: [] });

  const copy = (await teacher.as.get('/api/workspace').expect(200)).body.data;
  assert.deepEqual([copy.classes.length, copy.students.length, copy.attendance.length], [1, 1, 1]);
  await teacher.as.delete('/api/workspace').expect(200);
  assert.deepEqual((await Class.find()).map(c => c.ownerEmail || '').sort(), ['', 'other@example.test']);
  assert.equal(await Student.countDocuments(), 0);
  assert.equal(await Attendance.countDocuments(), 1);

  await admin.as.post('/api/backup/import').send(copy).expect(200);
  assert.equal(await Student.countDocuments(own), 1);
  assert.equal(await Attendance.countDocuments(own), 1);
});

test('Admin cannot see a teacher\'s private workspace', async () => {
  const admin = await makeUser('admin', 'Head');
  const teacher = await makeUser('teacher', 'Asha');
  const own = { isPrivate: true, ownerEmail: teacher.user.email.toLowerCase() };
  const cls = await Class.create({ name: 'Tuition', ...own });
  await require('../server/models/Subject').create({ name: 'Arabic', ...own });
  await Student.create({ studentId: 'P-1', name: 'Mine', class: 'Tuition', roll: 1, ...own });
  await Attendance.create({ date: '2026-06-01', class: 'Tuition', records: [], ...own });
  await require('../server/models/ActivityLog').create({ action: 'Private Class Added: Tuition', performedBy: 'Asha', performedByEmail: own.ownerEmail, ...own });

  for (const url of ['/api/classes', '/api/classes?scope=private', '/api/subjects', '/api/subjects?scope=private', '/api/students', '/api/attendance?date=2026-06-01', '/api/logs']) {
    const { data } = (await admin.as.get(url).expect(200)).body;
    assert.deepEqual(data.filter(d => d.isPrivate), [], url);
  }
  await admin.as.delete(`/api/classes/${cls._id}`).expect(403);
  assert.equal((await teacher.as.get('/api/classes?scope=private').expect(200)).body.data.length, 1);
  assert.equal((await teacher.as.get('/api/subjects').expect(200)).body.data.length, 1);
});

test('a teacher works in the workspace with the school pages\' requests, kept apart from the school', async () => {
  const teacher = await makeUser('teacher', 'Asha');
  const add = (url, body) => teacher.as.post(url).send(body);
  await Class.create({ name: 'Class 9' });

  const cls = (await add('/api/classes', { name: 'Class 9', isPrivate: true }).expect(201)).body.data;
  await add('/api/subjects', { name: 'Arabic', assignedClasses: ['Class 9'], isPrivate: true }).expect(201);
  const st = (await add('/api/students', { name: 'Mine', class: 'Class 9', isPrivate: true }).expect(201)).body.data;
  await add('/api/attendance', { date: '2026-06-01', class: 'Class 9', subject: 'Arabic', scope: 'private', records: [{ studentId: st.studentId, status: 'A' }] }).expect(200);

  assert.equal((await Attendance.findOne()).isPrivate, true);
  const names = async scope => (await teacher.as.get(`/api/students?scope=${scope}`).expect(200)).body.data.map(s => s.name);
  assert.deepEqual([await names('private'), await names('public')], [['Mine'], []]);
  const taken = async scope => (await teacher.as.get(`/api/attendance?scope=${scope}&date=2026-06-01&class=Class 9&subject=Arabic`).expect(200)).body.data;
  assert.equal((await taken('private')).records.length, 1);
  assert.equal(await taken('public'), null);
  const report = (await teacher.as.get('/api/reports/class?class=Class 9&scope=private').expect(200)).body.data;
  assert.deepEqual(report.map(r => [r.name, r.absent]), [['Mine', 1]]);

  // A class that only the school has is not taken into the workspace
  await Class.deleteOne({ _id: cls._id });
  await add('/api/attendance', { date: '2026-06-02', class: 'Class 9', scope: 'private', records: [] }).expect(404);

  await teacher.as.delete('/api/attendance?scope=private&date=2026-06-01&class=Class 9&subject=Arabic').expect(404);
});

test('a workspace timetable is its owner\'s alone and never part of the school\'s', async () => {
  const admin = await makeUser('admin', 'Head');
  const teacher = await makeUser('teacher', 'Asha');
  const slot = { day: 'Monday', timeSlot: '6:00 PM - 7:00 PM', class: 'Tuition', subject: 'Arabic' };
  const mine = (await teacher.as.post('/api/timetable').send({ ...slot, isPrivate: true, teacherEmail: admin.user.email }).expect(201)).body.data;
  assert.equal(mine.teacherEmail, teacher.user.email.toLowerCase());

  const ids = async (who, query) => (await who.as.get(`/api/timetable${query}`).expect(200)).body.data.length;
  assert.deepEqual([await ids(teacher, '?scope=private'), await ids(teacher, ''), await ids(admin, ''), await ids(admin, '?scope=private')], [1, 0, 0, 0]);
  await admin.as.put(`/api/timetable/${mine._id}`).send({ subject: 'Other' }).expect(403);
  await admin.as.delete(`/api/timetable/${mine._id}`).expect(403);

  const copy = (await teacher.as.get('/api/workspace').expect(200)).body.data;
  assert.equal(copy.timetable.length, 1);
  await teacher.as.delete('/api/workspace').expect(200);
  assert.equal(await ids(teacher, '?scope=private'), 0);
  await admin.as.post('/api/backup/import').send({ title: 'Personal Workspace', owner: 'Asha', ...copy }).expect(200);
  assert.equal(await ids(teacher, '?scope=private'), 1);
});
