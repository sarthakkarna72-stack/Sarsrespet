import { Hono } from 'hono';
import { v4 as uuid } from 'uuid';
import bcrypt from 'bcryptjs';
import { schema } from '../db';
import { signToken } from '../middleware/auth';
import { signupSchema, loginSchema } from '@fieldos/shared';
import { eq } from 'drizzle-orm';
import { withSystemAccess, resolveTenantIdBySlug } from '../db/system-internal';
import { withTenantContext } from '../db/tenant';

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
    // Signup uses withSystemAccess because we need BYPASSRLS to insert
    // into the tenants table (no tenant context exists yet) and to check
    // for email uniqueness across all tenants.
    await withSystemAccess(async (db) => {
      // Insert tenant first (unique slug protected by DB constraint)
      await db.insert(schema.tenants).values({
        id: tenantId,
        name: tenantName,
        slug: tenantSlug,
        status: 'active',
        settings: {},
        createdAt: now,
        updatedAt: now,
      });

      // Pre-check for UX: friendly message before DB constraint fires
      const existingUser = await db
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(eq(schema.users.email, email))
        .limit(1);

      if (existingUser.length > 0) {
        // Clean up the tenant we just created — orphan prevention
        await db.delete(schema.tenants).where(eq(schema.tenants.id, tenantId));
        throw { status: 409, body: { error: 'Email already registered', code: 'EMAIL_TAKEN' } };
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
    });
  } catch (err: any) {
    // Handle structured errors thrown from within withSystemAccess
    if (err.status && err.body) {
      return c.json(err.body, err.status);
    }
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

  const { slug, email, password } = parsed.data;

  // Step 1: Resolve slug → tenantId via system access (BYPASSRLS).
  // This runs outside any tenant context because we don't yet know
  // which tenant the user belongs to.
  const resolved = await resolveTenantIdBySlug(slug);

  if (!resolved) {
    // Same error for unknown slug, suspended tenant, or wrong email —
    // prevents tenant enumeration via login attempts.
    return c.json({ error: 'Invalid workspace or email', code: 'INVALID_CREDENTIALS' }, 401);
  }

  const { tenantId } = resolved;

  // Step 2: Look up user within the resolved tenant's context.
  // FORCE RLS ensures we can only see users in this tenant.
  let user: any;
  let tenant: any;

  try {
    await withTenantContext(tenantId, async (db) => {
      const users = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, email))
        .limit(1);

      if (!users.length) {
        throw { status: 401, body: { error: 'Invalid workspace or email', code: 'INVALID_CREDENTIALS' } };
      }

      const u = users[0];

      // Reject suspended/deleted users
      if (u.status !== 'active') {
        throw { status: 401, body: { error: 'Account is not active', code: 'ACCOUNT_INACTIVE' } };
      }

      const valid = await bcrypt.compare(password, u.passwordHash);
      if (!valid) {
        throw { status: 401, body: { error: 'Invalid workspace or email', code: 'INVALID_CREDENTIALS' } };
      }

      // Update lastLoginAt
      const now = new Date();
      await db
        .update(schema.users)
        .set({ lastLoginAt: now, updatedAt: now })
        .where(eq(schema.users.id, u.id));

      // Get tenant info
      const tenants = await db
        .select()
        .from(schema.tenants)
        .where(eq(schema.tenants.id, u.tenantId))
        .limit(1);

      user = u;
      tenant = tenants.length > 0 ? tenants[0] : null;
    });
  } catch (err: any) {
    if (err.status && err.body) {
      return c.json(err.body, err.status);
    }
    console.error('Login error:', err);
    return c.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, 500);
  }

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
    tenant: tenant ? { id: tenant.id, name: tenant.name, slug: tenant.slug } : null,
  });
});

export default auth;
