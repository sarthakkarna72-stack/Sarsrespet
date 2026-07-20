import { Hono } from 'hono';
import { v4 as uuid } from 'uuid';
import { schema } from '../db';
import { authMiddleware, getTenantId } from '../middleware/auth';
import { requireCapability } from '../middleware/authorize';
import { withTenantContext } from '../db/tenant';
import { createCustomerSchema } from '@fieldos/shared';
import { eq, and, or, like } from 'drizzle-orm';

const customers = new Hono();
customers.use('*', authMiddleware);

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

// GET /api/customers
customers.get('/', requireCapability('customers', 'read'), async (c) => {
  const tenantId = getTenantId(c);
  const page = safeParseInt(c.req.query('page'), 1, 1, 10000);
  const limit = safeParseInt(c.req.query('limit'), 20, 1, 100);
  const search = c.req.query('search') || '';

  return withTenantContext(tenantId, async (db) => {
    let all;
    if (search) {
      const s = `%${search}%`;
      all = await db.select().from(schema.customers).where(
        and(
          eq(schema.customers.tenantId, tenantId),
          or(
            like(schema.customers.firstName, s),
            like(schema.customers.lastName, s),
            like(schema.customers.email, s),
            like(schema.customers.phone, s),
          )
        )
      );
    } else {
      all = await db.select().from(schema.customers).where(eq(schema.customers.tenantId, tenantId));
    }

    const total = all.length;
    const data = all
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice((page - 1) * limit, page * limit);

    return c.json({ data, total, page, limit, totalPages: Math.ceil(total / limit) });
  });
});

// POST /api/customers
customers.post('/', requireCapability('customers', 'create'), async (c) => {
  const tenantId = getTenantId(c);
  const body = await parseJsonBody(c);
  if (body === null) {
    return c.json({ error: 'Invalid JSON body', code: 'MALFORMED_JSON' }, 400);
  }

  const parsed = createCustomerSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', code: 'VALIDATION_ERROR', details: parsed.error.flatten() }, 400);
  }

  return withTenantContext(tenantId, async (db) => {
    const now = new Date();
    const id = uuid();

    await db.insert(schema.customers).values({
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
    });

    const result = await db.select().from(schema.customers).where(eq(schema.customers.id, id)).limit(1);
    return c.json(result[0], 201);
  });
});

export default customers;
