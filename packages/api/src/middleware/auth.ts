import type { Context, Next } from 'hono';
import jwt from 'jsonwebtoken';
import type { SessionUser, JwtPayload } from '@fieldos/shared';
import { schema } from '../db';
import { withTenantContext } from '../db/tenant';
import { eq } from 'drizzle-orm';

// JWT_SECRET is required — no fallback, no default.
// Source via: source /etc/profile, or set in .env (never committed).
const JWT_SECRET: string = (() => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters and cannot be blank');
  }
  return secret;
})();

// Allowed algorithms — only HS256.
const ALLOWED_ALGORITHMS: jwt.Algorithm[] = ['HS256'];

export function signToken(user: SessionUser & { tokenVersion: number }): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: Omit<JwtPayload, 'exp'> = {
    ...user,
    iat: now,
  };
  return jwt.sign(payload, JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '7d',
  });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET, {
    algorithms: ALLOWED_ALGORITHMS,
  }) as unknown as JwtPayload;
}

// Extend Hono's ContextVariableMap
declare module 'hono' {
  interface ContextVariableMap {
    user: SessionUser;
    jwtPayload: JwtPayload;
  }
}

// Middleware: require authentication + liveness check
export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized', code: 'MISSING_TOKEN' }, 401);
  }

  const token = authHeader.slice(7);
  let payload: JwtPayload;

  try {
    payload = verifyToken(token);
  } catch (err: any) {
    const message = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
    return c.json({ error: message, code: 'INVALID_TOKEN' }, 401);
  }

  // Check user still exists, is active, and token version matches.
  // Uses withTenantContext so the lookup is RLS-scoped to the user's tenant.
  let user: any;
  try {
    user = await withTenantContext(payload.tenantId, async (db) => {
      const rows = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, payload.id))
        .limit(1);
      return rows;
    });
  } catch (dbError) {
    console.error('Auth DB error:', dbError);
    return c.json({ error: 'Authentication service unavailable', code: 'AUTH_UNAVAILABLE' }, 503);
  }

  if (!user.length) {
    return c.json({ error: 'User not found', code: 'USER_NOT_FOUND' }, 401);
  }

  const u = user[0];

  if (u.status !== 'active') {
    return c.json({ error: 'Account is not active', code: 'ACCOUNT_INACTIVE' }, 401);
  }

  if (u.tokenVersion !== payload.tokenVersion) {
    return c.json({ error: 'Token has been revoked', code: 'TOKEN_REVOKED' }, 401);
  }

  // Set user context (without tokenVersion in session — it's in jwtPayload)
  const sessionUser: SessionUser = {
    id: u.id,
    tenantId: u.tenantId,
    email: u.email,
    name: u.name,
    role: u.role as SessionUser['role'],
    tokenVersion: u.tokenVersion,
  };

  c.set('user', sessionUser);
  c.set('jwtPayload', payload);
  await next();
}

// Helper: get current user from context
export function getCurrentUser(c: Context): SessionUser {
  return c.get('user');
}

// Helper: get current tenant ID (from JWT, never from request body/params)
export function getTenantId(c: Context): string {
  return c.get('user').tenantId;
}
