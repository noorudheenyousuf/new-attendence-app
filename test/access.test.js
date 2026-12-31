const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { app, request, useDatabase, makeUser, allowTeacherEdits } = require('./helpers');
const Student = require('../server/models/Student');
const Class = require('../server/models/Class');
const Subject = require('../server/models/Subject');
const User = require('../server/models/User');
const ActivityLog = require('../server/models/ActivityLog');
const Attendance = require('../server/models/Attendance');

useDatabase();

const student = (extra = {}) => Student.create({ studentId: 2000, name: 'Asha', class: 'Class 10', roll: 1, ...extra });

test('undoing an outcomer approval never deletes the student', async () => {
  const admin = await makeUser('admin', 'Admin');
  const s = await student({ registrationStatus: 'pending' });
  await admin.as.put(`/api/students/outcomers/${s._id}/approve`).send({ class: 'Class 10' }).expect(200);
  const log = await ActivityLog.findOne({ entityId: String(s._id) });
  await admin.as.post(`/api/logs/${log._id}/undo`);
  assert.ok(await Student.findById(s._id));
});

test('older logs without a snapshot cannot delete records', async () => {
  const admin = await makeUser('admin', 'Admin');
  const s = await student();
  for (const action of ['Outcomer Verified & Enrolled: Asha', 'Student Self-Registered: Asha', 'Outcomer Submission Not Approved: Asha']) {
    const log = await ActivityLog.create({ action, entityType: 'student', entityId: String(s._id), canUndo: true });
    await admin.as.post(`/api/logs/${log._id}/undo`).expect(400);
  }
  assert.ok(await Student.findById(s._id));
});

test('undoing a real creation still removes the new student', async () => {
  const admin = await makeUser('admin', 'Admin');
  const res = await admin.as.post('/api/students').send({ name: 'New', class: 'Class 10' }).expect(201);
  const log = await ActivityLog.findOne({ entityId: res.body.data._id });
  await admin.as.post(`/api/logs/${log._id}/undo`).expect(200);
  assert.equal(await Student.findById(res.body.data._id), null);
});

test('outcomer routes only touch pending public submissions', async () => {
  const teacher = await makeUser('teacher', 'Teacher One');
  const enrolled = await student();
  const priv = await student({ studentId: 'P-101', isPrivate: true, ownerEmail: 'other@example.test' });
  for (const s of [enrolled, priv]) {
    for (const q of ['', '?permanent=true']) {
      const res = await teacher.as.delete(`/api/students/outcomers/${s._id}/reject${q}`);
      assert.ok(res.status >= 400);
    }
    const res = await teacher.as.put(`/api/students/outcomers/${s._id}/approve`).send({ class: 'Class 1' });
    assert.ok(res.status >= 400);
    const after = await Student.findById(s._id);
    assert.equal(after.class, 'Class 10');
    assert.equal(after.registrationStatus, 'approved');
  }
});

test('pending submissions can still be rejected and then removed', async () => {
  const teacher = await makeUser('teacher', 'Teacher One');
  const s = await student({ registrationStatus: 'pending' });
  await teacher.as.delete(`/api/students/outcomers/${s._id}/reject`).expect(200);
  assert.equal((await Student.findById(s._id)).registrationStatus, 'rejected');
  await teacher.as.delete(`/api/students/outcomers/${s._id}/reject?permanent=true`).expect(200);
  assert.equal(await Student.findById(s._id), null);
});

test('a refused submission keeps its reason and can go back to pending', async () => {
  const teacher = await makeUser('teacher', 'Teacher One');
  const s = await student({ registrationStatus: 'pending' });
  await teacher.as.put(`/api/students/outcomers/${s._id}/restore`).expect(404);
  await teacher.as.delete(`/api/students/outcomers/${s._id}/reject`).send({ reason: ' Wrong class ' }).expect(200);
  assert.equal((await Student.findById(s._id)).rejectionReason, 'Wrong class');
  await teacher.as.put(`/api/students/outcomers/${s._id}/restore`).expect(200);
  const after = await Student.findById(s._id);
  assert.equal(after.registrationStatus, 'pending');
  assert.equal(after.rejectionReason, '');
});

test('merge refuses an enrolled source and a private target', async () => {
  const teacher = await makeUser('teacher', 'Teacher One');
  const login = await makeUser('student', 'Login');
  const source = await student({ userId: login.user._id });
  const target = await student({ studentId: 2001, name: 'Target' });
  assert.ok((await teacher.as.post(`/api/students/outcomers/${source._id}/merge-into/${target._id}`)).status >= 400);
  assert.ok(await Student.findById(source._id));
  source.registrationStatus = 'pending';
  await source.save();
  const priv = await student({ studentId: 'P-101', isPrivate: true, ownerEmail: 'other@example.test' });
  assert.ok((await teacher.as.post(`/api/students/outcomers/${source._id}/merge-into/${priv._id}`)).status >= 400);
  await teacher.as.post(`/api/students/outcomers/${source._id}/merge-into/${target._id}`).expect(200);
});

