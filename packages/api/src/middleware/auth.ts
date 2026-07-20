import type { Context, Next } from 'hono';
import jwt from 'jsonwebtoken';
import type { SessionUser } from '@fieldos/shared';

const JWT_SECRET = process.env.JWT_SECRET || 'fieldos-dev-secret-change-in-production';

export function getJwtSecret(): string {
  return JWT_SECRET;
}

export function signToken(user: SessionUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): SessionUser {
  return jwt.verify(token, JWT_SECRET) as SessionUser;
}

// Extend Hono's ContextVariableMap
declare module 'hono' {
  interface ContextVariableMap {
    user: SessionUser;
  }
}

// Middleware: require authentication
export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const token = authHeader.slice(7);
  try {
    const user = verifyToken(token);
    c.set('user', user);
    await next();
  } catch {
    return c.json({ error: 'Invalid or expired token' }, 401);
  }
}

// Helper: get current user from context
export function getCurrentUser(c: Context): SessionUser {
  return c.get('user');
}

// Helper: get current tenant ID
export function getTenantId(c: Context): string {
  return c.get('user').tenantId;
}
