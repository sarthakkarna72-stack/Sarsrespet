import { Hono } from 'hono';
import { v4 as uuid } from 'uuid';
import { schema } from '../db';
import { authMiddleware } from '../middleware/auth';
import { requireCapability } from '../middleware/authorize';
import { createTenantContext, verifyTenantOwnership } from '../db/context';
import { createJobSchema } from '@fieldos/shared';
import { eq, and } from 'drizzle-orm';

const jobs = new Hono();
jobs.use('*', authMiddleware);

async function parseJsonBody(c: any) {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

function safeParseInt(val: string | undefined, fallback: number, min: number, max: number): number {
  if (!val) return fallback;
  const n = Number(val);
  if (!Number.isFinite(n) || n < min || n > max) return fallback;
  return Math.floor(n);
}

// GET /api/jobs
jobs.get('/', requireCapability('jobs', 'read'), async (c) => {
  const { db, tenantId } = await createTenantContext(c);
  const page = safeParseInt(c.req.query('page'), 1, 1, 10000);
  const limit = safeParseInt(c.req.query('limit'), 20, 1, 100);
  const status = c.req.query('status') || '';

  const conditions = [eq(schema.jobs.tenantId, tenantId)];
  if (status) conditions.push(eq(schema.jobs.status, status as any));

  const all = await db.select().from(schema.jobs).where(and(...conditions));
  const total = all.length;
  const data = all
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice((page - 1) * limit, page * limit);

  return c.json({ data, total, page, limit, totalPages: Math.ceil(total / limit) });
});

// POST /api/jobs
jobs.post('/', requireCapability('jobs', 'create'), async (c) => {
  const { db, tenantId } = await createTenantContext(c);
  const body = await parseJsonBody(c);
  if (body === null) {
    return c.json({ error: 'Invalid JSON body', code: 'MALFORMED_JSON' }, 400);
  }

  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', code: 'VALIDATION_ERROR', details: parsed.error.flatten() }, 400);
  }

  // Cross-tenant FK integrity: verify customerId belongs to same tenant
  const customerOwned = await verifyTenantOwnership(
    schema.customers, schema.customers.id, schema.customers.tenantId,
    parsed.data.customerId, tenantId
  );
  if (!customerOwned) {
    return c.json({ error: 'Customer not found or does not belong to your organization', code: 'OWNERSHIP_FAILED' }, 403);
  }

  // Cross-tenant FK integrity: verify assignedToId belongs to same tenant
  if (parsed.data.assignedToId) {
    const userOwned = await verifyTenantOwnership(
      schema.users, schema.users.id, schema.users.tenantId,
      parsed.data.assignedToId, tenantId
    );
    if (!userOwned) {
      return c.json({ error: 'User not found or does not belong to your organization', code: 'OWNERSHIP_FAILED' }, 403);
    }
  }

  const now = new Date();
  const id = uuid();

  await db.insert(schema.jobs).values({
    id,
    tenantId,
    customerId: parsed.data.customerId,
    title: parsed.data.title,
    description: parsed.data.description || '',
    status: parsed.data.status,
    scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
    assignedToId: parsed.data.assignedToId || null,
    createdAt: now,
    updatedAt: now,
  });

  const result = await db.select().from(schema.jobs).where(eq(schema.jobs.id, id)).limit(1);
  return c.json(result[0], 201);
});

export default jobs;
