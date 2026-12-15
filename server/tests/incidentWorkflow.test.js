import { describe, expect, it } from 'vitest';
import {
  STATUSES,
  assertCanChangeStatus,
  assertCanEdit,
} from '../src/services/incidentWorkflow.js';

const ALLOWED = ['open>investigating', 'investigating>resolved', 'resolved>closed'];
const everyMove = STATUSES.flatMap((from) => STATUSES.map((to) => ({ from, to })));

const attempt = (change) => () => assertCanChangeStatus({ rootCause: 'A bad deploy', ...change });

describe('status changes', () => {
  it.each(everyMove)('admin: $from to $to', ({ from, to }) => {
    const move = attempt({ from, to, role: 'admin' });
    if (ALLOWED.includes(`${from}>${to}`)) expect(move).not.toThrow();
    else expect(move).toThrow(expect.objectContaining({ status: 409 }));
  });

  it('lets a member investigate and resolve, but not close', () => {
    expect(attempt({ from: 'open', to: 'investigating', role: 'member' })).not.toThrow();
    expect(attempt({ from: 'investigating', to: 'resolved', role: 'member' })).not.toThrow();
    expect(attempt({ from: 'resolved', to: 'closed', role: 'member' })).toThrow(
      expect.objectContaining({ status: 403 }),
    );
  });

  it.each([undefined, '', '   '])('needs a root cause to resolve (%j)', (rootCause) => {
    expect(attempt({ from: 'investigating', to: 'resolved', role: 'admin', rootCause })).toThrow(
      expect.objectContaining({ status: 422 }),
    );
  });
});

it('allows edits until the incident is closed', () => {
  for (const status of ['open', 'investigating', 'resolved']) {
    expect(() => assertCanEdit({ status, timeline: [] })).not.toThrow();
  }
  expect(() => assertCanEdit({ status: 'closed', timeline: [] })).toThrow(
    expect.objectContaining({ status: 409 }),
  );
});
