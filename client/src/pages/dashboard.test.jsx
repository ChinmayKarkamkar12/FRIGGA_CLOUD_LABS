import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { member, renderApp, reply } from '../test/renderApp.jsx';
import { formatDuration } from '../utils/format.js';

const figures = {
  byStatus: { open: 2, investigating: 1, resolved: 4, closed: 5 },
  activeBySeverity: { critical: 1, high: 2, medium: 0, low: 0 },
  meanTimeToResolveMs: 90 * 60_000,
};
const open = (dashboard) =>
  renderApp('/', { 'GET /auth/me': reply(200, { user: member }), 'GET /dashboard': dashboard });

describe('dashboard', () => {
  it('shows active incidents, average time and links to each status', async () => {
    open(reply(200, figures));
    expect(await screen.findByText('1 h 30 min')).toBeInTheDocument();
    expect(screen.getByText('3')).toHaveClass('figure');
    expect(screen.getByText('critical').closest('li')).toHaveTextContent('critical1');
    expect(screen.getByRole('link', { name: 'resolved' })).toHaveAttribute(
      'href',
      '/incidents?status=resolved',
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
