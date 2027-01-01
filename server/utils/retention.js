// What the app keeps for one year only. MongoDB removes messages, notices and leave requests itself
// (see the index of each model); events carry their date as text, so they are removed here.
const Event = require('../models/Event');
const { todayIso } = require('./dateHelper');

function removeOldEvents() {
  const limit = `${Number(todayIso().slice(0, 4)) - 1}${todayIso().slice(4)}`;
  return Event.deleteMany({ date: { $regex: /^\d{4}-\d{2}-\d{2}$/, $lt: limit } });
}

module.exports = { removeOldEvents };
