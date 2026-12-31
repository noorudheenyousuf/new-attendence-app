const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const bcrypt = require('bcryptjs');
const User = require('../server/models/User');
const Student = require('../server/models/Student');
const { app, request, useDatabase, makeUser } = require('./helpers');

useDatabase();

// Stands in for the Google Apps Script that sends the emails
const sent = [];
const mailScript = http.createServer((req, res) => {
  let body = '';
  req.on('data', part => { body += part; });
  req.on('end', () => {
    sent.push(JSON.parse(body));
    res.end('{"ok":true}');
  });
});
before(async () => {
  await new Promise(done => mailScript.listen(0, '127.0.0.1', done));
});
after(() => {
  process.env.MAIL_SCRIPT_URL = '';
  mailScript.close();
});
beforeEach(() => {
  sent.length = 0;
  process.env.MAIL_SCRIPT_URL = `http://127.0.0.1:${mailScript.address().port}/`;
});

const ask = identifier => request(app).post('/api/auth/forgot-password/request-code').send({ identifier });
const reset = (identifier, code, newPassword = 'newpass1') =>
  request(app).post('/api/auth/forgot-password/reset-password').send({ identifier, code, newPassword });
const login = (email, password) => request(app).post('/api/auth/login').send({ email, password, portal: 'student' });
const wrongCode = code => (code === '111111' ? '222222' : '111111');

// A student who signs in with a username and gave an email only in the profile
async function usernameStudent(username, studentEmail, roll = 1) {
  const user = await User.create({ name: username, username, role: 'student', password: await bcrypt.hash('oldpass1', 4) });
  const student = await Student.create({
    name: username, class: 'Class A', roll, studentId: 4000 + roll, userId: user._id, personalDetails: { studentEmail }
  });
  await user.updateOne({ linkedStudentId: student._id });
  return user;
}

test('a student with a username gets the code at the email in the profile', async () => {
  await usernameStudent('kid1', 'Kid.Home@example.test');
  const res = await ask('KID1').expect(200);
  assert.equal(res.body.sentTo, 'ki***@example.test');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'kid.home@example.test');
  assert.ok(!JSON.stringify(res.body).includes(sent[0].code));

  await reset('kid1', wrongCode(sent[0].code)).expect(400);
  await reset('kid1', sent[0].code, '123').expect(400);
  await reset('kid1', sent[0].code).expect(200);
  await login('kid1', 'oldpass1').expect(401);
  await login('kid1', 'newpass1').expect(200);
  await reset('kid1', sent[0].code, 'another1').expect(400);
});

test('the email itself can be typed, unless two students share it', async () => {
  await usernameStudent('kid1', 'home@example.test');
  await ask('home@example.test').expect(200);
  await reset('home@example.test', sent[0].code).expect(200);
  await usernameStudent('kid2', 'home@example.test', 2);
  await ask('home@example.test').expect(409);
  await ask('kid2').expect(200);
});

test('without an email there is no code, and without the mail script it says so', async () => {
  await usernameStudent('kid1', '');
  await ask('kid1').expect(404);
  await ask('nobody').expect(404);
  await ask('').expect(400);
  await makeUser('teacher', 'Sir');
  process.env.MAIL_SCRIPT_URL = '';
  await ask('sir@example.test').expect(503);
  assert.equal(sent.length, 0);
});

test('codes stop after five wrong tries or ten minutes', async () => {
  const { user } = await makeUser('teacher', 'Sir');
  await ask('sir@example.test').expect(200);
  const tries = await Promise.all(Array.from({ length: 8 }, () => reset('sir@example.test', wrongCode(sent[0].code))));
  assert.equal(tries.filter(r => /Wrong code/.test(r.body.message)).length, 5);
  await reset('sir@example.test', sent[0].code).expect(400);

  await ask('sir@example.test').expect(200);
  await user.updateOne({ resetOtpExpires: new Date(Date.now() - 1000) });
  await reset('sir@example.test', sent[1].code).expect(400);
});

test('one account can ask for five codes an hour', async () => {
  await makeUser('teacher', 'Busy');
  for (let i = 0; i < 5; i++) await ask('busy@example.test').expect(200);
  await ask('busy@example.test').expect(429);
  await makeUser('teacher', 'Other');
  await ask('other@example.test').expect(200);
});

test('a student can give an email for a forgotten password when making the account', async () => {
  const register = recoveryEmail => request(app).post('/api/auth/register')
    .send({ name: 'Kid', email: 'kid9', password: 'oldpass1', role: 'student', recoveryEmail });
  await makeUser('admin', 'Head');
  await register('not an email').expect(400);
  const res = await register('Parent@example.test');
  assert.ok(res.body.success, res.body.message);
  await ask('kid9').expect(200);
  assert.equal(sent[0].to, 'parent@example.test');
});
