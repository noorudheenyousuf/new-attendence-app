const express = require('express');
const router = express.Router();
const PushSubscription = require('../models/PushSubscription');
const authMiddleware = require('../middleware/auth');
const staffMiddleware = require('../middleware/staff');
const { createRateLimiter } = require('../middleware/rateLimit');
const { tick, getKeys, SNOOZE_MS } = require('../services/pushService');

const limit = createRateLimiter({ windowMs: 60 * 1000, max: 60 });
// (tests call tick themselves, with their own clock)
const run = () => process.env.NODE_ENV === 'test' || tick().catch(error => console.error('[Push]', error.message));

// The server posts to this address, so only the browsers' own push services are accepted
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
function isPushEndpoint(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.port && PUSH_HOSTS.test(url.hostname) && value.length < 1000;
  } catch (error) {
    return false;
  }
}

// The outside timer calls this to keep the free server awake and send what is due
router.get('/tick', limit, (req, res) => {
  run();
  res.json({ success: true });
});

// A notification's own buttons, used while the app is closed. Only the device knows its endpoint.
router.post('/dismiss', limit, async (req, res, next) => {
  try {
    await PushSubscription.updateOne({ endpoint: String(req.body.endpoint || '') }, { $set: { dismissed: true } });
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.post('/snooze', limit, async (req, res, next) => {
  try {
    const slot = Number(req.body.slot);
    if (Number.isInteger(slot) && slot >= 0 && slot < 20) {
      await PushSubscription.updateOne({ endpoint: String(req.body.endpoint || '') }, { $set: { snooze: { at: new Date(Date.now() + SNOOZE_MS), slot } } });
    }
    res.json({ success: true });
  } catch (error) { next(error); }
});

// Signing out stops the reminders on that device
router.post('/unsubscribe', limit, async (req, res, next) => {
  try {
    await PushSubscription.deleteOne({ endpoint: String(req.body.endpoint || '') });
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.use(authMiddleware, staffMiddleware);

router.get('/key', async (req, res, next) => {
  try {
    res.json({ success: true, data: { publicKey: (await getKeys()).publicKey } });
  } catch (error) { next(error); }
});

router.post('/subscribe', async (req, res, next) => {
  try {
    const { subscription, morning, preclass, morningDone } = req.body;
    const { endpoint, keys } = subscription || {};
    if (!isPushEndpoint(endpoint) || !keys || typeof keys.p256dh !== 'string' || typeof keys.auth !== 'string') {
      return res.status(400).json({ success: false, message: 'This is not a push subscription' });
    }
    const existing = await PushSubscription.findOne({ endpoint });
    const sub = existing || new PushSubscription({ endpoint });
    // Another person signing in on this phone starts the day afresh
    if (existing && String(existing.user) !== String(req.user._id)) sub.date = '';
    sub.set({ keys: { p256dh: keys.p256dh.slice(0, 200), auth: keys.auth.slice(0, 100) }, user: req.user._id, morning: morning !== false, preclass: preclass !== false });
    // The app already showed this morning's card itself. It may since have been swiped away, so it is left alone today.
    if (!existing && typeof morningDone === 'string') sub.set({ date: morningDone.slice(0, 10), summarySent: true, dismissed: true });
    await sub.save();
    run();
    res.json({ success: true });
  } catch (error) { next(error); }
});

module.exports = router;
