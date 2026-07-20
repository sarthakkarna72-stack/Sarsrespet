/**
 * Seed script for FieldOS development database.
 *
 * WARNING: This script MUST NOT run in production.
 * It seeds sample data (tenants, users, customers, leads, jobs) for local dev.
 *
 * Usage: NODE_ENV=development bun run src/db/seed.ts
 *   (SYSTEM_DATABASE_URL must be set in the environment)
 */

import { eq } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import bcrypt from 'bcryptjs';
import { schema } from './index';
import { withSystemAccess } from './system-internal';

async function seed() {
  // Safety gate: refuse to run in production
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ Seed script cannot run in production. Set NODE_ENV=development.');
    process.exit(1);
  }

  console.log('🌱 Seeding development database...');

  const now = new Date();
  const passwordHash = await bcrypt.hash('password123', 10);

  await withSystemAccess(async (db) => {
    // ── Tenant 1: Acme Roofing ──────────────────────────
    const tenant1Id = uuid();
    const tenant1OwnerId = uuid();

    console.log('  Creating tenant: Acme Roofing');
    await db.insert(schema.tenants).values({
      id: tenant1Id,
      name: 'Acme Roofing',
      slug: 'acme-roofing',
      status: 'active',
      settings: { theme: 'blue', timezone: 'America/Chicago' },
      createdAt: now,
      updatedAt: now,
    }).onConflictDoNothing();

    await db.insert(schema.users).values({
      id: tenant1OwnerId,
      tenantId: tenant1Id,
      email: 'owner@acme-roofing.com',
      name: 'Bob Acme',
      role: 'owner',
      status: 'active',
      passwordHash,
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    }).onConflictDoNothing();

    // Admin user
    const admin1Id = uuid();
    await db.insert(schema.users).values({
      id: admin1Id,
      tenantId: tenant1Id,
      email: 'admin@acme-roofing.com',
      name: 'Alice Admin',
      role: 'admin',
      status: 'active',
      passwordHash,
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    }).onConflictDoNothing();

    // Employee
    const emp1Id = uuid();
    await db.insert(schema.users).values({
      id: emp1Id,
      tenantId: tenant1Id,
      email: 'tech@acme-roofing.com',
      name: 'Charlie Tech',
      role: 'employee',
      status: 'active',
      passwordHash,
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    }).onConflictDoNothing();

    // Customers for tenant 1
    const cust1Id = uuid();
    await db.insert(schema.customers).values({
      id: cust1Id, tenantId: tenant1Id,
      firstName: 'Jane', lastName: 'Doe',
      email: 'jane@example.com', phone: '555-0100',
      address: '123 Main St, Springfield, IL',
      notes: 'Needs roof inspection after storm',
      createdAt: now, updatedAt: now,
    }).onConflictDoNothing();

    const cust2Id = uuid();
    await db.insert(schema.customers).values({
      id: cust2Id, tenantId: tenant1Id,
      firstName: 'John', lastName: 'Smith',
      email: 'john@example.com', phone: '555-0200',
      address: '456 Oak Ave, Springfield, IL',
      notes: '',
      createdAt: now, updatedAt: now,
    }).onConflictDoNothing();

    // Leads
    await db.insert(schema.leads).values({
      id: uuid(), tenantId: tenant1Id,
      customerId: cust1Id,
      source: 'website', status: 'new', priority: 'high',
      notes: 'Roof leak, needs urgent fix',
      assignedToId: emp1Id,
      createdAt: new Date(Date.now() - 86400000 * 2), updatedAt: new Date(Date.now() - 86400000 * 2),
    }).onConflictDoNothing();

    await db.insert(schema.leads).values({
      id: uuid(), tenantId: tenant1Id,
      customerId: cust2Id,
      source: 'referral', status: 'qualified', priority: 'medium',
      notes: 'Looking for full roof replacement quote',
      assignedToId: null,
      createdAt: new Date(Date.now() - 86400000), updatedAt: new Date(Date.now() - 86400000),
    }).onConflictDoNothing();

    // Jobs
    await db.insert(schema.jobs).values({
      id: uuid(), tenantId: tenant1Id,
      customerId: cust1Id,
      title: 'Roof leak repair',
      description: 'Fix leak in north section',
      status: 'scheduled',
      scheduledAt: new Date(Date.now() + 86400000),
      assignedToId: emp1Id,
      createdAt: now, updatedAt: now,
    }).onConflictDoNothing();

    // ── Tenant 2: Green Lawn Care ───────────────────────
    const tenant2Id = uuid();
    const tenant2OwnerId = uuid();

    console.log('  Creating tenant: Green Lawn Care');
    await db.insert(schema.tenants).values({
      id: tenant2Id,
      name: 'Green Lawn Care',
      slug: 'green-lawn-care',
      status: 'active',
      settings: { theme: 'green', timezone: 'America/Denver' },
      createdAt: now,
      updatedAt: now,
    }).onConflictDoNothing();

    await db.insert(schema.users).values({
      id: tenant2OwnerId,
      tenantId: tenant2Id,
      email: 'owner@greenlawn.com',
      name: 'Diana Green',
      role: 'owner',
      status: 'active',
      passwordHash,
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    }).onConflictDoNothing();

    // Customer for tenant 2
    const cust3Id = uuid();
    await db.insert(schema.customers).values({
      id: cust3Id, tenantId: tenant2Id,
      firstName: 'Mike', lastName: 'Brown',
      email: 'mike@example.com', phone: '555-0300',
      address: '789 Pine Rd, Denver, CO',
      notes: 'Weekly lawn maintenance',
      createdAt: now, updatedAt: now,
    }).onConflictDoNothing();
  });

  console.log('✅ Seed complete!');
  console.log('');
  console.log('Test accounts (password: password123):');
  console.log('  Acme Roofing (slug: acme-roofing):');
  console.log('    owner@acme-roofing.com (owner)');
  console.log('    admin@acme-roofing.com  (admin)');
  console.log('    tech@acme-roofing.com   (employee)');
  console.log('  Green Lawn Care (slug: green-lawn-care):');
  console.log('    owner@greenlawn.com     (owner)');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
