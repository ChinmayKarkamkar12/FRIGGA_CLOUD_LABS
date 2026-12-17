import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { admin, member, renderApp, reply } from '../test/renderApp.jsx';

const incident = {
  id: 'i1',
  title: 'Checkout is down',
  description: 'Payments fail',
  service: 'payments',
  severity: 'critical',
  status: 'open',
  rootCause: '',
  owner: null,
  createdBy: { id: 'm1', name: 'Mina' },
  createdAt: '2026-01-01T10:00:00Z',
  resolvedAt: null,
  closedAt: null,
  timeline: [
    {
      id: 't1',
      type: 'created',
      message: 'Reported the incident',
      by: { id: 'm1', name: 'Mina' },
      at: '2026-01-01T10:00:00Z',
    },
  ],
};

const as = (user) => ({
  'GET /auth/me': reply(200, { user }),
  'GET /users': reply(200, { users: [{ id: 'a1', name: 'Adil' }] }),
});
const detail = (changes) => reply(200, { incident: { ...incident, ...changes } });
const page = (incidents, extra) =>
  reply(200, { incidents, total: incidents.length, page: 1, pageCount: 1, ...extra });

describe('incident list', () => {
  it('lists incidents and applies filters', async () => {
    const user = userEvent.setup();
    renderApp('/incidents', {
      ...as(member),
      'GET /incidents': page([incident]),
      'GET /incidents?search=login&severity=high': page([]),
    });

    expect(await screen.findByRole('link', { name: 'Checkout is down' })).toBeInTheDocument();
    await user.type(await screen.findByLabelText('Search'), 'login');
    await user.selectOptions(screen.getByLabelText('Severity'), 'high');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(await screen.findByText(/No incidents match these filters/)).toBeInTheDocument();
    expect(screen.getByLabelText('Search')).toHaveValue('login');
  });

  it('moves between pages', async () => {
    const user = userEvent.setup();
    renderApp('/incidents', {
      ...as(member),
      'GET /incidents': page([incident], { total: 11, pageCount: 2 }),
      'GET /incidents?page=2': page([{ ...incident, title: 'Older' }], {
        total: 11,
        page: 2,
        pageCount: 2,
      }),
    });

    await user.click(await screen.findByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('link', { name: 'Older' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    // The button that was pressed was replaced, so focus moves somewhere useful.
    expect(screen.getByRole('heading', { name: 'Incidents' })).toHaveFocus();
  });

  it('offers the first page when the requested one no longer exists', async () => {
    const user = userEvent.setup();
    renderApp('/incidents?page=2', {
      ...as(member),
      'GET /incidents?page=2': page([], { total: 1, page: 2 }),
      'GET /incidents?page=1': page([incident]),
    });
    await user.click(await screen.findByRole('button', { name: 'Go to the first page' }));
    expect(await screen.findByRole('link', { name: 'Checkout is down' })).toBeInTheDocument();
  });
});

describe('reporting and editing', () => {
  it('reports an incident and opens it', async () => {
    const user = userEvent.setup();
    const { calls } = renderApp('/incidents/new', {
      ...as(member),
      'POST /incidents': reply(201, { incident }),
      'GET /incidents/i1': detail(),
    });

    await user.type(await screen.findByLabelText('Title'), 'Checkout is down');
    await user.type(screen.getByLabelText('Affected service'), 'payments');
    await user.selectOptions(screen.getByLabelText('Severity'), 'critical');
    await user.click(screen.getByRole('button', { name: 'Report incident' }));

    expect(await screen.findByRole('heading', { name: 'Checkout is down' })).toBeInTheDocument();
    expect(calls.find((call) => call.key === 'POST /incidents').body).toEqual({
      title: 'Checkout is down',
      service: 'payments',
      severity: 'critical',
      owner: null,
      description: '',
    });
  });

  it('does not send a form without a title', async () => {
    const user = userEvent.setup();
    const { calls } = renderApp('/incidents/new', as(member));
    await user.click(await screen.findByRole('button', { name: 'Report incident' }));
    expect(calls.some((call) => call.key === 'POST /incidents')).toBe(false);
    expect(screen.getByLabelText('Title')).toBeInvalid();
  });

  it('starts the edit form with the saved values', async () => {
    renderApp('/incidents/i1/edit', {
      ...as(member),
      'GET /incidents/i1': detail({ owner: { id: 'a1', name: 'Adil' } }),
    });
    expect(await screen.findByLabelText('Title')).toHaveValue('Checkout is down');
    expect(screen.getByLabelText('Owner')).toHaveValue('a1');
    expect(screen.getByLabelText('Severity')).toHaveValue('critical');
  });
});

describe('saving an edit', () => {
  const open = () =>
    renderApp('/incidents/i1/edit', {
      ...as(member),
      'GET /incidents/i1': detail(),
      'PATCH /incidents/i1': detail({ title: 'Checkout fails' }),
    });
  const patches = (calls) => calls.filter((call) => call.key === 'PATCH /incidents/i1');

  it('sends only the fields that changed', async () => {
    const user = userEvent.setup();
    const { calls } = open();
    const title = await screen.findByLabelText('Title');
    await user.clear(title);
    await user.type(title, 'Checkout fails');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { name: 'Timeline' })).toBeInTheDocument();
    expect(patches(calls).map((call) => call.body)).toEqual([{ title: 'Checkout fails' }]);
  });

  it('sends nothing when nothing changed', async () => {
    const user = userEvent.setup();
    const { calls } = open();
    await user.click(await screen.findByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('heading', { name: 'Timeline' })).toBeInTheDocument();
    expect(patches(calls)).toEqual([]);
  });
});

describe('incident detail', () => {
  it('asks for the root cause before resolving', async () => {
    const user = userEvent.setup();
    const { calls } = renderApp('/incidents/i1', {
      ...as(member),
      'GET /incidents/i1': detail({ status: 'investigating' }),
      'POST /incidents/i1/status': detail({ status: 'resolved', rootCause: 'Full disk' }),
    });

    const resolve = await screen.findByRole('button', { name: 'Mark as resolved' });
    await user.click(resolve);
    expect(calls.some((call) => call.key === 'POST /incidents/i1/status')).toBe(false);

    const currentStep = () =>
      within(screen.getByRole('list', { name: 'Progress' })).getByRole('listitem', {
        current: 'step',
      });
    expect(currentStep()).toHaveTextContent('investigating');

    await user.type(screen.getByLabelText('Root cause'), 'Full disk');
    await user.click(resolve);
    expect(await screen.findByRole('heading', { name: 'Root cause' })).toBeInTheDocument();
    expect(currentStep()).toHaveTextContent('resolved');
  });

  it('gives a member no way to close or delete', async () => {
    renderApp('/incidents/i1', {
      ...as(member),
      'GET /incidents/i1': detail({ status: 'resolved' }),
    });
    expect(await screen.findByText(/An admin can review and close/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close incident' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it('lets an admin close, after which nothing can be changed', async () => {
    const user = userEvent.setup();
    renderApp('/incidents/i1', {
      ...as(admin),
      'GET /incidents/i1': detail({ status: 'resolved' }),
      'POST /incidents/i1/status': detail({ status: 'closed' }),
    });
    await user.click(await screen.findByRole('button', { name: 'Close incident' }));
    expect(await screen.findByText(/can no longer be changed/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Add a note')).not.toBeInTheDocument();
  });

  it('deletes only after confirmation', async () => {
    const user = userEvent.setup();
    const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
    vi.stubGlobal('confirm', confirm);
    const { calls } = renderApp('/incidents/i1', {
      ...as(admin),
      'GET /incidents/i1': detail(),
      'DELETE /incidents/i1': reply(204),
      'GET /incidents': page([]),
    });

    const remove = await screen.findByRole('button', { name: 'Delete' });
    await user.click(remove);
    expect(calls.some((call) => call.key === 'DELETE /incidents/i1')).toBe(false);
    await user.click(remove);
    expect(await screen.findByText(/No incidents yet/)).toBeInTheDocument();
  });

  it('adds a note and clears the box', async () => {
    const user = userEvent.setup();
    const note = { id: 't2', type: 'note', message: 'Rolling back', by: null, at: incident.createdAt };
    renderApp('/incidents/i1', {
      ...as(member),
      'GET /incidents/i1': detail(),
      'POST /incidents/i1/notes': detail({ timeline: [...incident.timeline, note] }),
    });

    await user.type(await screen.findByLabelText('Add a note'), 'Rolling back');
    await user.click(screen.getByRole('button', { name: 'Add note' }));
    expect(await screen.findByText('Rolling back', { selector: 'p' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Add a note')).toHaveValue(''));
  });

  it('offers a refresh when someone else changed the incident first', async () => {
    const user = userEvent.setup();
    let status = 'open';
    renderApp('/incidents/i1', {
      ...as(member),
      'GET /incidents/i1': () => detail({ status }),
      'POST /incidents/i1/status': reply(409, { error: { message: 'Someone else just changed this' } }),
    });

    await user.click(await screen.findByRole('button', { name: 'Start investigating' }));
    status = 'investigating';
    await user.click(await screen.findByRole('button', { name: 'Refresh' }));
    expect(await screen.findByRole('button', { name: 'Mark as resolved' })).toBeInTheDocument();
  });

  it('explains when the incident does not exist', async () => {
    renderApp('/incidents/gone', {
      ...as(member),
      'GET /incidents/gone': reply(404, { error: { message: 'Incident not found' } }),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Incident not found');
  });
});

it('returns to login when the session ends during use', async () => {
  const user = userEvent.setup();
  renderApp('/incidents/i1', {
    ...as(member),
    'GET /incidents/i1': detail(),
    'POST /incidents/i1/status': reply(401, { error: { message: 'Please log in' } }),
  });
  await user.click(await screen.findByRole('button', { name: 'Start investigating' }));
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
});
