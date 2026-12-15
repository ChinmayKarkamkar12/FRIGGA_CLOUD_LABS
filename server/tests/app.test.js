import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { readConfig } from '../src/config/env.js';

const JWT_SECRET = 'a-test-secret-that-is-long-enough-123';

describe('app', () => {
  const app = createApp({ jwtSecret: JWT_SECRET });

  it('reports that it is healthy', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns a JSON 404 for an unknown route', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 for a malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('readConfig', () => {
  it('lists every missing setting', () => {
    expect(() => readConfig({})).toThrow(/MONGODB_URI[\s\S]*JWT_SECRET/);
  });

  it('rejects a short secret', () => {
    expect(() => readConfig({ MONGODB_URI: 'mongodb://x', JWT_SECRET: 'short' })).toThrow(
      /JWT_SECRET/,
    );
  });

  it('uses port 5000 by default', () => {
    expect(readConfig({ MONGODB_URI: 'mongodb://x', JWT_SECRET }).port).toBe(5000);
  });
});
