const { test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Student = require('../server/models/Student');
const { app, request, useDatabase, makeUser } = require('./helpers');

useDatabase();

const login = (email, password, portal) => request(app).post('/api/auth/login').send({ email, password, portal });
const maxAge = res => Number(/Max-Age=(\d+)/.exec(res.headers['set-cookie'][0])[1]);

test('students and staff can only sign in on their own page', async () => {
  const password = await bcrypt.hash('secret123', 4);
  await makeUser('student', 'Kid', { password });
  await makeUser('teacher', 'Sir', { password });

  assert.equal(maxAge(await login('kid@example.test', 'secret123', 'student').expect(200)), 400 * 86400);
  assert.equal(maxAge(await login('sir@example.test', 'secret123', 'staff').expect(200)), 30 * 86400);
  for (const [email, portal] of [['kid@example.test', 'staff'], ['sir@example.test', 'student']]) {
    const res = await login(email, 'secret123', portal).expect(403);
    assert.equal(res.body.code, 'WRONG_PORTAL');
    assert.equal(res.headers['set-cookie'], undefined);
  }
  await login('sir@example.test', 'wrong', 'student').expect(401);
});

test('ten wrong passwords pause that account only', async () => {
  const password = await bcrypt.hash('secret123', 4);
  const { user } = await makeUser('student', 'Kid', { password });
  await makeUser('student', 'Friend', { password });
  const tries = await Promise.all(Array.from({ length: 14 }, () => login('kid@example.test', 'wrong', 'student')));
  assert.equal(tries.filter(r => r.status === 401).length, 10);
  assert.equal(tries.filter(r => r.status === 429).length, 4);
  await login('kid@example.test', 'secret123', 'student').expect(429);
  await login('friend@example.test', 'secret123', 'student').expect(200);

  await user.updateOne({ loginAttemptAt: new Date(Date.now() - 16 * 60 * 1000) });
  await login('kid@example.test', 'secret123', 'student').expect(200);
  await login('kid@example.test', 'wrong', 'student').expect(401);
});

test('forty students can sign in from one address', async () => {
  const password = await bcrypt.hash('secret123', 4);
  for (let i = 0; i < 40; i++) await makeUser('student', `Kid ${i}`, { password });
  for (let i = 0; i < 40; i++) await login(`kid${i}@example.test`, 'secret123', 'student').expect(200);
});

test('opening the app renews an older session but not a fresh one', async () => {
  const kid = await makeUser('student', 'Kid');
  const sir = await makeUser('teacher', 'Sir');
  const me = (u, days) => request(app).get('/api/auth/me').set('Authorization',
    `Bearer ${jwt.sign({ id: u.user._id, role: u.user.role }, process.env.JWT_SECRET, { expiresIn: days * 86400 })}`).expect(200);
  assert.equal(maxAge(await me(kid, 5)), 400 * 86400);
  assert.equal((await me(kid, 400)).headers['set-cookie'], undefined);
  assert.equal(maxAge(await me(sir, 5)), 30 * 86400);
  assert.equal((await me(sir, 30)).headers['set-cookie'], undefined);
});

test('birthdays cannot be guessed, even from many accounts', async () => {
  await Student.create({ name: 'Asha', class: 'Class A', roll: 1, studentId: 3000, personalDetails: { dob: '2010-01-01' } });
  const link = async (n, verifyDob) => (await (await makeUser('student', `Guess ${n}`)).as
    .post('/api/student-portal/link-existing').send({ studentId: 3000, verifyDob })).status;
  for (let i = 0; i < 10; i++) assert.equal(await link(i, '2011-01-01'), 400);
  assert.equal(await link(10, '2010-01-01'), 429);
});

test('the app installed from the student page opens the student page', async () => {
  const start = async url => (await request(app).get(url).expect(200)).body.start_url;
  assert.equal(await start('/manifest.json?v=1&portal=student'), '/?portal=student');
  assert.equal(await start('/manifest.json'), '/');
});

test('an admin password reset signs a lost phone out at once', async () => {
  const admin = await makeUser('admin', 'Head');
  const password = await bcrypt.hash('secret123', 4);
  const { user } = await makeUser('teacher', 'Sir', { password });
  const old = jwt.sign({ id: user._id, role: 'teacher', iat: Math.floor(Date.now() / 1000) - 60 }, process.env.JWT_SECRET, { expiresIn: '30d' });
  const open = () => request(app).get('/api/auth/me').set('Authorization', `Bearer ${old}`);
  await open().expect(200);
  await admin.as.put(`/api/admin/accounts/${user._id}/reset-password`).expect(200);
  await open().expect(401);
});
