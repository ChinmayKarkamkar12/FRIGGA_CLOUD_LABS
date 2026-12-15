import { Router } from 'express';
import { getDashboard } from '../services/dashboardService.js';

export const dashboardRoutes = Router();

dashboardRoutes.get('/', async (_req, res) => {
  res.json(await getDashboard());
});
