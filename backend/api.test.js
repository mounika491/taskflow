import { before, after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from './src/app.js';

process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
let mongo;
let app;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = createApp();
});
beforeEach(async () => {
  for (const collection of Object.values(mongoose.connection.collections)) await collection.deleteMany({});
});
after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

async function register(email = 'user@example.com') {
  const response = await request(app).post('/api/auth/register').send({ name: 'Test User', email, password: 'safe-password-123' });
  assert.equal(response.status, 201);
  return response.body;
}

test('registers and logs in without exposing a password hash', async () => {
  const created = await register();
  assert.equal(created.user.email, 'user@example.com');
  assert.ok(created.token);
  assert.equal('passwordHash' in created.user, false);
  const login = await request(app).post('/api/auth/login').send({ email: 'USER@example.com', password: 'safe-password-123' });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.id, created.user.id);
});

test('rejects invalid registration, duplicate accounts, and bad credentials', async () => {
  assert.equal((await request(app).post('/api/auth/register').send({ name: 'U', email: 'u@example.com', password: 'short' })).status, 400);
  await register();
  assert.equal((await request(app).post('/api/auth/register').send({ name: 'Other', email: 'USER@example.com', password: 'safe-password-123' })).status, 409);
  assert.equal((await request(app).post('/api/auth/login').send({ email: 'user@example.com', password: 'wrong-password' })).status, 401);
});

test('protects task endpoints with a valid bearer token', async () => {
  assert.equal((await request(app).get('/api/tasks')).status, 401);
  assert.equal((await request(app).get('/api/tasks').set('Authorization', 'Bearer invalid')).status, 401);
});

test('creates, filters, updates, deletes and summarizes only the owner tasks', async () => {
  const owner = await register();
  const other = await register('other@example.com');
  const auth = token => ({ Authorization: `Bearer ${token}` });
  const created = await request(app).post('/api/tasks').set(auth(owner.token)).send({ title: 'Ship release', status: 'in-progress', priority: 'high' });
  assert.equal(created.status, 201);
  const id = created.body.task._id;
  await request(app).post('/api/tasks').set(auth(other.token)).send({ title: 'Private task' });
  assert.equal((await request(app).get('/api/tasks').set(auth(owner.token)).query({ status: 'in-progress' })).body.tasks.length, 1);
  assert.equal((await request(app).get('/api/tasks').set(auth(owner.token)).query({ status: 'invalid' })).status, 400);
  const updated = await request(app).patch(`/api/tasks/${id}`).set(auth(owner.token)).send({ status: 'done' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.task.status, 'done');
  const summary = await request(app).get('/api/tasks/summary').set(auth(owner.token));
  assert.deepEqual(summary.body.counts, { todo: 0, 'in-progress': 0, done: 1 });
  assert.equal((await request(app).patch(`/api/tasks/${id}`).set(auth(other.token)).send({ title: 'Private' })).status, 404);
  assert.equal((await request(app).delete(`/api/tasks/${id}`).set(auth(owner.token))).status, 204);
});

test('validates task input and malformed task ids', async () => {
  const { token } = await register();
  const auth = { Authorization: `Bearer ${token}` };
  assert.equal((await request(app).post('/api/tasks').set(auth).send({ title: ' ' })).status, 400);
  assert.equal((await request(app).post('/api/tasks').set(auth).send({ title: 'Task', status: 'blocked' })).status, 400);
  assert.equal((await request(app).patch('/api/tasks/not-an-id').set(auth).send({ title: 'Task' })).status, 400);
});
