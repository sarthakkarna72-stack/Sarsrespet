import { Hono } from 'hono';
import { v4 as uuid } from 'uuid';
import { schema } from '../db';
import { authMiddleware } from '../middleware/auth';
import { requireCapability } from '../middleware/authorize';
import { createTenantContext, verifyTenantOwnership } from '../db/context';
import { createLeadSchema, updateLeadSchema } from '@fieldos/shared';
import { eq, and } from 'drizzle-orm';

const leads = new Hono();
leads.use('*', authMiddleware);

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

// GET /api/leads
leads.get('/', requireCapability('leads', 'read'), async (c) => {
  const { db, tenantId } = await createTenantContext(c);
  const page = safeParseInt(c.req.query('page'), 1, 1, 10000);
  const limit = safeParseInt(c.req.query('limit'), 20, 1, 100);
  const status = c.req.query('status') || '';
  const priority = c.req.query('priority') || '';

  const conditions = [eq(schema.leads.tenantId, tenantId)];
  if (status) conditions.push(eq(schema.leads.status, status as any));
  if (priority) conditions.push(eq(schema.leads.priority, priority as any));

  const all = await db.select().from(schema.leads).where(and(...conditions));
  const total = all.length;
  const data = all
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice((page - 1) * limit, page * limit);

  return c.json({ data, total, page, limit, totalPages: Math.ceil(total / limit) });
});

// POST /api/leads
leads.post('/', requireCapability('leads', 'create'), async (c) => {
  const { db, tenantId } = await createTenantContext(c);
  const body = await parseJsonBody(c);
  if (body === null) {
    return c.json({ error: 'Invalid JSON body', code: 'MALFORMED_JSON' }, 400);
  }

  const parsed = createLeadSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', code: 'VALIDATION_ERROR', details: parsed.error.flatten() }, 400);
  }

  // Cross-tenant FK integrity checks
  if (parsed.data.customerId) {
    const owned = await verifyTenantOwnership(
      schema.customers, schema.customers.id, schema.customers.tenantId,
      parsed.data.customerId, tenantId
    );
    if (!owned) {
      return c.json({ error: 'Customer not found or does not belong to your organization', code: 'OWNERSHIP_FAILED' }, 403);
    }
  }

  if (parsed.data.assignedToId) {
    const owned = await verifyTenantOwnership(
      schema.users, schema.users.id, schema.users.tenantId,
      parsed.data.assignedToId, tenantId
    );
    if (!owned) {
      return c.json({ error: 'User not found or does not belong to your organization', code: 'OWNERSHIP_FAILED' }, 403);
    }
  }

  const now = new Date();
  const id = uuid();

  await db.insert(schema.leads).values({
    id,
    tenantId,
    customerId: parsed.data.customerId || null,
    source: parsed.data.source,
    status: parsed.data.status,
    priority: parsed.data.priority,
    notes: parsed.data.notes || '',
    assignedToId: parsed.data.assignedToId || null,
    createdAt: now,
    updatedAt: now,
  });

  const result = await db.select().from(schema.leads).where(eq(schema.leads.id, id)).limit(1);
  return c.json(result[0], 201);
});

// PATCH /api/leads/:id
leads.patch('/:id', requireCapability('leads', 'update'), async (c) => {
  const { db, tenantId } = await createTenantContext(c);
  const id = c.req.param('id');
  if (!id) {
    return c.json({ error: 'Lead ID is required', code: 'INVALID_PARAM' }, 400);
  }
  const body = await parseJsonBody(c);
  if (body === null) {
    return c.json({ error: 'Invalid JSON body', code: 'MALFORMED_JSON' }, 400);
  }

  const parsed = updateLeadSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', code: 'VALIDATION_ERROR', details: parsed.error.flatten() }, 400);
  }

  // Verify lead belongs to tenant
  const existing = await db.select().from(schema.leads).where(
    and(eq(schema.leads.id, id), eq(schema.leads.tenantId, tenantId))
  ).limit(1);

  if (!existing.length) {
    return c.json({ error: 'Lead not found', code: 'NOT_FOUND' }, 404);
  }

  // Cross-tenant FK integrity: verify assignedToId belongs to same tenant
  if (parsed.data.assignedToId) {
    const owned = await verifyTenantOwnership(
      schema.users, schema.users.id, schema.users.tenantId,
      parsed.data.assignedToId, tenantId
    );
    if (!owned) {
      return c.json({ error: 'User not found or does not belong to your organization', code: 'OWNERSHIP_FAILED' }, 403);
    }
  }

  const updates: Record<string, any> = { updatedAt: new Date() };
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.priority !== undefined) updates.priority = parsed.data.priority;
  if (parsed.data.assignedToId !== undefined) updates.assignedToId = parsed.data.assignedToId;
  if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes;

  await db.update(schema.leads).set(updates).where(eq(schema.leads.id, id));

  const result = await db.select().from(schema.leads).where(eq(schema.leads.id, id)).limit(1);
  return c.json(result[0]);
});

export default leads;
