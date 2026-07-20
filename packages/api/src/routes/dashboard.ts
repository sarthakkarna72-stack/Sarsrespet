import { Hono } from 'hono';
import { schema } from '../db';
import { authMiddleware, getTenantId } from '../middleware/auth';
import { requireCapability } from '../middleware/authorize';
import { withTenantContext } from '../db/tenant';
import { eq, and, inArray, sql } from 'drizzle-orm';

const dashboard = new Hono();
dashboard.use('*', authMiddleware);

// GET /api/dashboard/stats
dashboard.get('/stats', requireCapability('dashboard', 'read'), async (c) => {
  const tenantId = getTenantId(c);

  return withTenantContext(tenantId, async (db) => {
    const leadCount = await db.$count(schema.leads, eq(schema.leads.tenantId, tenantId));

    const newLeads = await db.$count(schema.leads,
      and(eq(schema.leads.tenantId, tenantId), eq(schema.leads.status, 'new'))
    );

    const convertedLeads = await db.$count(schema.leads,
      and(eq(schema.leads.tenantId, tenantId), eq(schema.leads.status, 'converted'))
    );

    const jobCount = await db.$count(schema.jobs, eq(schema.jobs.tenantId, tenantId));

    const activeJobs = await db.$count(schema.jobs,
      and(
        eq(schema.jobs.tenantId, tenantId),
        inArray(schema.jobs.status, ['scheduled', 'inProgress'])
      )
    );

    const completedJobs = await db.$count(schema.jobs,
      and(eq(schema.jobs.tenantId, tenantId), eq(schema.jobs.status, 'completed'))
    );

    const customerCount = await db.$count(schema.customers, eq(schema.customers.tenantId, tenantId));

    const revenueResult = await db.select({
      sum: sql<number>`COALESCE(SUM(${schema.estimates.amount}), 0)`.mapWith(Number),
    }).from(schema.estimates).where(
      and(
        eq(schema.estimates.tenantId, tenantId),
        eq(schema.estimates.status, 'accepted')
      )
    );
    const totalRevenue = Number(revenueResult[0]?.sum ?? 0);

    return c.json({
      leads: { total: leadCount, new: newLeads, converted: convertedLeads },
      jobs: { total: jobCount, active: activeJobs, completed: completedJobs },
      customers: { total: customerCount },
      revenue: { totalCents: totalRevenue, totalDollars: Math.round(totalRevenue / 100) },
    });
  });
});

export default dashboard;
