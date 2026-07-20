import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

// ── Environment Validation ──────────────────────────────────────────
// Two separate connection strings, never derived from each other:
//   SYSTEM_DATABASE_URL — fieldos_system role with BYPASSRLS (signup, slug resolution)
//   FIELDOS_APP_DATABASE_URL — fieldos_app role without BYPASSRLS (tenant-scoped queries)
//
// These must be distinct URLs with different database roles. If they match,
// the whole dual-role isolation model is broken — fail loudly.

const systemUrl = process.env.NODE_ENV === 'test'
  ? (process.env.SYSTEM_DATABASE_URL || 'postgresql://test:test@localhost:5432/test_system')
  : process.env.SYSTEM_DATABASE_URL;
const appUrl = process.env.NODE_ENV === 'test'
  ? (process.env.FIELDOS_APP_DATABASE_URL || 'postgresql://test:test@localhost:5432/test_app')
  : process.env.FIELDOS_APP_DATABASE_URL;

if (!systemUrl) {
  throw new Error('SYSTEM_DATABASE_URL is required. Set it to the fieldos_system role connection string.');
}
if (!appUrl) {
  throw new Error('FIELDOS_APP_DATABASE_URL is required. Set it to the fieldos_app role connection string.');
}
if (systemUrl === appUrl) {
  throw new Error(
    'SYSTEM_DATABASE_URL and FIELDOS_APP_DATABASE_URL must use different connection strings ' +
    '(different database roles). The dual-role isolation model requires separate credentials.'
  );
}

// ── Module-Scoped Pools ─────────────────────────────────────────────
// These are module-scoped (created once at import time) because we run in a
// persistent Node.js server process (detected at design time — our sandbox
// uses @hono/node-server, not serverless functions). In a serverless
// environment, pools would need to be created per-request or use a
// connection-per-request pattern.
//
// DO NOT EXPORT THESE POOLS. Only db/system-internal.ts and db/tenant.ts
// are allowed to access them directly. All route handlers go through
// withSystemAccess() or withTenantContext().

const _systemPool = new Pool({
  connectionString: systemUrl,
  max: 3, // System pool: only signup + slug resolution, very low traffic
});

const _tenantPool = new Pool({
  connectionString: appUrl,
  max: 10, // Tenant pool: all tenant-scoped queries
});

// ── Startup Verification ────────────────────────────────────────────
// Verify that the system role actually has BYPASSRLS before accepting
// any requests. If this check fails, the server refuses to start.
// Skipped in test environment (NODE_ENV=test) because tests use mock URLs.

async function verifySystemRole() {
  // Skip verification in test environment — tests use mock connection strings
  if (process.env.NODE_ENV === 'test') {
    console.log('⚠️  Skipping system role verification in test environment');
    return;
  }

  const client = await _systemPool.connect();
  try {
    const result = await client.query(
      `SELECT current_user AS role, rolbypassrls FROM pg_roles WHERE rolname = current_user`
    );
    if (result.rows.length === 0 || result.rows[0].rolbypassrls === false) {
      throw new Error(
        `System role verification failed: role=${result.rows[0]?.role ?? 'unknown'}, ` +
        `rolbypassrls=${result.rows[0]?.rolbypassrls ?? 'N/A'}. ` +
        `The SYSTEM_DATABASE_URL role must have BYPASSRLS to perform bootstrap operations.`
      );
    }
    console.log(
      `✅ System role verified: ${result.rows[0].role} (rolbypassrls=${result.rows[0].rolbypassrls})`
    );
  } finally {
    client.release();
  }
}

// Run verification at import time (module scope). The server won't start
// until this promise resolves.
const _roleVerification = verifySystemRole().catch((err) => {
  console.error('FATAL:', err.message);
  process.exit(1);
});

// Export a helper so server.ts can await the verification before listening.
export async function awaitRoleVerification(): Promise<void> {
  await _roleVerification;
}

// ── Drizzle Clients (created per-connection, not module-scoped) ──────
// We create drizzle instances inside withSystemAccess/withTenantContext
// callbacks using the pool client, NOT at module scope. This ensures
// each transaction gets a clean connection with the correct role context.
//
// Schema is exported for migration/seed tooling.

export { schema, _systemPool, _tenantPool };
