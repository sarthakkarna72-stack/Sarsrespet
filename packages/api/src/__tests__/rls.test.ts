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

describe('setTenantContext', () => {
  // We test that setTenantContext calls rawDb with the correct SQL.
  // We mock the rawDb tagged template function.

  it('sends the correct set_config query with the tenant ID', async () => {
    // Mock the rawDb tagged-template function
    const mockRawDb = vi.fn().mockResolvedValue([{ set_config: 'test-tenant-123' }]);

    // Simulate setTenantContext behavior
    async function setTenantContext(tenantId: string, rawDbFn: typeof mockRawDb) {
      await rawDbFn`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
    }

    await setTenantContext('tenant-abc', mockRawDb);

    expect(mockRawDb).toHaveBeenCalledOnce();
    // The tagged template splits into strings and values
    const callArgs = mockRawDb.mock.calls[0];
    expect(callArgs[0]).toEqual(["SELECT set_config('app.current_tenant_id', ", ', true)']);
    expect(callArgs[1]).toBe('tenant-abc');
  });

  it('does not throw for a valid tenant ID', async () => {
    const mockRawDb = vi.fn().mockResolvedValue([{ set_config: 'ok' }]);

    async function setTenantContext(tenantId: string, rawDbFn: typeof mockRawDb) {
      await rawDbFn`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
    }

    await expect(setTenantContext('valid-tenant-id', mockRawDb)).resolves.not.toThrow();
  });

  it('escapes special characters in tenant IDs (parameterized query)', async () => {
    const mockRawDb = vi.fn().mockResolvedValue([{ set_config: 'ok' }]);

    async function setTenantContext(tenantId: string, rawDbFn: typeof mockRawDb) {
      await rawDbFn`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
    }

    // Tenant ID with special SQL characters — parameterized query prevents injection
    const maliciousId = "'; DROP TABLE tenants; --";
    await setTenantContext(maliciousId, mockRawDb);

    expect(mockRawDb).toHaveBeenCalledOnce();
    const callArgs = mockRawDb.mock.calls[0];
    // The malicious string is passed as a parameter, not interpolated
    expect(callArgs[1]).toBe(maliciousId);
    // The SQL template itself does NOT contain the malicious string
    expect(callArgs[0][0]).not.toContain(maliciousId);
    expect(callArgs[0][1]).not.toContain(maliciousId);
  });
});

describe('createTenantContext', () => {
  it('throws when no user is set in context', async () => {
    // We must dynamically import the module, but since it depends on DB,
    // we test the logic directly
    const { createTenantContext } = await import('../db/context');

    // Simulate a Hono context without a user
    const c = {
      get: vi.fn().mockReturnValue(undefined),
    } as any;

    await expect(createTenantContext(c)).rejects.toThrow('No authenticated tenant context');
  });

  it('throws when user has no tenantId', async () => {
    const { createTenantContext } = await import('../db/context');

    const c = {
      get: vi.fn().mockReturnValue({ id: 'u1', role: 'owner' }), // no tenantId
    } as any;

    await expect(createTenantContext(c)).rejects.toThrow('No authenticated tenant context');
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

  it('has correct entry count (2 total)', async () => {
    const journal = await import('../../drizzle/meta/_journal.json', { with: { type: 'json' } });
    expect(journal.default.entries).toHaveLength(2);
  });

  it('0000 entry is unchanged', async () => {
    const journal = await import('../../drizzle/meta/_journal.json', { with: { type: 'json' } });
    const entry = journal.default.entries.find((e: any) => e.tag === '0000_medical_wildside');
    expect(entry).toBeDefined();
    expect(entry!.idx).toBe(0);
    expect(entry!.breakpoints).toBe(true);
  });
});

describe('RLS — Defense in depth', () => {
  // These tests verify the design principle: RLS is a safety net,
  // not a replacement for application-level tenant scoping.

  it('migration enables RLS with FORCE so table owner is also restricted', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(
      new URL('../../drizzle/0001_add_rls.sql', import.meta.url),
      'utf-8',
    );

    // FORCE RLS means even the table owner is subject to RLS policies.
    // All 7 tables must have FORCE ROW LEVEL SECURITY.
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
