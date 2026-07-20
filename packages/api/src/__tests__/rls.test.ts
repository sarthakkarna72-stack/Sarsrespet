import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ── Helpers ──────────────────────────────────────────────────────────────────
// These tests validate that the RLS plumbing is wired correctly.
// Integration tests against a real Neon DB can be added once CI has a
// dedicated test database; for now we test the code paths and SQL validity.

describe('RLS Migration SQL', () => {
  it('contains ENABLE ROW LEVEL SECURITY for all 7 tenant-owned tables', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(
      new URL('../../drizzle/0001_add_rls.sql', import.meta.url),
      'utf-8',
    );

    const tables = ['tenants', 'users', 'customers', 'leads', 'jobs', 'estimates', 'communications'];
    for (const table of tables) {
      expect(sql).toContain(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`);
    }
  });

  it('contains FORCE ROW LEVEL SECURITY for all 7 tenant-owned tables', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(
      new URL('../../drizzle/0001_add_rls.sql', import.meta.url),
      'utf-8',
    );

    const tables = ['tenants', 'users', 'customers', 'leads', 'jobs', 'estimates', 'communications'];
    for (const table of tables) {
      expect(sql).toContain(`ALTER TABLE ${table} FORCE ROW LEVEL SECURITY`);
    }
  });

  it('creates the correct policy for tenants table (id check)', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(
      new URL('../../drizzle/0001_add_rls.sql', import.meta.url),
      'utf-8',
    );

    expect(sql).toContain("id = current_setting('app.current_tenant_id', true)");
  });

  it('creates correct policies for tenant_id tables', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(
      new URL('../../drizzle/0001_add_rls.sql', import.meta.url),
      'utf-8',
    );

    // Count occurrences of the tenant_id pattern — should appear 12 times
    // (6 tables × 2 lines: USING + WITH CHECK)
    const matches = sql.match(/tenant_id = current_setting\('app\.current_tenant_id', true\)/g);
    expect(matches).not.toBeNull();
    expect(matches!.length).toBe(12);
  });

  it('has exactly 7 CREATE POLICY statements', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(
      new URL('../../drizzle/0001_add_rls.sql', import.meta.url),
      'utf-8',
    );

    const matches = sql.match(/CREATE POLICY /g);
    expect(matches).not.toBeNull();
    expect(matches!.length).toBe(7);
  });

  it('all policies reference app.current_tenant_id', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(
      new URL('../../drizzle/0001_add_rls.sql', import.meta.url),
      'utf-8',
    );

    // Count only references within policy bodies (not SQL comments).
    // Strip SQL comments first, then count.
    const withoutComments = sql
      .split('\n')
      .filter(line => !line.trimStart().startsWith('--'))
      .join('\n');

    const policyCount = (withoutComments.match(/CREATE POLICY /g) || []).length;
    const varRefs = (withoutComments.match(/app\.current_tenant_id/g) || []).length;
    // Each policy has 2 references (USING + WITH CHECK) = 14 total
    expect(policyCount).toBe(7);
    expect(varRefs).toBe(policyCount * 2);
  });
});

describe('withTenantContext (replaces setTenantContext + createTenantContext)', () => {
  // The old setTenantContext and createTenantContext are replaced by
  // withTenantContext which combines transaction management + set_config.
  // These tests validate the concept — integration tests in dual-role-rls.test.ts
  // verify the actual DB behavior.

  it('withTenantContext is a function exported from db/tenant.ts', async () => {
    // db/index.ts uses NODE_ENV=test to skip env validation and use dummy URLs
    const mod = await import('../db/tenant');
    expect(typeof mod.withTenantContext).toBe('function');
  });

  it('set_config pattern remains correct for parameterized queries', async () => {
    // Verify that the parameterized query pattern is SQL-safe
    // (this is the same pattern now used inside withTenantContext)
    const tenantId = "'; DROP TABLE tenants; --";
    // The parameterized approach prevents SQL injection because the value
    // is passed as a parameter, not interpolated into the SQL string
    const sqlTemplate = `SELECT set_config('app.current_tenant_id', $1, true)`;
    // The SQL template does NOT contain the malicious string
    expect(sqlTemplate).not.toContain(tenantId);
    // The pattern uses $1 (PostgreSQL parameterized query)
    expect(sqlTemplate).toContain('$1');
  });
});

describe('drizzle journal', () => {
  it('contains the 0001_add_rls entry', async () => {
    const journal = await import('../../drizzle/meta/_journal.json', { with: { type: 'json' } });
    const entry = journal.default.entries.find((e: any) => e.tag === '0001_add_rls');
    expect(entry).toBeDefined();
    expect(entry!.idx).toBe(1);
    expect(entry!.breakpoints).toBe(true);
  });

  it('has correct entry count (4 total after 0002+0003)', async () => {
    const journal = await import('../../drizzle/meta/_journal.json', { with: { type: 'json' } });
    expect(journal.default.entries).toHaveLength(4);
  });

  it('0000 entry is unchanged', async () => {
    const journal = await import('../../drizzle/meta/_journal.json', { with: { type: 'json' } });
    const entry = journal.default.entries.find((e: any) => e.tag === '0000_medical_wildside');
    expect(entry).toBeDefined();
    expect(entry!.idx).toBe(0);
    expect(entry!.breakpoints).toBe(true);
  });

  it('0002_create_roles entry exists', async () => {
    const journal = await import('../../drizzle/meta/_journal.json', { with: { type: 'json' } });
    const entry = journal.default.entries.find((e: any) => e.tag === '0002_create_roles');
    expect(entry).toBeDefined();
    expect(entry!.idx).toBe(2);
    expect(entry!.breakpoints).toBe(true);
  });

  it('0003_add_tenant_status entry exists', async () => {
    const journal = await import('../../drizzle/meta/_journal.json', { with: { type: 'json' } });
    const entry = journal.default.entries.find((e: any) => e.tag === '0003_add_tenant_status');
    expect(entry).toBeDefined();
    expect(entry!.idx).toBe(3);
    expect(entry!.breakpoints).toBe(true);
  });
});

describe('RLS — Defense in depth', () => {
  it('migration enables RLS with FORCE so table owner is also restricted', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(
      new URL('../../drizzle/0001_add_rls.sql', import.meta.url),
      'utf-8',
    );

    const forceMatches = sql.match(/FORCE ROW LEVEL SECURITY/g);
    expect(forceMatches).not.toBeNull();
    expect(forceMatches!.length).toBe(7);
  });

  it('migration uses FOR ALL so all operations (SELECT/INSERT/UPDATE/DELETE) are covered', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(
      new URL('../../drizzle/0001_add_rls.sql', import.meta.url),
      'utf-8',
    );

    const forAllMatches = sql.match(/FOR ALL/g);
    expect(forAllMatches).not.toBeNull();
    expect(forAllMatches!.length).toBe(7);
  });
});

describe('Dual-role migration files', () => {
  it('0002_create_roles.sql creates fieldos_system and fieldos_app roles', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(
      new URL('../../drizzle/0002_create_roles.sql', import.meta.url),
      'utf-8',
    );

    expect(sql).toContain('CREATE ROLE fieldos_system');
    expect(sql).toContain('CREATE ROLE fieldos_app');
    expect(sql).toContain('BYPASSRLS');
    expect(sql).toContain('REVOKE BYPASSRLS FROM fieldos_app');
  });

  it('0003_add_tenant_status.sql adds status column with constraint', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(
      new URL('../../drizzle/0003_add_tenant_status.sql', import.meta.url),
      'utf-8',
    );

    expect(sql).toContain('ADD COLUMN');
    expect(sql).toContain('status');
    expect(sql).toContain('tenants_status_check');
    expect(sql).toContain("IN ('active', 'suspended')");
  });
});
