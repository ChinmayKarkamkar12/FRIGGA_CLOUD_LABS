import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { userRoutes } from './routes/userRoutes.js';

/** Builds the app without listening, so tests can use it directly. */
export function createApp(config) {
  const app = express();
  const authenticated = requireAuth(config.jwtSecret);

  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', createAuthRoutes(config));
  app.use('/api/users', authenticated, userRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
