import { SESSION_COOKIE } from '../middleware/auth.js';
import {
  SESSION_SECONDS,
  createToken,
  registerUser,
  toPublicUser,
  verifyLogin,
} from '../services/authService.js';

export function createAuthController({ jwtSecret, isProduction = false }) {
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    path: '/',
  };

  function startSession(res, user) {
    res.cookie(SESSION_COOKIE, createToken(user, jwtSecret), {
      ...cookieOptions,
      maxAge: SESSION_SECONDS * 1000,
    });
  }

  return {
    async register(req, res) {
      const user = await registerUser(req.validated);
      startSession(res, user);
      res.status(201).json({ user: toPublicUser(user) });
    },

    async login(req, res) {
      const user = await verifyLogin(req.validated);
      startSession(res, user);
      res.json({ user: toPublicUser(user) });
    },

    logout(_req, res) {
      res.clearCookie(SESSION_COOKIE, cookieOptions);
      res.status(204).end();
    },

    me(req, res) {
      res.json({ user: toPublicUser(req.user) });
    },
  };
}
