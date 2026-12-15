import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Incident } from '../src/models/Incident.js';
import { User } from '../src/models/User.js';
import { updateIncident } from '../src/services/incidentService.js';
import { MAX_TIMELINE_ENTRIES } from '../src/services/incidentWorkflow.js';
import { buildApp, loginAs, useTestDatabase } from './helpers.js';

useTestDatabase();
const app = buildApp();
const UNKNOWN_ID = 'a'.repeat(24);

let member;
let admin;

beforeEach(async () => {
  member = await loginAs(app, 'member', 'Mina');
  admin = await loginAs(app, 'admin', 'Adil');
});

const fields = { title: 'Checkout is down', service: 'payments', severity: 'critical' };

async function report(overrides = {}) {
  const res = await member.agent.post('/api/incidents').send({ ...fields, ...overrides });
  expect(res.status).toBe(201);
  return res.body.incident;
}

const move = (who, id, status, rootCause) =>
  who.agent.post(`/api/incidents/${id}/status`).send({ status, rootCause });

async function reportClosed() {
  const { id } = await report();
  await move(member, id, 'investigating').expect(200);
  await move(member, id, 'resolved', 'Expired certificate').expect(200);
  await move(admin, id, 'closed').expect(200);
  return id;
}

it('requires a login', async () => {
  expect((await request(app).get('/api/incidents')).status).toBe(401);
  expect((await request(app).post('/api/incidents').send(fields)).status).toBe(401);
});

describe('creating', () => {
  it('starts open, with the reporter and first timeline entry', async () => {
    const incident = await report({ owner: admin.user.id });
    expect(incident).toMatchObject({
      ...fields,
      status: 'open',
      owner: { id: admin.user.id, name: 'Adil' },
      createdBy: { name: 'Mina' },
    });
    expect(incident.timeline).toHaveLength(1);
    expect(incident.timeline[0]).toMatchObject({ type: 'created', by: { name: 'Mina' } });
  });

  it('explains invalid fields', async () => {
    const res = await member.agent.post('/api/incidents').send({ title: ' ', severity: 'huge' });
    expect(res.status).toBe(422);
    expect(Object.keys(res.body.error.details).sort()).toEqual(['service', 'severity', 'title']);
  });

  it('refuses an owner who does not exist', async () => {
    const res = await member.agent.post('/api/incidents').send({ ...fields, owner: UNKNOWN_ID });
    expect(res.status).toBe(422);
    expect(res.body.error.details).toHaveProperty('owner');
  });

  it('ignores a status sent by the client', async () => {
    expect((await report({ status: 'closed', resolvedAt: new Date() })).status).toBe('open');
  });
});

