/**
 * db/tenant.ts — Tenant-Scoped Database Access
 *
 * THIS IS THE ONLY FILE that imports _tenantPool from db/index.ts.
 * It exports exactly one function:
 *   1. withTenantContext<T>(tenantId, fn) — transaction-scoped, RLS-enforced
 *
 * All business routes (customers, leads, jobs, dashboard) use this function.
 * The middleware auth.ts also uses it for user liveness checks.
 *
 * The app role does NOT have BYPASSRLS. FORCE RLS is enabled on all
 * tenant-owned tables, so queries inside fn(db) are automatically scoped
 * to the tenant whose ID is stored in app.current_tenant_id.
 *
 * RLS fail-closed behavior: when app.current_tenant_id is missing (not set),
 * the RLS policies return 0 rows (fail-closed, silent). This is by design —
 * the current_setting(..., true) call in the policy returns NULL when the
 * variable is unset, and the equality check fails, producing zero rows.
 * No data leak, no noisy error.
 */

import { PoolClient } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { _tenantPool, schema } from './index';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

type TenantDb = NodePgDatabase<typeof schema>;

/**
 * withTenantContext — transaction-scoped, FORCE RLS‑enforced tenant access.
 *
 * 1. Borrows a client from the tenant (app role) pool
 * 2. Begins a transaction
 * 3. Sets app.current_tenant_id to the given tenantId via set_config(..., true)
 *    so the variable is local to this transaction/session
 * 4. Creates a drizzle instance bound to this client
 * 5. Calls fn(db) — all queries inside are RLS-scoped to this tenant
 * 6. On success: COMMIT; on failure: ROLLBACK
 * 7. Always releases the client back to the pool
 *
 * FORCE RLS is active, so even if application code forgets a WHERE clause,
 * the database layer prevents cross-tenant data access.
 *
 * NEVER export the raw client or pool.
 */
export async function withTenantContext<T>(
  tenantId: string,
  fn: (db: TenantDb) => Promise<T>
): Promise<T> {
  const client: PoolClient = await _tenantPool.connect();
  try {
    await client.query('BEGIN');
    // Set the tenant context for RLS. The 'true' argument makes it
    // transaction-local (session-level but scoped to this connection).
    await client.query(
      `SELECT set_config('app.current_tenant_id', $1, true)`,
      [tenantId]
    );
    const db = drizzle(client, { schema });
    const result = await fn(db);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export type { TenantDb };
