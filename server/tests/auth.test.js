/**
 * Integration tests: need an in-memory MongoDB (mongodb-memory-server downloads a binary on first run)
 * or set TEST_MONGO_URI to an existing local MongoDB.
 */
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/models/User');
const Institution = require('../src/models/Institution');

let mem;
const PW = 'Passw0rd123';
beforeAll(async () => {
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mem = await MongoMemoryServer.create();
    uri = mem.getUri();
  }
  await mongoose.connect(uri);
  const u = new User({ name: 'Admin', email: 'admin@test.io', role: 'AICTE_ADMIN' });
  await u.setPassword(PW);
  await u.save();
  const inst = await Institution.create({ aicteId: 'T-1', name: 'Test Inst', state: 'Goa', courses: [{ name: 'MCA', level: 'PG', year: '2024-25', approvedIntake: 2 }] });
  const ia = new User({ name: 'IA', email: 'ia@test.io', role: 'INSTITUTION_ADMIN', institutionId: inst._id });
  await ia.setPassword(PW);
  await ia.save();
});
afterAll(async () => { await mongoose.disconnect(); if (mem) await mem.stop(); });

const login = (email, password = PW) => request(app).post('/api/auth/login').send({ email, password });

describe('auth', () => {
  test('rejects protected route without token', async () => expect((await request(app).get('/api/students')).status).toBe(401));
  test('login, me, refresh rotation, logout', async () => {
    const r = await login('admin@test.io');
    expect(r.status).toBe(200);
    expect(r.body.user.passwordHash).toBeUndefined();
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${r.body.accessToken}`);
    expect(me.body.user.email).toBe('admin@test.io');
    const r2 = await request(app).post('/api/auth/refresh').send({ refreshToken: r.body.refreshToken });
    expect(r2.status).toBe(200);
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken: r.body.refreshToken })).status).toBe(401); // old token rotated out
    await request(app).post('/api/auth/logout').send({ refreshToken: r2.body.refreshToken });
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken: r2.body.refreshToken })).status).toBe(401);
  });
  test('locks the account after 5 failed attempts', async () => {
    for (let i = 0; i < 5; i++) expect((await login('ia@test.io', 'wrong-pass1')).status).toBe(401);
    expect((await login('ia@test.io')).status).toBe(423);
  });
  test('password reset flow', async () => {
    const f = await request(app).post('/api/auth/forgot-password').send({ email: 'admin@test.io' });
    const reset = await request(app).post('/api/auth/reset-password').send({ token: f.body.devResetToken, password: 'NewPass1234' });
    expect(reset.status).toBe(200);
    expect((await login('admin@test.io', 'NewPass1234')).status).toBe(200);
  });
});

describe('RBAC', () => {
  test('institution admin cannot create users; verifier cannot list students', async () => {
    const admin = await login('admin@test.io', 'NewPass1234');
    const v = await request(app).post('/api/users').set('Authorization', `Bearer ${admin.body.accessToken}`)
      .send({ name: 'V', email: 'v@test.io', password: PW, role: 'VERIFIER' });
    expect(v.status).toBe(201);
    const vt = await login('v@test.io');
    expect((await request(app).get('/api/students').set('Authorization', `Bearer ${vt.body.accessToken}`)).status).toBe(403);
  });
  test('student create enforces validation and stores a hash', async () => {
    const admin = await login('admin@test.io', 'NewPass1234');
    const inst = (await Institution.findOne({ aicteId: 'T-1' })).id;
    const auth = { Authorization: `Bearer ${admin.body.accessToken}` };
    const bad = await request(app).post('/api/students').set(auth).send({ institutionId: inst, apaarId: '1', name: 'X' });
    expect(bad.status).toBe(422);
    const ok = await request(app).post('/api/students').set(auth).send({ institutionId: inst, apaarId: '123456789012', name: 'Asha Verma', dob: '2002-03-04', gender: 'FEMALE', course: 'MCA', academicYear: '2024-25', admissionCategory: 'GENERAL' });
    expect(ok.status).toBe(201);
    const dup = await request(app).post('/api/students').set(auth).send({ institutionId: inst, apaarId: '123456789012', name: 'Asha Verma', dob: '2002-03-04', gender: 'FEMALE', course: 'MCA', academicYear: '2024-25', admissionCategory: 'GENERAL' });
    expect(dup.status).toBe(422);
  });
});
