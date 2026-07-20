import { Hono } from 'hono';
import { db, schema } from '../db';
import { authMiddleware, getTenantId } from '../middleware/auth';
import { eq, sql } from 'drizzle-orm';

const dashboard = new Hono();
dashboard.use('*', authMiddleware);

// GET /api/dashboard/stats
dashboard.get('/stats', (c) => {
  const tenantId = getTenantId(c);

  const leadCount = db.select({ count: sql<number>`count(*)` }).from(schema.leads)
    .where(eq(schema.leads.tenantId, tenantId)).get()?.count ?? 0;

  const newLeads = db.select({ count: sql<number>`count(*)` }).from(schema.leads)
    .where(sql`${schema.leads.tenantId} = ${tenantId} AND ${schema.leads.status} = 'new'`).get()?.count ?? 0;

  const convertedLeads = db.select({ count: sql<number>`count(*)` }).from(schema.leads)
    .where(sql`${schema.leads.tenantId} = ${tenantId} AND ${schema.leads.status} = 'converted'`).get()?.count ?? 0;

  const jobCount = db.select({ count: sql<number>`count(*)` }).from(schema.jobs)
    .where(eq(schema.jobs.tenantId, tenantId)).get()?.count ?? 0;

  const activeJobs = db.select({ count: sql<number>`count(*)` }).from(schema.jobs)
    .where(sql`${schema.jobs.tenantId} = ${tenantId} AND ${schema.jobs.status} IN ('scheduled','inProgress')`).get()?.count ?? 0;

  const completedJobs = db.select({ count: sql<number>`count(*)` }).from(schema.jobs)
    .where(sql`${schema.jobs.tenantId} = ${tenantId} AND ${schema.jobs.status} = 'completed'`).get()?.count ?? 0;

  const customerCount = db.select({ count: sql<number>`count(*)` }).from(schema.customers)
    .where(eq(schema.customers.tenantId, tenantId)).get()?.count ?? 0;

  const totalRevenue = db.select({ sum: sql<number>`COALESCE(SUM(amount), 0)` }).from(schema.estimates)
    .where(sql`${schema.estimates.tenantId} = ${tenantId} AND ${schema.estimates.status} = 'accepted'`).get()?.sum ?? 0;

  return c.json({
    leads: { total: leadCount, new: newLeads, converted: convertedLeads },
    jobs: { total: jobCount, active: activeJobs, completed: completedJobs },
    customers: { total: customerCount },
    revenue: { totalCents: totalRevenue, totalDollars: Math.round(totalRevenue / 100) },
  });
});

export default dashboard;
