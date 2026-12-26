const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config/jwtConfig');
const User = require('../models/User');
const adminRouter = require('../routes/adminRoutes');

function mockReqRes(method, url, headers = {}, params = {}, query = {}) {
  const req = {
    method,
    url,
    originalUrl: '/api/admin' + url,
    headers,
    params,
    query,
    ip: '127.0.0.1',
    get: (h) => headers[h.toLowerCase()]
  };
  let statusCode = 200;
  let jsonBody = null;
  let resolvePromise;
  const donePromise = new Promise(resolve => { resolvePromise = resolve; });
  const res = {
    status: (code) => { statusCode = code; return res; },
    json: (data) => { jsonBody = data; resolvePromise(); return res; }
  };
  return { req, res, donePromise, getResult: () => ({ statusCode, jsonBody }) };
}

async function testEndpoints() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db');
  console.log('Connected to MongoDB');

  // Find an admin user for authentication
  const admin = await User.findOne({ role: 'Admin' });
  if (!admin) throw new Error('No Admin found');

  const { createSession } = require('../services/sessionService');
  const session = await createSession({
    userId: admin._id,
    tokenVersion: admin.tokenVersion || 0,
    req: { ip: '127.0.0.1', headers: {} }
  });

  const token = jwt.sign(
    { user: { id: admin._id, role: admin.role, tokenVersion: admin.tokenVersion || 0, sessionId: session.sessionId } },
    getJwtSecret(),
    { expiresIn: '1h' }
  );

  const authHeaders = {
    authorization: `Bearer ${token}`,
    'x-auth-token': token
  };

  console.log('\n--- 1. Testing GET /api/admin/farmers/monitoring ---');
  const t1 = mockReqRes('GET', '/farmers/monitoring', authHeaders);
  adminRouter(t1.req, t1.res, () => {});
  await t1.donePromise;
  const res1 = t1.getResult();
  console.log('Status:', res1.statusCode, 'Success:', res1.jsonBody?.success);
  console.log('Target Farmers Count:', res1.jsonBody?.targetFarmers?.length);
  res1.jsonBody?.targetFarmers?.forEach(f => {
    console.log(` - ${f.name} | ${f.email} | Role: ${f.role} | Status: ${f.accountStatus} | Total Activities: ${f.totalActivities}`);
  });
  console.log('Module Analytics Count:', res1.jsonBody?.moduleAnalytics?.length);
  res1.jsonBody?.moduleAnalytics?.forEach(m => {
    console.log(` - ${m.icon} ${m.name}: Total=${m.total}, Success=${m.success}, Failed=${m.failed}`);
  });

  console.log('\n--- 2. Testing GET /api/admin/farmers/:farmerId/analysis ---');
  const targetFarmer = res1.jsonBody?.targetFarmers?.[0];
  if (targetFarmer) {
    const t2 = mockReqRes('GET', `/farmers/${targetFarmer._id}/analysis`, authHeaders, { farmerId: String(targetFarmer._id) });
    adminRouter(t2.req, t2.res, () => {});
    await t2.donePromise;
    const res2 = t2.getResult();
    console.log('Status:', res2.statusCode, 'Success:', res2.jsonBody?.success);
    console.log('Farmer Name:', res2.jsonBody?.farmer?.name, 'Email:', res2.jsonBody?.farmer?.email);
    console.log('Summary:', res2.jsonBody?.summary);
  }

  console.log('\n--- 3. Testing Non-Admin Authorization Guard ---');
  const t3 = mockReqRes('GET', '/farmers/monitoring', {}); // No token
  adminRouter(t3.req, t3.res, () => {});
  await t3.donePromise;
  console.log('Status (Unauthenticated):', t3.getResult().statusCode, t3.getResult().jsonBody?.message);

  await mongoose.disconnect();
}

testEndpoints().catch(console.error);

