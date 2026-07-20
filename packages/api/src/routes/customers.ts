import { Hono } from 'hono';
import { v4 as uuid } from 'uuid';
import { db, schema } from '../db';
import { authMiddleware, getTenantId } from '../middleware/auth';
import { createCustomerSchema } from '@fieldos/shared';
import { eq, like, and, sql } from 'drizzle-orm';

const customers = new Hono();
customers.use('*', authMiddleware);

// GET /api/customers — list (paginated, searchable)
customers.get('/', (c) => {
  const tenantId = getTenantId(c);
  const page = Math.max(1, parseInt(c.req.query('page') || '1'));
  const limit = Math.min(100, Math.max(1, parseInt(c.req.query('limit') || '20')));
  const search = c.req.query('search') || '';

  let query = db.select().from(schema.customers).where(eq(schema.customers.tenantId, tenantId));

  if (search) {
    const s = `%${search}%`;
    query = db.select().from(schema.customers).where(
      and(
        eq(schema.customers.tenantId, tenantId),
        sql`(${schema.customers.firstName} LIKE ${s} OR ${schema.customers.lastName} LIKE ${s} OR ${schema.customers.email} LIKE ${s} OR ${schema.customers.phone} LIKE ${s})`
      )
    );
  }

  const total = (query.all()).length;
  const data = query
    .orderBy(sql`${schema.customers.createdAt} DESC`)
    .limit(limit)
    .offset((page - 1) * limit)
    .all();

  return c.json({
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  });
});

// POST /api/customers — create
customers.post('/', async (c) => {
  const tenantId = getTenantId(c);
  const body = await c.req.json();
  const parsed = createCustomerSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const now = new Date().toISOString();
  const id = uuid();

  db.insert(schema.customers).values({
    id,
    tenantId,
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    email: parsed.data.email || '',
    phone: parsed.data.phone || '',
    address: parsed.data.address || '',
    notes: parsed.data.notes || '',
    createdAt: now,
    updatedAt: now,
  }).run();

  const customer = db.select().from(schema.customers).where(eq(schema.customers.id, id)).get();
  return c.json(customer, 201);
});

export default customers;
