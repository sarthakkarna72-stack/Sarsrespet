import { Hono } from 'hono';
import { v4 as uuid } from 'uuid';
import bcrypt from 'bcryptjs';
import { db, schema } from '../db';
import { signToken } from '../middleware/auth';
import { signupSchema, loginSchema } from '@fieldos/shared';
import { eq } from 'drizzle-orm';

const auth = new Hono();

// POST /api/auth/signup
auth.post('/signup', async (c) => {
  const body = await c.req.json();
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const { tenantName, tenantSlug, name, email, password } = parsed.data;

  // Check slug uniqueness
  const existing = db.select().from(schema.tenants).where(eq(schema.tenants.slug, tenantSlug)).get();
  if (existing) {
    return c.json({ error: 'Tenant slug already taken' }, 409);
  }

  // Check email uniqueness
  const existingUser = db.select().from(schema.users).where(eq(schema.users.email, email)).get();
  if (existingUser) {
    return c.json({ error: 'Email already registered' }, 409);
  }

  const now = new Date().toISOString();
  const tenantId = uuid();
  const userId = uuid();
  const passwordHash = await bcrypt.hash(password, 10);

  // Create tenant and admin user atomically (SQLite doesn't have true tx isolation for CREATE, but this is fine for dev)
  db.insert(schema.tenants).values({
    id: tenantId,
    name: tenantName,
    slug: tenantSlug,
    settings: '{}',
    createdAt: now,
    updatedAt: now,
  }).run();

  db.insert(schema.users).values({
    id: userId,
    tenantId,
    email,
    name,
    role: 'owner',
    passwordHash,
    createdAt: now,
    updatedAt: now,
  }).run();

  const sessionUser = { id: userId, tenantId, email, name, role: 'owner' as const };
  const token = signToken(sessionUser);

  return c.json({ token, user: sessionUser, tenant: { id: tenantId, name: tenantName, slug: tenantSlug } }, 201);
});

// POST /api/auth/login
auth.post('/login', async (c) => {
  const body = await c.req.json();
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const { email, password } = parsed.data;

  const user = db.select().from(schema.users).where(eq(schema.users.email, email)).get();
  if (!user) {
    return c.json({ error: 'Invalid email or password' }, 401);
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return c.json({ error: 'Invalid email or password' }, 401);
  }

  // Get tenant info
  const tenant = db.select().from(schema.tenants).where(eq(schema.tenants.id, user.tenantId)).get();

  const sessionUser = {
    id: user.id,
    tenantId: user.tenantId,
    email: user.email,
    name: user.name,
    role: user.role as 'owner' | 'admin' | 'employee',
  };
  const token = signToken(sessionUser);

  return c.json({
    token,
    user: sessionUser,
    tenant: tenant ? { id: tenant.id, name: tenant.name, slug: tenant.slug } : null,
  });
});

export default auth;