describe('reading', () => {
  it.each([UNKNOWN_ID, 'not-an-id'])('returns 404 for %s', async (id) => {
    expect((await member.agent.get(`/api/incidents/${id}`)).status).toBe(404);
  });

  it('returns 400 for a malformed address', async () => {
    const res = await member.agent.get('/api/incidents/%ZZ');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('filters by severity, status and owner', async () => {
    await report({ title: 'A', severity: 'low' });
    const b = await report({ title: 'B', owner: member.user.id });
    await move(member, b.id, 'investigating');

    const titles = async (query) => {
      const res = await member.agent.get('/api/incidents').query(query);
      return res.body.incidents.map((incident) => incident.title);
    };
    expect(await titles({ severity: 'low' })).toEqual(['A']);
    expect(await titles({ status: 'investigating' })).toEqual(['B']);
    expect(await titles({ owner: member.user.id })).toEqual(['B']);
    expect(await titles({ severity: 'low', status: 'investigating' })).toEqual([]);
    expect(await titles({})).toEqual(['B', 'A']);
  });

  it('searches as plain text, ignoring case', async () => {
    await report({ title: 'Login (SSO) fails' });
    await report({ title: 'Slow search', service: 'catalog' });

    const count = async (search) =>
      (await member.agent.get('/api/incidents').query({ search })).body.total;
    expect(await count('login (sso)')).toBe(1);
    expect(await count('CATALOG')).toBe(1);
    expect(await count('.*')).toBe(0);
  });

  it('splits results into pages', async () => {
    for (const title of ['1', '2', '3']) await report({ title });
    const res = await member.agent.get('/api/incidents').query({ page: 2, limit: 2 });
    expect(res.body).toMatchObject({ total: 3, page: 2, pageCount: 2 });
    expect(res.body.incidents.map((i) => i.title)).toEqual(['1']);
  });

  it('refuses an unknown filter value', async () => {
    const res = await member.agent.get('/api/incidents').query({ status: 'lost' });
    expect(res.status).toBe(422);
  });
});

describe('editing', () => {
  it('saves the change and records it', async () => {
    const { id } = await report();
    const res = await member.agent
      .patch(`/api/incidents/${id}`)
      .send({ severity: 'low', owner: admin.user.id });

    expect(res.body.incident).toMatchObject({ severity: 'low', title: fields.title });
    expect(res.body.incident.timeline[1]).toMatchObject({
      type: 'edited',
      message: 'Changed severity from "critical" to "low", owner from unassigned to Adil',
    });
  });

  it('can clear the owner', async () => {
    const { id } = await report({ owner: admin.user.id });
    const res = await member.agent.patch(`/api/incidents/${id}`).send({ owner: null });
    expect(res.body.incident.owner).toBeNull();
  });

  it('records nothing when nothing changed', async () => {
    const { id } = await report();
    const res = await member.agent.patch(`/api/incidents/${id}`).send(fields);
    expect(res.status).toBe(200);
    expect(res.body.incident.timeline).toHaveLength(1);
  });

  describe('while someone else is editing', () => {
    // Runs the other person's change after the service has read the incident but
    // before it saves, by using the moment it looks up the new owner.
    async function editDuring(otherChange) {
      const { id } = await report();
      const findUser = User.findById.bind(User);
      const spy = vi.spyOn(User, 'findById').mockImplementationOnce(async (userId) => {
        await Incident.updateOne({ _id: id }, { $set: otherChange });
        return findUser(userId);
      });
      const changes = { severity: 'high', owner: admin.user.id };
      const result = await updateIncident(id, changes, member.user).catch((err) => err);
      spy.mockRestore();
      return { result, saved: await Incident.findById(id) };
    }

    it('keeps both changes when they are to different fields', async () => {
      const { saved } = await editDuring({ title: 'Better title' });
      expect(saved).toMatchObject({ title: 'Better title', severity: 'high' });
    });

    it('refuses to overwrite a field that just changed', async () => {
      const { result, saved } = await editDuring({ severity: 'low' });
      expect(result.status).toBe(409);
      expect(saved.severity).toBe('low');
      expect(saved.timeline).toHaveLength(1);
    });
  });

  it('cannot skip the workflow', async () => {
    const { id } = await report();
    const res = await admin.agent.patch(`/api/incidents/${id}`).send({ status: 'closed' });
    expect(res.status).toBe(422);
    expect((await Incident.findById(id)).status).toBe('open');
  });
});

describe('workflow', () => {
  it('goes from open to closed, recording each step', async () => {
    const id = await reportClosed();
    const { incident } = (await member.agent.get(`/api/incidents/${id}`)).body;

    expect(incident).toMatchObject({ status: 'closed', rootCause: 'Expired certificate' });
    expect(incident.resolvedAt).toBeTruthy();
    expect(incident.closedAt).toBeTruthy();
    expect(incident.timeline.map((entry) => entry.message)).toEqual([
      'Reported the incident',
      'Moved from open to investigating',
      'Moved from investigating to resolved',
      'Moved from resolved to closed',
    ]);
    expect(incident.timeline[3].by.name).toBe('Adil');
  });

  it('refuses to skip a step', async () => {
    const { id } = await report();
    expect((await move(admin, id, 'resolved', 'Guess')).status).toBe(409);
  });

  it('refuses to resolve without a root cause', async () => {
    const { id } = await report();
    await move(member, id, 'investigating');
    const res = await move(member, id, 'resolved', '  ');
    expect(res.status).toBe(422);
    expect(res.body.error.details).toHaveProperty('rootCause');
    expect((await Incident.findById(id)).status).toBe('investigating');
  });

  it('does not let a member close', async () => {
    const { id } = await report();
    await move(member, id, 'investigating');
    await move(member, id, 'resolved', 'Full disk');
    expect((await move(member, id, 'closed')).status).toBe(403);
  });

  it('accepts only one of two simultaneous changes', async () => {
    const { id } = await report();
    const results = await Promise.all([
      move(member, id, 'investigating'),
      move(admin, id, 'investigating'),
    ]);
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    expect((await Incident.findById(id)).timeline).toHaveLength(2);
  });

  it('keeps a closed incident read-only', async () => {
    const id = await reportClosed();
    const edit = await admin.agent.patch(`/api/incidents/${id}`).send({ title: 'New' });
    const note = await admin.agent.post(`/api/incidents/${id}/notes`).send({ message: 'Hi' });
    expect(edit.status).toBe(409);
    expect(note.status).toBe(409);
  });
});

describe('notes', () => {
  it('adds a note to the timeline', async () => {
    const { id } = await report();
    const res = await admin.agent
      .post(`/api/incidents/${id}/notes`)
      .send({ message: 'Rolling back' });
    expect(res.status).toBe(201);
    expect(res.body.incident.timeline[1]).toMatchObject({
      type: 'note',
      message: 'Rolling back',
      by: { name: 'Adil' },
    });
  });

  it('stops at the timeline limit without blocking the workflow', async () => {
    const { id } = await report();
    const entry = { type: 'note', message: 'x', by: member.user._id };
    await Incident.updateOne(
      { _id: id },
      { $set: { timeline: Array(MAX_TIMELINE_ENTRIES).fill(entry) } },
    );

    const note = await member.agent.post(`/api/incidents/${id}/notes`).send({ message: 'More' });
    const edit = await member.agent.patch(`/api/incidents/${id}`).send({ title: 'New' });
    expect(note.status).toBe(409);
    expect(edit.status).toBe(409);
    expect((await move(member, id, 'investigating')).status).toBe(200);
  });

  it('refuses an empty note', async () => {
    const { id } = await report();
    const res = await member.agent.post(`/api/incidents/${id}/notes`).send({ message: ' ' });
    expect(res.status).toBe(422);
  });
});

describe('deleting', () => {
  it('is for admins only', async () => {
    const { id } = await report();
    expect((await member.agent.delete(`/api/incidents/${id}`)).status).toBe(403);
    expect((await admin.agent.delete(`/api/incidents/${id}`)).status).toBe(204);
    expect((await admin.agent.delete(`/api/incidents/${id}`)).status).toBe(404);
  });
});
