import { Hono } from 'hono';
import { v4 as uuid } from 'uuid';
import { schema } from '../db';
import { authMiddleware, getTenantId } from '../middleware/auth';
import { requireCapability } from '../middleware/authorize';
import { withTenantContext, type TenantDb } from '../db/tenant';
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

async function verifyTenantOwnership(
  db: TenantDb,
  table: any,
  idColumn: any,
  tenantColumn: any,
  id: string,
  tenantId: string,
): Promise<boolean> {
  if (!id) return true;
  const rows = await db
    .select({ id: idColumn })
    .from(table)
    .where(and(eq(idColumn, id), eq(tenantColumn, tenantId)))
    .limit(1);
  return rows.length > 0;
}

// GET /api/jobs
jobs.get('/', requireCapability('jobs', 'read'), async (c) => {
  const tenantId = getTenantId(c);
  const page = safeParseInt(c.req.query('page'), 1, 1, 10000);
  const limit = safeParseInt(c.req.query('limit'), 20, 1, 100);
  const status = c.req.query('status') || '';

  return withTenantContext(tenantId, async (db) => {
    const conditions = [eq(schema.jobs.tenantId, tenantId)];
    if (status) conditions.push(eq(schema.jobs.status, status as any));

    const all = await db.select().from(schema.jobs).where(and(...conditions));
    const total = all.length;
    const data = all
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice((page - 1) * limit, page * limit);

    return c.json({ data, total, page, limit, totalPages: Math.ceil(total / limit) });
  });
});

// POST /api/jobs
jobs.post('/', requireCapability('jobs', 'create'), async (c) => {
  const tenantId = getTenantId(c);
  const body = await parseJsonBody(c);
  if (body === null) {
    return c.json({ error: 'Invalid JSON body', code: 'MALFORMED_JSON' }, 400);
  }

  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', code: 'VALIDATION_ERROR', details: parsed.error.flatten() }, 400);
  }

  return withTenantContext(tenantId, async (db) => {
    // Cross-tenant FK integrity: verify customerId belongs to same tenant
    const customerOwned = await verifyTenantOwnership(
      db, schema.customers, schema.customers.id, schema.customers.tenantId,
      parsed.data.customerId, tenantId
    );
    if (!customerOwned) {
      throw { status: 403, body: { error: 'Customer not found or does not belong to your organization', code: 'OWNERSHIP_FAILED' } };
    }

    // Cross-tenant FK integrity: verify assignedToId belongs to same tenant
    if (parsed.data.assignedToId) {
      const userOwned = await verifyTenantOwnership(
        db, schema.users, schema.users.id, schema.users.tenantId,
        parsed.data.assignedToId, tenantId
      );
      if (!userOwned) {
        throw { status: 403, body: { error: 'User not found or does not belong to your organization', code: 'OWNERSHIP_FAILED' } };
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
  }).catch((err: any) => {
    if (err.status && err.body) {
      return c.json(err.body, err.status);
    }
    throw err;
  });
});

export default jobs;
