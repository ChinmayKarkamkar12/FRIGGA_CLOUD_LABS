import { Router } from 'express';
import { User } from '../models/User.js';

export const userRoutes = Router();

// Feeds the owner picker, so it shares names only, not emails or roles.
userRoutes.get('/', async (_req, res) => {
  const users = await User.find().select('name').sort({ name: 1 });
  res.json({ users: users.map(({ id, name }) => ({ id, name })) });
});
