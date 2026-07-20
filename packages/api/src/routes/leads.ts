import { Hono } from 'hono';
import { v4 as uuid } from 'uuid';
import { db, schema } from '../db';
import { authMiddleware, getTenantId } from '../middleware/auth';
import { createLeadSchema, updateLeadSchema } from '@fieldos/shared';
import { eq, and, sql } from 'drizzle-orm';

const leads = new Hono();
leads.use('*', authMiddleware);

// GET /api/leads — list (paginated, filterable by status)
leads.get('/', (c) => {
  const tenantId = getTenantId(c);
  const page = Math.max(1, parseInt(c.req.query('page') || '1'));
  const limit = Math.min(100, Math.max(1, parseInt(c.req.query('limit') || '20')));
  const status = c.req.query('status') || '';
  const priority = c.req.query('priority') || '';

  let conditions = eq(schema.leads.tenantId, tenantId);

  if (status) {
    conditions = and(conditions, eq(schema.leads.status, status as any)) as any;
  }
  if (priority) {
    conditions = and(conditions, eq(schema.leads.priority, priority as any)) as any;
  }

  const query = db.select().from(schema.leads).where(conditions);
  const total = query.all().length;
  const data = query
    .orderBy(sql`${schema.leads.createdAt} DESC`)
    .limit(limit)
    .offset((page - 1) * limit)
    .all();

  return c.json({ data, total, page, limit, totalPages: Math.ceil(total / limit) });
});

// POST /api/leads — create
leads.post('/', async (c) => {
  const tenantId = getTenantId(c);
  const body = await c.req.json();
  const parsed = createLeadSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const now = new Date().toISOString();
  const id = uuid();

  db.insert(schema.leads).values({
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
  }).run();

  const lead = db.select().from(schema.leads).where(eq(schema.leads.id, id)).get();
  return c.json(lead, 201);
});

// PATCH /api/leads/:id — update status/priority/assignee
leads.patch('/:id', async (c) => {
  const tenantId = getTenantId(c);
  const id = c.req.param('id');
  const body = await c.req.json();
  const parsed = updateLeadSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  // Verify lead belongs to tenant
  const existing = db.select().from(schema.leads).where(
    and(eq(schema.leads.id, id), eq(schema.leads.tenantId, tenantId))
  ).get();

  if (!existing) {
    return c.json({ error: 'Lead not found' }, 404);
  }

  const updates: Record<string, any> = { updatedAt: new Date().toISOString() };
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.priority !== undefined) updates.priority = parsed.data.priority;
  if (parsed.data.assignedToId !== undefined) updates.assignedToId = parsed.data.assignedToId;
  if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes;

  db.update(schema.leads).set(updates).where(eq(schema.leads.id, id)).run();

  const lead = db.select().from(schema.leads).where(eq(schema.leads.id, id)).get();
  return c.json(lead);
});

export default leads;
