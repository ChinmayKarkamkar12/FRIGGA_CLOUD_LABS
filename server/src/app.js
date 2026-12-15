import { existsSync } from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { dashboardRoutes } from './routes/dashboardRoutes.js';
import { incidentRoutes } from './routes/incidentRoutes.js';
import { userRoutes } from './routes/userRoutes.js';

/**
 * Builds the app without listening, so tests can use it directly.
 * `clientDir` is the built React app; it is served only if it exists.
 */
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
  app.use('/api/incidents', authenticated, incidentRoutes);
  app.use('/api/dashboard', authenticated, dashboardRoutes);
  app.use('/api', notFoundHandler);

  if (config.clientDir && existsSync(config.clientDir)) {
    app.use(express.static(config.clientDir));
    // React Router handles page addresses such as /incidents/123.
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(config.clientDir, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
