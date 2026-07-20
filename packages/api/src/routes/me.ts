import { Hono } from 'hono';
import { authMiddleware, getTenantId, getCurrentUser } from '../middleware/auth';

const me = new Hono();

// GET /api/auth/me
me.get('/me', authMiddleware, (c) => {
  const user = getCurrentUser(c);
  return c.json({ user });
});

export default me;
