import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { requireRole } from '../src/middleware/auth.js';
import { User } from '../src/models/User.js';
import { JWT_SECRET, PASSWORD, buildApp, loginAs, useTestDatabase } from './helpers.js';

useTestDatabase();
const app = buildApp();

const newUser = { name: 'Asha', email: 'asha@example.com', password: PASSWORD };
const register = (body) => request(app).post('/api/auth/register').send(body);
const login = (body) => request(app).post('/api/auth/login').send(body);

describe('registration', () => {
  it('creates a member and logs them in', async () => {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/register').send(newUser);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'member' });
    expect((await agent.get('/api/auth/me')).status).toBe(200);
  });

  it('ignores a role sent by the client', async () => {
    const res = await register({ ...newUser, role: 'admin' });
    expect(res.body.user.role).toBe('member');
    expect((await User.findOne({ email: newUser.email })).role).toBe('member');
  });

  it('stores a hash and never returns it', async () => {
    const res = await register(newUser);
    const stored = await User.findOne({ email: newUser.email }).select('+passwordHash');

    expect(stored.passwordHash).not.toContain(PASSWORD);
    expect(JSON.stringify(res.body)).not.toContain(stored.passwordHash);
  });

  it('refuses an email already in use, whatever its case', async () => {
    await register(newUser);
    const res = await register({ ...newUser, email: 'ASHA@example.com' });
    expect(res.status).toBe(409);
  });

  it('explains every invalid field', async () => {
    const res = await register({ name: ' ', email: 'nope', password: 'short' });
    expect(res.status).toBe(422);
    expect(Object.keys(res.body.error.details).sort()).toEqual(['email', 'name', 'password']);
  });

  it('handles a missing body', async () => {
    const res = await request(app).post('/api/auth/register');
    expect(res.status).toBe(422);
  });
});

describe('login', () => {
  it('sets a cookie that page scripts cannot read', async () => {
    await register(newUser);
    const res = await login(newUser);
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly; SameSite=Lax/);
  });

  it('marks the cookie secure in production', async () => {
    await register(newUser);
    const res = await request(buildApp({ isProduction: true })).post('/api/auth/login').send(newUser);
    expect(res.headers['set-cookie'][0]).toMatch(/Secure/);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await register(newUser);
    const wrongPassword = await login({ ...newUser, password: 'wrong-password' });
    const unknownEmail = await login({ email: 'nobody@example.com', password: PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it('refuses a query object in place of an email', async () => {
    await register(newUser);
    const res = await login({ email: { $ne: null }, password: PASSWORD });
    expect(res.status).toBe(422);
  });

  it('limits repeated attempts', async () => {
    const limited = buildApp({ authAttemptLimit: 2 });
    const attempt = () => request(limited).post('/api/auth/login').send(newUser);
    await attempt();
    await attempt();
    const res = await attempt();
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('TOO_MANY_ATTEMPTS');
  });
});

describe('sessions', () => {
  it('requires a login', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/users')).status).toBe(401);
  });

  it('rejects a token signed with another secret', async () => {
    const { user } = await loginAs(app, 'member');
    const forged = jwt.sign({}, 'some-other-secret', { subject: user.id });
    const res = await request(app).get('/api/auth/me').set('Cookie', `session=${forged}`);
    expect(res.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const { user } = await loginAs(app, 'member');
    const expired = jwt.sign({}, JWT_SECRET, { subject: user.id, expiresIn: -1 });
    const res = await request(app).get('/api/auth/me').set('Cookie', `session=${expired}`);
    expect(res.status).toBe(401);
  });

  it('ends at logout', async () => {
    const { agent } = await loginAs(app, 'member');
    expect((await agent.post('/api/auth/logout')).status).toBe(204);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it('stops working when the account is removed', async () => {
    const { agent, user } = await loginAs(app, 'member');
    await User.deleteOne({ _id: user._id });
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});

it('lists users by name without private fields', async () => {
  const { agent, user } = await loginAs(app, 'member', 'Zara');
  await loginAs(app, 'admin', 'Bela');
  const res = await agent.get('/api/users');
  expect(res.body.users.map((u) => u.name)).toEqual(['Bela', 'Zara']);
  expect(res.body.users[1]).toEqual({ id: user.id, name: 'Zara' });
});

describe('requireRole', () => {
  it('lets the role through and refuses others', () => {
    const next = vi.fn();
    requireRole('admin')({ user: { role: 'admin' } }, {}, next);
    expect(next).toHaveBeenLastCalledWith(undefined);
    requireRole('admin')({ user: { role: 'member' } }, {}, next);
    expect(next.mock.lastCall[0].status).toBe(403);
  });
});
