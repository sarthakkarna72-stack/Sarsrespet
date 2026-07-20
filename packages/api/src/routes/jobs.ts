import { Hono } from 'hono';
import { v4 as uuid } from 'uuid';
import { db, schema } from '../db';
import { authMiddleware, getTenantId } from '../middleware/auth';
import { createJobSchema } from '@fieldos/shared';
import { eq, and, sql } from 'drizzle-orm';

const jobs = new Hono();
jobs.use('*', authMiddleware);

// GET /api/jobs — list (paginated, filterable by status)
jobs.get('/', (c) => {
  const tenantId = getTenantId(c);
  const page = Math.max(1, parseInt(c.req.query('page') || '1'));
  const limit = Math.min(100, Math.max(1, parseInt(c.req.query('limit') || '20')));
  const status = c.req.query('status') || '';

  let conditions = eq(schema.jobs.tenantId, tenantId);
  if (status) {
    conditions = and(conditions, eq(schema.jobs.status, status as any)) as any;
  }

  const query = db.select().from(schema.jobs).where(conditions);
  const total = query.all().length;
  const data = query
    .orderBy(sql`${schema.jobs.createdAt} DESC`)
    .limit(limit)
    .offset((page - 1) * limit)
    .all();

  return c.json({ data, total, page, limit, totalPages: Math.ceil(total / limit) });
});

// POST /api/jobs — create
jobs.post('/', async (c) => {
  const tenantId = getTenantId(c);
  const body = await c.req.json();
  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const now = new Date().toISOString();
  const id = uuid();

  db.insert(schema.jobs).values({
    id,
    tenantId,
    customerId: parsed.data.customerId,
    title: parsed.data.title,
    description: parsed.data.description || '',
    status: parsed.data.status,
    scheduledAt: parsed.data.scheduledAt || null,
    assignedToId: parsed.data.assignedToId || null,
    createdAt: now,
    updatedAt: now,
  }).run();

  const job = db.select().from(schema.jobs).where(eq(schema.jobs.id, id)).get();
  return c.json(job, 201);
});

export default jobs;
