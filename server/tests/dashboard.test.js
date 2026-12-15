import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { Incident } from '../src/models/Incident.js';
import { User } from '../src/models/User.js';
import { DEMO_ADMIN_EMAIL, DEMO_MEMBER_EMAIL, seed } from '../src/seed.js';
import { PASSWORD, buildApp, loginAs, useTestDatabase } from './helpers.js';

useTestDatabase();
const app = buildApp();
const HOUR = 60 * 60 * 1000;
const passwords = { adminPassword: PASSWORD, memberPassword: PASSWORD };

describe('dashboard', () => {
  it('requires a login', async () => {
    expect((await request(app).get('/api/dashboard')).status).toBe(401);
  });

  it('shows zeros and no average when there are no incidents', async () => {
    const { agent } = await loginAs(app, 'member');
    expect((await agent.get('/api/dashboard')).body).toEqual({
      byStatus: { open: 0, investigating: 0, resolved: 0, closed: 0 },
      activeBySeverity: { critical: 0, high: 0, medium: 0, low: 0 },
      meanTimeToResolveMs: null,
    });
  });

  it('counts incidents and averages the time to resolve', async () => {
    const { agent, user } = await loginAs(app, 'member');
    const start = new Date('2026-01-01T00:00:00Z');
    const add = (status, severity, hoursToResolve) =>
      Incident.create({
        title: 'x',
        service: 'x',
        severity,
        status,
        createdBy: user._id,
        createdAt: start,
        resolvedAt: hoursToResolve ? new Date(start.getTime() + hoursToResolve * HOUR) : null,
      });
    await add('open', 'high');
    await add('investigating', 'high');
    await add('resolved', 'critical', 2);
    await add('closed', 'low', 4);

    expect((await agent.get('/api/dashboard')).body).toEqual({
      byStatus: { open: 1, investigating: 1, resolved: 1, closed: 1 },
      activeBySeverity: { critical: 0, high: 2, medium: 0, low: 0 },
      meanTimeToResolveMs: 3 * HOUR,
    });
  });
});

describe('sample data', () => {
  it('creates an admin and a member who can log in', async () => {
    await seed(passwords);
    for (const [email, role] of [
      [DEMO_ADMIN_EMAIL, 'admin'],
      [DEMO_MEMBER_EMAIL, 'member'],
    ]) {
      const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
      expect(res.body.user.role).toBe(role);
    }
  });

  it('adds nothing the second time and keeps existing data', async () => {
    const { user } = await loginAs(app, 'member', 'Existing');
    expect((await seed(passwords)).added).toBe(4);
    expect((await seed(passwords)).added).toBe(0);
    expect(await Incident.countDocuments()).toBe(4);
    expect(await User.countDocuments()).toBe(3);
    expect(await User.exists({ _id: user._id })).toBeTruthy();
  });

  it('stops if someone else registered the admin address first', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Someone', email: DEMO_ADMIN_EMAIL, password: PASSWORD })
      .expect(201);
    await expect(seed(passwords)).rejects.toThrow(/already exists as a member/);
    expect(await Incident.countDocuments()).toBe(0);
  });

  it('refuses missing passwords before writing anything', async () => {
    await expect(seed({})).rejects.toThrow(/SEED_ADMIN_PASSWORD/);
    expect(await User.countDocuments()).toBe(0);
  });
});
