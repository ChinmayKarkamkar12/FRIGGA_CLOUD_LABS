import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { hashPassword } from '../src/services/authService.js';

export const JWT_SECRET = 'a-test-secret-that-is-long-enough-123';
export const PASSWORD = 'correct-horse';

export const buildApp = (overrides = {}) =>
  createApp({ jwtSecret: JWT_SECRET, authAttemptLimit: 1000, ...overrides });

/** Gives the calling test file its own empty in-memory database. */
export function useTestDatabase() {
  let mongo;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  });

  afterEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
  });
}

/** Creates a user and returns them with an agent that is logged in as them. */
export async function loginAs(app, role, name = role) {
  const email = `${name}@example.com`;
  const user = await User.create({
    name,
    email,
    role,
    passwordHash: await hashPassword(PASSWORD),
  });
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
  return { user, agent };
}
