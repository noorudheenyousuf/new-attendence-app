// Every test runs against a throwaway in-memory MongoDB; the configured MONGODB_URI is never used.
process.env.JWT_SECRET = 'test-only-secret-test-only-secret-test-only';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/never-used';
process.env.NODE_ENV = 'test';
process.env.FAST2SMS_API_KEY = '';
process.env.TWILIO_ACCOUNT_SID = '';
process.env.CLOUDINARY_CLOUD_NAME = '';

const { before, after, beforeEach } = require('node:test');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const app = require('../server/server');
const User = require('../server/models/User');
const AppSettings = require('../server/models/AppSettings');

function useDatabase() {
  let mongo;
  before(async () => {
    mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    await mongoose.connect(mongo.getUri('registerly_test'));
    await Promise.all(Object.values(mongoose.models).map(m => m.init()));
  });
  after(async () => {
    await mongoose.disconnect();
    if (mongo) await mongo.stop();
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.connection.collections).map(c => c.deleteMany({})));
  });
}

async function makeUser(role, name, extra = {}) {
  const user = await User.create({ name, email: `${name.toLowerCase().replace(/\s/g, '')}@example.test`, role, ...extra });
  const token = jwt.sign({ id: user._id, role }, process.env.JWT_SECRET, { algorithm: 'HS256' });
  const as = {};
  for (const method of ['get', 'post', 'put', 'delete']) {
    as[method] = url => request(app)[method](url).set('Authorization', `Bearer ${token}`);
  }
  return { user, token, as };
}

const allowTeacherEdits = () => AppSettings.create({ allowNonAdminEditDelete: true });

module.exports = { app, request, useDatabase, makeUser, allowTeacherEdits };
