import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { member, renderApp, reply } from '../test/renderApp.jsx';
import { formatDuration } from '../utils/format.js';

const figures = {
  byStatus: { open: 2, investigating: 1, resolved: 4, closed: 5 },
  activeBySeverity: { critical: 1, high: 2, medium: 0, low: 0 },
  meanTimeToResolveMs: 90 * 60_000,
};
const noIncidents = reply(200, { incidents: [], total: 0, page: 1, pageCount: 1 });
const open = (dashboard, latest = noIncidents) =>
  renderApp('/', {
    'GET /auth/me': reply(200, { user: member }),
    'GET /dashboard': dashboard,
    'GET /incidents?limit=5': latest,
  });

describe('dashboard', () => {
  it('shows active incidents, average time and links to each status', async () => {
    open(reply(200, figures));
    expect(await screen.findByText('1 h 30 min')).toBeInTheDocument();
    expect(screen.getByText('high').closest('li')).toHaveTextContent('high2');
    expect(screen.getByRole('link', { name: 'resolved' })).toHaveAttribute(
      'href',
      '/incidents?status=resolved',
    );
  });

  it.each([
    [{ critical: 1, high: 2, medium: 0, low: 0 }, '1 critical incident is active', 'critical'],
    [{ critical: 0, high: 0, medium: 3, low: 1 }, '3 medium incidents are active', 'medium'],
  ])('leads with the worst active severity (%j)', async (activeBySeverity, text, severity) => {
    open(reply(200, { ...figures, activeBySeverity }));
    const headline = await screen.findByRole('heading', { name: text });
    expect(headline.parentElement).toHaveClass(`signal-${severity}`);
  });

  it('says so when nothing needs attention', async () => {
    const activeBySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
    open(reply(200, { ...figures, activeBySeverity }));
    expect(
      await screen.findByRole('heading', { name: 'Nothing needs attention' }),
    ).toBeInTheDocument();
  });

  it('lists the latest incidents', async () => {
    const incident = {
      id: 'i1',
      title: 'Checkout is down',
      service: 'payments',
      severity: 'critical',
      status: 'open',
      owner: null,
      createdAt: '2026-01-01T10:00:00Z',
    };
    open(reply(200, figures), reply(200, { incidents: [incident], total: 1 }));
    expect(await screen.findByRole('link', { name: 'Checkout is down' })).toHaveAttribute(
      'href',
      '/incidents/i1',
    );
  });

  it('explains a missing average', async () => {
    open(reply(200, { ...figures, meanTimeToResolveMs: null }));
    expect(await screen.findByText(/Shown once an incident has been resolved/)).toBeInTheDocument();
  });

  it('offers a retry after a server error', async () => {
    open(reply(500, { error: { message: 'Something went wrong on our side' } }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

it.each([
  [20_000, 'Under a minute'],
  [45 * 60_000, '45 min'],
  [2 * 3_600_000, '2 h'],
  [59.8 * 60_000, '1 h'],
  [76 * 3_600_000, '3 d 4 h'],
])('formats %d ms as %s', (ms, text) => {
  expect(formatDuration(ms)).toBe(text);
});
