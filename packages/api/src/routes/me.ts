import { Hono } from 'hono';
import { authMiddleware, getCurrentUser } from '../middleware/auth';

const me = new Hono();

// GET /api/auth/me
me.get('/me', authMiddleware, (c) => {
  const user = getCurrentUser(c);
  // Strip sensitive fields before returning
  const { tokenVersion, ...safeUser } = user;
  return c.json({ user: safeUser });
});

export default me;
