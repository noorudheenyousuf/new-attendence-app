const mongoose = require('mongoose');

// Runs work(session) as one all-or-nothing change. A standalone MongoDB (some local setups) has no transactions,
// so there the work runs without one.
async function withTransaction(work) {
  try {
    let result;
    await mongoose.connection.transaction(async (session) => { result = await work(session); });
    return result;
  } catch (error) {
    if (error && error.code === 20 && /replica set|mongos/i.test(error.message)) return work(null);
    throw error;
  }
}

module.exports = { withTransaction };
