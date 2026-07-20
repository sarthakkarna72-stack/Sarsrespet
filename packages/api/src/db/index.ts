import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

// DATABASE_URL must be set in the environment (sourced via /etc/profile or process.env)
// It is a pooled Neon PostgreSQL connection string.
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is required. Source /etc/profile or set it in your environment.');
}

const sql = neon(databaseUrl);
export const db = drizzle(sql, { schema });
export const rawDb = sql;
export { schema };

// ── RLS Tenant Context ──────────────────────────────────────
// Sets the PostgreSQL session variable that RLS policies use to
// scope queries to a single tenant. Call this BEFORE every request
// that touches tenant-owned tables (i.e., every authenticated route).
//
// Uses set_config(..., true) so the variable is local to this
// connection/session and does not leak across requests.
export async function setTenantContext(tenantId: string): Promise<void> {
  await rawDb`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
}
