import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { App } from '../App.jsx';

export const member = { id: 'm1', name: 'Mina', email: 'mina@example.com', role: 'member' };
export const admin = { id: 'a1', name: 'Adil', email: 'adil@example.com', role: 'admin' };

export const reply = (status, body) => ({ status, body });
export const loggedOut = reply(401, { error: { code: 'UNAUTHORIZED', message: 'Please log in' } });

/**
 * Renders the whole app at `path` with a fake server. `routes` maps
 * "METHOD /path" to a reply, or to a function that receives the request body.
 */
export function renderApp(path, routes) {
  const calls = [];
  const fakeFetch = vi.fn(async (url, { method, body } = {}) => {
    const key = `${method} ${url.replace('/api', '')}`;
    const sent = body === undefined ? undefined : JSON.parse(body);
    calls.push({ key, body: sent });

    const route = routes[key];
    if (!route) throw new Error(`The test has no reply for ${key}`);
    const { status, body: data } = typeof route === 'function' ? route(sent) : route;
    return new Response(data === undefined ? null : JSON.stringify(data), { status });
  });
  vi.stubGlobal('fetch', fakeFetch);

  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return { calls };
}
