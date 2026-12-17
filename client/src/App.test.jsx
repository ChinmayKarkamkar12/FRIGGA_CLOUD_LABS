import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { loggedOut, member, renderApp, reply } from './test/renderApp.jsx';

const emptyDashboard = reply(200, {
  byStatus: { open: 0, investigating: 0, resolved: 0, closed: 0 },
  activeBySeverity: { critical: 0, high: 0, medium: 0, low: 0 },
  meanTimeToResolveMs: null,
});

const noIncidents = reply(200, { incidents: [], total: 0, page: 1, pageCount: 1 });

describe('logging in', () => {
  it('sends a logged-out visitor to login, then on to the page they wanted', async () => {
    const user = userEvent.setup();
    const { calls } = renderApp('/incidents', {
      'GET /auth/me': loggedOut,
      'POST /auth/login': reply(200, { user: member }),
      'GET /users': reply(200, { users: [] }),
      'GET /incidents': reply(200, { incidents: [], total: 0, page: 1, pageCount: 1 }),
    });

    await user.type(await screen.findByLabelText('Email'), 'mina@example.com');
    await user.type(screen.getByLabelText('Password'), 'correct-horse');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
    expect(calls.find((call) => call.key === 'POST /auth/login').body).toEqual({
      email: 'mina@example.com',
      password: 'correct-horse',
    });
  });

  it('shows why a login failed and lets the person try again', async () => {
    const user = userEvent.setup();
    renderApp('/login', {
      'GET /auth/me': loggedOut,
      'POST /auth/login': reply(401, { error: { message: 'Email or password is incorrect' } }),
    });

    await user.type(await screen.findByLabelText('Email'), 'mina@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
  });
});

it('shows a registration problem beside its field', async () => {
  const user = userEvent.setup();
  renderApp('/register', {
    'GET /auth/me': loggedOut,
    'POST /auth/register': reply(422, {
      error: { message: 'Please check the highlighted fields', details: { name: 'Name is required' } },
    }),
  });

  await user.type(await screen.findByLabelText('Name'), ' ');
  await user.type(screen.getByLabelText('Email'), 'mina@example.com');
  await user.type(screen.getByLabelText('Password'), 'correct-horse');
  await user.click(screen.getByRole('button', { name: 'Create account' }));

  await waitFor(() =>
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Name is required'),
  );
  expect(screen.getByLabelText('Name')).toBeInvalid();
});

it('returns to login after logging out', async () => {
  const user = userEvent.setup();
  renderApp('/', {
    'GET /auth/me': reply(200, { user: member }),
    'GET /dashboard': emptyDashboard,
    'GET /incidents?limit=5': noIncidents,
    'POST /auth/logout': reply(204),
  });

  await user.click(await screen.findByRole('button', { name: 'Log out' }));
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
});

it('offers a retry when the server cannot be reached', async () => {
  let online = false;
  const user = userEvent.setup();
  renderApp('/', {
    'GET /auth/me': () => {
      if (!online) throw new TypeError('Failed to fetch');
      return reply(200, { user: member });
    },
    'GET /dashboard': emptyDashboard,
    'GET /incidents?limit=5': noIncidents,
  });

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server');
  online = true;
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
});

it('shows a not-found page for an unknown address', async () => {
  renderApp('/nowhere', { 'GET /auth/me': reply(200, { user: member }) });
  expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
});
