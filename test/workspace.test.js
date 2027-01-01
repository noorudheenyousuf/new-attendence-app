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