test('a password signup with a student email does not expose that student', async () => {
  await makeUser('admin', 'Admin');
  const s = await student({ personalDetails: { studentEmail: 'asha@example.test', dob: '2010-01-01' } });
  const reg = await request(app).post('/api/auth/register')
    .send({ name: 'Someone', email: 'asha@example.test', password: 'secret123', portal: 'student' }).expect(201);
  const auth = ['Authorization', `Bearer ${reg.body.token}`];
  const me = await request(app).get('/api/student-portal/me').set(...auth).expect(200);
  assert.equal(me.body.registered, false);
  assert.equal((await Student.findById(s._id)).userId, null);
  await request(app).post('/api/student-portal/link-existing').set(...auth)
    .send({ studentId: 2000, verifyDob: '2010-01-01' }).expect(200);
});

test('a login already linked to a student keeps working', async () => {
  const login = await makeUser('student', 'Login');
  const s = await student({ userId: login.user._id });
  await User.updateOne({ _id: login.user._id }, { studentRef: s._id });
  assert.equal((await login.as.get('/api/student-portal/me')).body.registered, true);
});

test('restart seeding does not add demo data to a used database', async () => {
  const seed = require('../server/utils/seed');
  await makeUser('admin', 'Admin');
  await seed();
  assert.equal(await Attendance.countDocuments(), 0);
  assert.equal(await Student.countDocuments(), 0);
  assert.equal(await ActivityLog.countDocuments(), 0);
});

test('teachers cannot take over public subjects or classes', async () => {
  const teacher = await makeUser('teacher', 'Teacher One');
  const holder = await makeUser('teacher', 'Holder', { classTeacherOf: 'Class 10' });
  await Class.create({ name: 'Class 10', classTeacher: 'Holder', classTeacherEmail: holder.user.email });
  const subject = await Subject.create({ name: 'Maths', teacher: 'Holder', assignedClasses: ['Class 10'] });
  await teacher.as.post('/api/subjects').send({ name: 'Maths', teacher: 'Teacher One', assignedClasses: ['Class 10'] }).expect(403);
  assert.equal((await Subject.findById(subject._id)).teacher, 'Holder');
  await teacher.as.post('/api/classes').send({ name: 'Class 11' }).expect(403);
  await teacher.as.post('/api/classes').send({ name: 'Class 10', isPrivate: true }).expect(201);
  assert.equal((await User.findById(holder.user._id)).classTeacherOf, 'Class 10');
  assert.equal((await User.findById(teacher.user._id)).classTeacherOf, '');
});

test('only an admin can change another teacher phone', async () => {
  await allowTeacherEdits();
  const teacher = await makeUser('teacher', 'Teacher One');
  const victim = await makeUser('teacher', 'Victim', { phone: '9000000001' });
  await teacher.as.put(`/api/teachers/${victim.user._id}`).send({ phone: '9000000009' }).expect(403);
  await teacher.as.put(`/api/teachers/${victim.user._id}`).send({ phone: '9000000001', name: 'Victim' }).expect(200);
  await teacher.as.put(`/api/teachers/${teacher.user._id}`).send({ phone: '9000000008' }).expect(200);
});

test('the last admin stays admin and students cannot be promoted', async () => {
  const admin = await makeUser('admin', 'Admin');
  const login = await makeUser('student', 'Login');
  await admin.as.put(`/api/admin/teachers/${admin.user._id}/toggle-admin`).expect(400);
  await admin.as.put(`/api/teachers/${admin.user._id}`).send({ role: 'teacher' }).expect(400);
  await admin.as.put(`/api/admin/teachers/${login.user._id}/toggle-admin`).expect(400);
  await admin.as.put(`/api/teachers/${login.user._id}`).send({ role: 'admin' }).expect(400);
  assert.equal((await User.findById(login.user._id)).role, 'student');
});

