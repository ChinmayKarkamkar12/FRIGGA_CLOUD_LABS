import { findUserByToken } from '../services/authService.js';
import { forbidden, unauthorized } from '../utils/httpError.js';

export const SESSION_COOKIE = 'session';

/** Loads the user on every request, so a changed role takes effect at once. */
export function requireAuth(jwtSecret) {
  return async (req, _res, next) => {
    const token = req.cookies[SESSION_COOKIE];
    const user = token ? await findUserByToken(token, jwtSecret) : null;
    if (!user) throw unauthorized();
    req.user = user;
    next();
  };
}

/** Use after requireAuth. */
export function requireRole(role) {
  return (req, _res, next) => {
    next(req.user.role === role ? undefined : forbidden());
  };
}
