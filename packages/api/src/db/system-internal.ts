/**
 * db/system-internal.ts — System-Level Database Access
 *
 * THIS IS THE ONLY FILE that imports _systemPool from db/index.ts.
 * It exports exactly two functions:
 *   1. withSystemAccess<T>(fn) — narrow, transaction-scoped BYPASSRLS access
 *   2. resolveTenantIdBySlug(slug) — slug → { tenantId, status } lookup
 *
 * DO NOT import this file from business routes (customers, leads, jobs, dashboard).
 * Only routes/auth.ts (signup + login slug resolution) and db/seed.ts may import this.
 *
 * All system access goes through a transaction (BEGIN/COMMIT/ROLLBACK) on a
 * borrowed pool client. The client is always released back to the pool.
 */

import { PoolClient } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { _systemPool, schema } from './index';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

type SystemDb = NodePgDatabase<typeof schema>;

/**
 * withSystemAccess — narrow, transaction-scoped BYPASSRLS access.
 *
 * Borrows a client from the system pool, begins a transaction, creates
 * a drizzle instance bound to that client, and calls fn(db). On success,
 * commits the transaction. On failure, rolls back. Always releases the
 * client back to the pool.
 *
 * The system role has BYPASSRLS, so queries inside fn(db) see ALL rows
 * across ALL tenants. Use this ONLY for signup and slug resolution.
 *
 * NEVER export the raw client or pool.
 */
export async function withSystemAccess<T>(
  fn: (db: SystemDb) => Promise<T>
): Promise<T> {
  const client: PoolClient = await _systemPool.connect();
  try {
    await client.query('BEGIN');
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

/**
 * resolveTenantIdBySlug — look up a tenant by its URL slug.
 *
 * Uses the system pool (BYPASSRLS) so we can query the tenants table
 * before knowing which tenant the user belongs to. Returns null if no
 * matching tenant exists OR if the tenant is suspended (prevents
 * enumeration of valid-but-suspended slugs).
 *
 * @returns { tenantId: string; status: string } | null
 */
export async function resolveTenantIdBySlug(
  slug: string
): Promise<{ tenantId: string; status: string } | null> {
  const client: PoolClient = await _systemPool.connect();
  try {
    const result = await client.query(
      `SELECT id, status FROM tenants WHERE slug = $1 LIMIT 1`,
      [slug]
    );
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    // Suspended tenants return null — same as unknown slugs,
    // preventing tenant enumeration.
    if (row.status === 'suspended') return null;
    return { tenantId: row.id, status: row.status };
  } finally {
    client.release();
  }
}
