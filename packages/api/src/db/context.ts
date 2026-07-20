import type { Context } from 'hono';
import { db, setTenantContext, schema } from './index';
import { eq, and } from 'drizzle-orm';
import type { PgTable, PgColumn } from 'drizzle-orm/pg-core';

export { schema };

/**
 * Returns a tenant-scoped database query context.
 * Today this returns the shared drizzle client, but the abstraction exists
 * so we can introduce per-tenant connection pools later.
 *
 * NEVER accept tenantId from request body/params — always from
 * an authenticated context (JWT).
 */
export function getDb(tenantId: string) {
  return { db, tenantId };
}

export interface TenantContext {
  db: typeof db;
  tenantId: string;
  userId: string;
  userRole: string;
}

/**
 * Extracts tenantId from the authenticated JWT context and returns
 * a tenant-scoped query context. Use this in all route handlers.
 *
 * Sets the PostgreSQL 'app.current_tenant_id' session variable so that
 * Row-Level Security policies automatically scope queries to the
 * authenticated user's tenant. RLS is the last line of defense — the
 * application still applies explicit tenant_id checks in every query.
 */
export async function createTenantContext(c: Context): Promise<TenantContext> {
  const user = c.get('user');
  if (!user || !user.tenantId) {
    throw new Error('No authenticated tenant context');
  }

  // Set the RLS session variable so all subsequent queries in this
  // connection are transparently scoped to the user's tenant.
  await setTenantContext(user.tenantId);

  return {
    db,
    tenantId: user.tenantId,
    userId: user.id,
    userRole: user.role,
  };
}

/**
 * Verify that a referenced entity belongs to the same tenant.
 * Call BEFORE any write that accepts a foreign key ID.
 *
 * @returns true if the record exists and belongs to the tenant
 */
export async function verifyTenantOwnership(
  table: PgTable<any>,
  idColumn: PgColumn<any>,
  tenantColumn: PgColumn<any>,
  id: string,
  tenantId: string,
): Promise<boolean> {
  if (!id) return true; // null/undefined foreign keys are OK

  const rows = await db
    .select({ id: idColumn })
    .from(table)
    .where(and(eq(idColumn, id), eq(tenantColumn, tenantId)))
    .limit(1);

  return rows.length > 0;
}
