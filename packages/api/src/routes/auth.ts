import { Hono } from 'hono';
import { v4 as uuid } from 'uuid';
import bcrypt from 'bcryptjs';
import { db, schema } from '../db';
import { signToken } from '../middleware/auth';
import { signupSchema, loginSchema } from '@fieldos/shared';
import { eq } from 'drizzle-orm';

const auth = new Hono();

/**
 * Safe JSON parse wrapper — returns 400 on malformed JSON.
 */
async function parseJsonBody(c: any) {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

// POST /api/auth/signup
auth.post('/signup', async (c) => {
  const body = await parseJsonBody(c);
  if (body === null) {
    return c.json({ error: 'Invalid JSON body', code: 'MALFORMED_JSON' }, 400);
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', code: 'VALIDATION_ERROR', details: parsed.error.flatten() }, 400);
  }

  const { tenantName, tenantSlug, name, email, password } = parsed.data;
  const now = new Date();
  const tenantId = uuid();
  const userId = uuid();
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    // Insert tenant first (unique slug protected by DB constraint)
    await db.insert(schema.tenants).values({
      id: tenantId,
      name: tenantName,
      slug: tenantSlug,
      settings: {},
      createdAt: now,
      updatedAt: now,
    });

    // Insert user (unique email protected by DB constraint)
    // Pre-check for UX: friendly message before DB constraint fires
    const existingUser = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email)).limit(1);
    if (existingUser.length > 0) {
      // Clean up the tenant we just created — orphan prevention
      await db.delete(schema.tenants).where(eq(schema.tenants.id, tenantId));
      return c.json({ error: 'Email already registered', code: 'EMAIL_TAKEN' }, 409);
    }

    await db.insert(schema.users).values({
      id: userId,
      tenantId,
      email,
      name,
      role: 'owner',
      status: 'active',
      passwordHash,
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    });
  } catch (err: any) {
    // Catch unique constraint violations (slug or email race condition)
    const message = err?.message || String(err);
    if (message.includes('tenants_slug_idx') || message.includes('unique constraint')) {
      return c.json({ error: 'Tenant slug already taken', code: 'SLUG_TAKEN' }, 409);
    }
    if (message.includes('users_email_idx')) {
      return c.json({ error: 'Email already registered', code: 'EMAIL_TAKEN' }, 409);
    }
    console.error('Signup error:', err);
    return c.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, 500);
  }

  const sessionUser = {
    id: userId,
    tenantId,
    email,
    name,
    role: 'owner' as const,
    tokenVersion: 1,
  };
  const token = signToken(sessionUser);
  const { tokenVersion: _, ...publicUser } = sessionUser;

  return c.json({ token, user: publicUser, tenant: { id: tenantId, name: tenantName, slug: tenantSlug } }, 201);
});

// POST /api/auth/login
auth.post('/login', async (c) => {
  const body = await parseJsonBody(c);
  if (body === null) {
    return c.json({ error: 'Invalid JSON body', code: 'MALFORMED_JSON' }, 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', code: 'VALIDATION_ERROR', details: parsed.error.flatten() }, 400);
  }

  const { email, password } = parsed.data;

  const users = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  if (!users.length) {
    return c.json({ error: 'Invalid email or password', code: 'INVALID_CREDENTIALS' }, 401);
  }

  const user = users[0];

  // Reject suspended/deleted users
  if (user.status !== 'active') {
    return c.json({ error: 'Account is not active', code: 'ACCOUNT_INACTIVE' }, 401);
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return c.json({ error: 'Invalid email or password', code: 'INVALID_CREDENTIALS' }, 401);
  }

  // Update lastLoginAt
  const now = new Date();
  await db.update(schema.users)
    .set({ lastLoginAt: now, updatedAt: now })
    .where(eq(schema.users.id, user.id));

  // Get tenant info
  const tenants = await db.select().from(schema.tenants).where(eq(schema.tenants.id, user.tenantId)).limit(1);

  const sessionUser = {
    id: user.id,
    tenantId: user.tenantId,
    email: user.email,
    name: user.name,
    role: user.role as 'owner' | 'admin' | 'employee',
    tokenVersion: user.tokenVersion,
  };
  const token = signToken(sessionUser);
  const { tokenVersion: _, ...publicUser } = sessionUser;

  return c.json({
    token,
    user: publicUser,
    tenant: tenants.length > 0 ? { id: tenants[0].id, name: tenants[0].name, slug: tenants[0].slug } : null,
  });
});

export default auth;