test('form links expire and cannot change school-managed fields', async () => {
  const teacher = await makeUser('teacher', 'Teacher One');
  const s = await student({ academicStatus: { rank: '5', admissionNo: 'A1' } });
  const { body } = await teacher.as.get(`/api/students/${s._id}/form-fill-link`).expect(200);
  const params = new URL(body.data.path, 'http://x').searchParams;
  const sid = params.get('sid');
  const sig = params.get('sig');
  await request(app).get('/api/students/public-prefill').query({ sid, sig }).expect(200);
  await request(app).post('/api/students/public-submit').send({
    sid, sig, name: 'Asha K', class: 'Class 1', academicStatus: { rank: '1', admissionNo: 'Z9' }
  }).expect(200);
  const after = await Student.findById(s._id);
  assert.equal(after.name, 'Asha K');
  assert.equal(after.class, 'Class 10');
  assert.equal(after.academicStatus.rank, '5');
  assert.equal(after.academicStatus.admissionNo, 'A1');
  const oldStyle = crypto.createHmac('sha256', process.env.JWT_SECRET).update(`student-form:${sid}`).digest('hex').slice(0, 24);
  await request(app).get('/api/students/public-prefill').query({ sid, sig: oldStyle }).expect(403);
  const realNow = Date.now;
  Date.now = () => realNow() + 15 * 24 * 60 * 60 * 1000;
  try {
    await request(app).get('/api/students/public-prefill').query({ sid, sig }).expect(403);
  } finally {
    Date.now = realNow;
  }
});

test('approving a form keeps the roll number it was given', async () => {
  const admin = await makeUser('admin', 'Admin');
  const form = (name, roll) => student({ name, roll, studentId: 7000 + roll, registrationStatus: 'pending' });
  const approve = async (s, cls) => (await admin.as.put(`/api/students/outcomers/${s._id}/approve`).send({ class: cls }).expect(200),
  (await Student.findById(s._id)).roll);
  const first = await form('Asha', 10);
  const second = await form('Bina', 11);
  assert.equal(await approve(first, 'Class 10'), 10);
  assert.equal(await approve(second, 'Class 9'), 1);
});

test('notices and events need a sign-in', async () => {
  const teacher = await makeUser('teacher', 'Teacher One');
  for (const url of ['/api/announcements', '/api/events']) {
    await request(app).get(url).expect(401);
    await teacher.as.get(url).expect(200);
  }
});

test('teachers see only their own activity and no snapshots', async () => {
  const teacher = await makeUser('teacher', 'Teacher One');
  const admin = await makeUser('admin', 'Admin');
  await ActivityLog.create({ action: 'mine', performedByEmail: teacher.user.email, previousState: { phone: 'x' } });
  await ActivityLog.create({ action: 'other', performedByEmail: 'other@example.test', previousState: { phone: 'x' } });
  const mine = (await teacher.as.get('/api/logs').expect(200)).body.data;
  assert.deepEqual(mine.map(l => l.action), ['mine']);
  assert.equal(mine[0].previousState, undefined);
  const all = (await admin.as.get('/api/logs').expect(200)).body.data;
  assert.equal(all.length, 2);
  assert.equal(all[0].previousState, undefined);
});

test('signed-out visitors get names only', async () => {
  await Class.create({ name: 'Class 10', classTeacher: 'Holder', classTeacherEmail: 'h@example.test' });
  await Subject.create({ name: 'Maths', teacher: 'Holder', teacherEmail: 'h@example.test', assignedClasses: ['Class 10'] });
  for (const path of ['/api/classes', '/api/subjects']) {
    const res = await request(app).get(path).expect(200);
    assert.equal(res.body.data.length, 1);
    assert.doesNotMatch(JSON.stringify(res.body), /h@example\.test|Holder/);
  }
});

test('only an admin can reset a password, and old sessions stop working', async () => {
  const admin = await makeUser('admin', 'Admin');
  const teacher = await makeUser('teacher', 'Teacher');
  const pupil = await makeUser('student', 'Pupil');
  const url = `/api/admin/accounts/${pupil.user._id}/reset-password`;
  await teacher.as.put(url).expect(403);
  await pupil.as.put(url).expect(403);
  await request(app).put(url).expect(401);
  await admin.as.put(`/api/admin/accounts/${admin.user._id}/reset-password`).expect(400);
  await admin.as.put('/api/admin/accounts/nope/reset-password').expect(404);

  // Token issued well before the reset
  const jwt = require('jsonwebtoken');
  const oldToken = jwt.sign({ id: pupil.user._id, iat: Math.floor(Date.now() / 1000) - 60 }, process.env.JWT_SECRET);
  const me = () => request(app).get('/api/auth/me').set('Authorization', `Bearer ${oldToken}`);
  await me().expect(200);
  const { body } = await admin.as.put(url).expect(200);
  await me().expect(401);
  await request(app).post('/api/auth/login')
    .send({ email: body.data.loginId, password: body.data.temporaryPassword }).expect(200);
  const logs = JSON.stringify(await ActivityLog.find().lean());
  assert.match(logs, /Password Reset: Pupil/);
  assert.ok(!logs.includes(body.data.temporaryPassword));
});
