// Sends the class reminders from the server, so that they arrive while the app is closed
const webpush = require('web-push');
const PushKey = require('../models/PushKey');
const PushSubscription = require('../models/PushSubscription');
const Timetable = require('../models/Timetable');
const User = require('../models/User');
const AppSettings = require('../models/AppSettings');
// The same day rules the phone uses to draw the card
const { _parseSlotTimeRange, notifState, notifToday } = require('../../public/js/notif-card.js');

const TIME_ZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';
const SUBJECT = process.env.RENDER_EXTERNAL_URL || 'https://new-attendence-app.onrender.com';
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MORNING_HOUR = 6;
const SNOOZE_MS = 2 * 60 * 1000;

// The school's clock, as a Date whose local parts read that time
function schoolNow(at = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(at).map(p => [p.type, p.value]));
  return new Date(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
}

let keys = null;
async function getKeys() {
  if (keys) return keys;
  const made = webpush.generateVAPIDKeys();
  // Only the first pair ever stored is used, even if two requests arrive together
  await PushKey.updateOne({ _id: 'vapid' }, { $setOnInsert: made }, { upsert: true }).catch(error => {
    if (error.code !== 11000) throw error;
  });
  const saved = await PushKey.findById('vapid').lean();
  keys = { publicKey: saved.publicKey, privateKey: saved.privateKey };
  return keys;
}

const runsOn = (slot, day) => {
  const names = (slot.days && slot.days.length ? slot.days : String(slot.day || '').split(',')).map(d => String(d).trim().toLowerCase());
  return names.includes(day.toLowerCase()) || names.includes('all days') || names.includes('all');
};

// Today's classes of the school timetable for one teacher, as the card needs them.
// Workspace timetables are left out: they never send reminders.
async function dayOf(user, now, appName) {
  const day = WEEK[now.getDay()];
  const slots = await Timetable.find({ teacherEmail: String(user.email || '').trim().toLowerCase(), isPrivate: { $ne: true } }).lean();
  const classes = slots.filter(s => runsOn(s, day)).map(s => {
    const range = _parseSlotTimeRange(s.timeSlot);
    return {
      start: range ? range.startMin : null, end: range ? range.endMin : null,
      subject: String(s.subject || '').slice(0, 60), class: String(s.class || '').slice(0, 40), label: String(s.timeSlot || 'Period').slice(0, 40)
    };
  }).sort((a, b) => (a.start ?? 9999) - (b.start ?? 9999)).slice(0, 20);
  return { hasTimetable: slots.length > 0, data: { kind: 'schedule', appName, day, date: notifToday(now), classes } };
}

// What this device should be sent now, with the note of it to keep
function duePushes(sub, { data, hasTimetable }, now) {
  const minute = now.getHours() * 60 + now.getMinutes();
  const accountTag = `${sub.user}-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const summaryTag = `tt-summary-${accountTag}`;
  const note = sub.date === data.date
    ? { date: data.date, summarySent: sub.summarySent, shown: sub.shown, dismissed: sub.dismissed, reminded: [...sub.reminded] }
    : { date: data.date, summarySent: false, shown: '', dismissed: false, reminded: [] };
  const pushes = [];
  const state = notifState(data, now);
  const shown = state ? `${state.index}-${state.live}-${state.left.length}` : 'over';

  if (sub.morning && hasTimetable && now.getHours() >= MORNING_HOUR) {
    if (!note.summarySent) {
      note.summarySent = true;
      note.shown = shown;
      if (state) pushes.push({ type: 'summary', tag: summaryTag, data });
      else if (!data.classes.length) {
        pushes.push({ type: 'text', tag: summaryTag, title: data.appName, body: `No classes scheduled for you today (${data.day}). Have a wonderful day!` });
      }
    } else if (data.classes.length && note.shown !== shown && !note.dismissed) {
      note.shown = shown;
      pushes.push(state ? { type: 'refresh', tag: summaryTag, data } : { type: 'over', tag: summaryTag, data: { appName: data.appName } });
    }
  }

  const remind = index => pushes.push({ type: 'next', tag: `tt-class-${accountTag}-${index}`, data, index });
  if (sub.preclass) {
    data.classes.forEach((c, index) => {
      const key = `${c.start}-${c.subject}-${c.class}`;
      if (c.start === null || c.start < minute || c.start - minute > 5 || note.reminded.includes(key)) return;
      note.reminded.push(key);
      remind(index);
    });
  }
  let snooze = sub.snooze;
  if (snooze && snooze.at && snooze.at <= new Date()) {
    if (data.classes[snooze.slot]) remind(snooze.slot);
    snooze = undefined;
  }
  return { pushes, note: { ...note, snooze } };
}

let running = false;
// Looks at every subscribed device and sends what is due. `send` is replaced in tests.
async function tick(at = new Date(), send = webpush.sendNotification) {
  if (running) return 0;
  running = true;
  try {
    const subs = await PushSubscription.find();
    if (!subs.length) return 0;
    const now = schoolNow(at);
    const settings = await AppSettings.findOne().lean();
    const appName = (settings && settings.appName) || 'REGISTERLY';
    const { publicKey, privateKey } = await getKeys();
    const days = new Map();
    let sent = 0;
    for (const sub of subs) {
      const user = await User.findById(sub.user).select('email role').lean();
      if (!user || user.role === 'student') {
        await sub.deleteOne();
        continue;
      }
      if (!days.has(String(user._id))) days.set(String(user._id), await dayOf(user, now, appName));
      const { pushes, note } = duePushes(sub, days.get(String(user._id)), now);
      // Noted first, so a slow or failing send is never repeated every half minute
      const { snooze, ...sentToday } = note;
      await PushSubscription.updateOne({ _id: sub._id }, snooze && snooze.at ? { $set: note } : { $set: sentToday, $unset: { snooze: 1 } });
      for (const push of pushes) {
        try {
          await send({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, JSON.stringify(push), {
            vapidDetails: { subject: SUBJECT, publicKey, privateKey },
            TTL: push.type === 'next' ? 10 * 60 : 60 * 60,
            urgency: 'high'
          });
          sent++;
        } catch (error) {
          // The browser has thrown the subscription away
          if (error.statusCode === 404 || error.statusCode === 410) {
            await sub.deleteOne();
            break;
          }
          console.error('[Push]', error.statusCode || '', error.message);
        }
      }
    }
    return sent;
  } finally {
    running = false;
  }
}

module.exports = { tick, getKeys, schoolNow, SNOOZE_MS };
