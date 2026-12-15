import { validationFailed } from '../utils/httpError.js';

function toDetails(issues) {
  const details = {};
  for (const issue of issues) {
    const field = issue.path[0] ?? 'form';
    details[field] ??= issue.message;
  }
  return details;
}

/**
 * Checks `req.body` or `req.query` against a schema. Handlers read the cleaned
 * result from `req.validated`, so unknown fields never reach them.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) return next(validationFailed(toDetails(result.error.issues)));
    req.validated = result.data;
    next();
  };
}
