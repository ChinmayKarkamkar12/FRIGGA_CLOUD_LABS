/** An error that is safe to show to the client. */
export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const unauthorized = (message = 'Please log in to continue') =>
  new HttpError(401, 'UNAUTHORIZED', message);

export const forbidden = (message = 'You do not have permission to do this') =>
  new HttpError(403, 'FORBIDDEN', message);

export const notFound = (message = 'Not found') => new HttpError(404, 'NOT_FOUND', message);

export const conflict = (message) => new HttpError(409, 'CONFLICT', message);

/** `details` maps a field name to what is wrong with it. */
export const validationFailed = (details) =>
  new HttpError(422, 'VALIDATION_FAILED', 'Please check the highlighted fields', details);
