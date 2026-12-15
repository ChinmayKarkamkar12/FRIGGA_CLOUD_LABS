import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { createAuthController } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { HttpError } from '../utils/httpError.js';
import { loginSchema, registerSchema } from '../validation/authSchemas.js';

const WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_ATTEMPTS = 20;

export function createAuthRoutes(config) {
  const router = Router();
  const controller = createAuthController(config);

  // Slows down password guessing and bulk sign-ups.
  const limitAttempts = rateLimit({
    windowMs: WINDOW_MS,
    limit: config.authAttemptLimit ?? DEFAULT_ATTEMPTS,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new HttpError(429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Please try again later.')),
  });

  router.post('/register', limitAttempts, validate(registerSchema), controller.register);
  router.post('/login', limitAttempts, validate(loginSchema), controller.login);
  router.post('/logout', controller.logout);
  router.get('/me', requireAuth(config.jwtSecret), controller.me);

  return router;
}
