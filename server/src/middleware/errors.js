import { HttpError, notFound } from '../utils/httpError.js';

export function notFoundHandler(req, _res, next) {
  next(notFound(`No route for ${req.method} ${req.baseUrl}${req.path}`));
}

function toHttpError(err) {
  if (err instanceof HttpError) return err;
  if (err.type === 'entity.parse.failed') {
    return new HttpError(400, 'INVALID_JSON', 'The request body is not valid JSON');
  }
  if (err.type === 'entity.too.large') {
    return new HttpError(413, 'TOO_LARGE', 'The request body is too large');
  }
  // Express marks other bad requests, such as a malformed address, with a 4xx status.
  if (err.status >= 400 && err.status < 500) {
    return new HttpError(err.status, 'BAD_REQUEST', 'The request could not be understood');
  }
  return null;
}

// Express recognises an error handler by its four parameters.
export function errorHandler(err, _req, res, _next) {
  const known = toHttpError(err);
  if (!known) console.error(err);

  const error = known ?? new HttpError(500, 'INTERNAL_ERROR', 'Something went wrong on our side');
  res.status(error.status).json({
    error: { code: error.code, message: error.message, details: error.details },
  });
}
