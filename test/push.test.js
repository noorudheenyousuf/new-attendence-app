const test = require('node:test');
const assert = require('node:assert/strict');
const { app, request, useDatabase, makeUser } = require('./helpers');
const Timetable = require('../server/models/Timetable');
const PushSubscription = require('../server/models/PushSubscription');
const { tick } = require('../server/services/pushService');

useDatabase();

const keys = { p256dh: 'p'.repeat(87), auth: 'a'.repeat(22) };
const endpoint = 'https://fcm.googleapis.com/fcm/send/device-1';
// 2027-01-02 is a Saturday; the school's clock is India's, 5½ hours ahead of UTC
const at = time => new Date(`2027-01-02T${time}:00+05:30`);

async function setUp() {
  const teacher = await makeUser('teacher', 'Asha');
  const email = teacher.user.email;
  const slot = (timeSlot, subject, extra = {}) => ({ day: 'Saturday', days: ['Saturday'], timeSlot, class: 'BS 4', subject, teacherEmail: email, ...extra });
  await Timetable.create([
    slot('8:00 AM - 8:45 AM', 'Fiqh'),
    slot('9.45 AM - 10.30 AM', 'Arabic'),
    slot('7:00 AM - 7:30 AM', 'Own tuition', { isPrivate: true, ownerEmail: email }),
    slot('11:00 AM - 11:45 AM', 'Someone else', { teacherEmail: 'other@example.test' })
  ]);
  const sent = [];
  const send = async (subscription, body) => sent.push(JSON.parse(body));
  const run = async time => {
    sent.length = 0;
    await tick(at(time), send);
    return sent.map(p => p.type);
  };
  return { teacher, sent, run };
}

test('a device gets the day\'s card once, a reminder before each class, and quiet updates', async () => {
  const { teacher, sent, run } = await setUp();
  await teacher.as.post('/api/push/subscribe').send({ subscription: { endpoint, keys } }).expect(200);
  assert.deepEqual(await run('05:59'), []);
  assert.deepEqual(await run('06:00'), ['summary']);
  assert.deepEqual(sent[0].data.classes.map(c => c.subject), ['Fiqh', 'Arabic']);
  assert.deepEqual(await run('06:01'), []);
  assert.deepEqual(await run('07:56'), ['next']);
  assert.deepEqual(await run('07:58'), []);
  assert.deepEqual(await run('08:01'), ['refresh']);
  assert.deepEqual(await run('09:41'), ['refresh', 'next']);
  assert.deepEqual(await run('10:31'), ['over']);
  assert.deepEqual(await run('11:00'), []);
});

test('a card that was swiped away is not brought back, and snooze reminds again', async () => {
  const { teacher, run } = await setUp();
  await teacher.as.post('/api/push/subscribe').send({ subscription: { endpoint, keys }, morningDone: '2027-1-2' }).expect(200);
  assert.deepEqual(await run('07:00'), []);
  await request(app).post('/api/push/dismiss').send({ endpoint }).expect(200);
  assert.deepEqual(await run('08:01'), []);

  await request(app).post('/api/push/snooze').send({ endpoint, slot: 1 }).expect(200);
  await PushSubscription.updateOne({ endpoint }, { $set: { 'snooze.at': new Date(0) } });
  assert.deepEqual(await run('09:00'), ['next']);
  assert.deepEqual(await run('09:01'), []);
});

test('only real push services are accepted, signing out stops reminders, and dead devices are dropped', async () => {
  const { teacher, run } = await setUp();
  for (const bad of ['https://example.com/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.test/x']) {
    await teacher.as.post('/api/push/subscribe').send({ subscription: { endpoint: bad, keys } }).expect(400);
  }
  await request(app).post('/api/push/subscribe').send({ subscription: { endpoint, keys } }).expect(401);

  await teacher.as.post('/api/push/subscribe').send({ subscription: { endpoint, keys } }).expect(200);
  await request(app).post('/api/push/unsubscribe').send({ endpoint }).expect(200);
  assert.equal(await PushSubscription.countDocuments(), 0);

  await PushSubscription.create({ endpoint, keys, user: teacher.user._id });
  await tick(at('06:00'), async () => { throw Object.assign(new Error('gone'), { statusCode: 410 }); });
  assert.equal(await PushSubscription.countDocuments(), 0);
  assert.deepEqual(await run('06:05'), []);
  await request(app).get('/api/push/tick').expect(200);
});
