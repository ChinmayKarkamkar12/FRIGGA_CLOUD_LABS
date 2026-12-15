/** An error with a message that can be shown to the person using the app. */
export class ApiError extends Error {
  constructor(message, { status = 0, details = {} } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

let onUnauthorized = () => {};

/** Lets the auth context react when the server says the session has ended. */
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;
  // A proxy or crashed server may answer with something other than JSON.
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) onUnauthorized();
    throw new ApiError(data?.error?.message ?? 'The server is not responding properly.', {
      status: response.status,
      details: data?.error?.details,
    });
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};
