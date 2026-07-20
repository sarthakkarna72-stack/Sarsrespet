import { pgTable, text, integer, timestamp, jsonb, uniqueIndex, index } from 'drizzle-orm/pg-core';

// ── Tenants ─────────────────────────────────────────────
export const tenants = pgTable('tenants', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  status: text('status', { enum: ['active', 'suspended'] }).notNull().default('active'),
  settings: jsonb('settings').default({}).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
}, (table) => ({
  slugIdx: uniqueIndex('tenants_slug_idx').on(table.slug),
}));

// ── Users ───────────────────────────────────────────────
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  email: text('email').notNull(),
  name: text('name').notNull(),
  role: text('role', { enum: ['owner', 'admin', 'employee'] }).notNull().default('employee'),
  status: text('status', { enum: ['active', 'suspended', 'deleted'] }).notNull().default('active'),
  passwordHash: text('password_hash').notNull(),
  tokenVersion: integer('token_version').notNull().default(1),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
}, (table) => ({
  tenantIdx: index('users_tenant_idx').on(table.tenantId),
  emailIdx: uniqueIndex('users_email_idx').on(table.email),
  tenantEmailIdx: index('users_tenant_email_idx').on(table.tenantId, table.email),
}));

// ── Customers ───────────────────────────────────────────
export const customers = pgTable('customers', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email').default(''),
  phone: text('phone').default(''),
  address: text('address').default(''),
  notes: text('notes').default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
}, (table) => ({
  tenantIdx: index('customers_tenant_idx').on(table.tenantId),
  emailIdx: index('customers_email_idx').on(table.email),
}));

// ── Leads ───────────────────────────────────────────────
export const leads = pgTable('leads', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  customerId: text('customer_id').references(() => customers.id),
  source: text('source', { enum: ['website', 'phone', 'referral', 'walk-in', 'social', 'email', 'other'] }).notNull().default('website'),
  status: text('status', { enum: ['new', 'qualified', 'contacted', 'converted', 'lost'] }).notNull().default('new'),
  priority: text('priority', { enum: ['low', 'medium', 'high'] }).notNull().default('medium'),
  notes: text('notes').default(''),
  assignedToId: text('assigned_to_id').references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
}, (table) => ({
  tenantIdx: index('leads_tenant_idx').on(table.tenantId),
  statusIdx: index('leads_status_idx').on(table.tenantId, table.status),
  assignedIdx: index('leads_assigned_idx').on(table.tenantId, table.assignedToId),
}));

// ── Jobs ────────────────────────────────────────────────
export const jobs = pgTable('jobs', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  customerId: text('customer_id').notNull().references(() => customers.id),
  title: text('title').notNull(),
  description: text('description').default(''),
  status: text('status', { enum: ['scheduled', 'inProgress', 'completed', 'cancelled'] }).notNull().default('scheduled'),
  scheduledAt: timestamp('scheduled_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  assignedToId: text('assigned_to_id').references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
}, (table) => ({
  tenantIdx: index('jobs_tenant_idx').on(table.tenantId),
  statusIdx: index('jobs_status_idx').on(table.tenantId, table.status),
  customerIdx: index('jobs_customer_idx').on(table.tenantId, table.customerId),
}));

// ── Estimates ───────────────────────────────────────────
export const estimates = pgTable('estimates', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  customerId: text('customer_id').notNull().references(() => customers.id),
  jobId: text('job_id').references(() => jobs.id),
  amount: integer('amount').notNull().default(0), // in cents
  status: text('status', { enum: ['draft', 'sent', 'accepted', 'declined'] }).notNull().default('draft'),
  lineItems: jsonb('line_items').default([]).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
}, (table) => ({
  tenantIdx: index('estimates_tenant_idx').on(table.tenantId),
  statusIdx: index('estimates_status_idx').on(table.tenantId, table.status),
}));

// ── Communications ──────────────────────────────────────
export const communications = pgTable('communications', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  customerId: text('customer_id').references(() => customers.id),
  leadId: text('lead_id').references(() => leads.id),
  type: text('type', { enum: ['email', 'sms', 'call', 'note'] }).notNull(),
  direction: text('direction', { enum: ['inbound', 'outbound'] }).notNull().default('outbound'),
  content: text('content').notNull().default(''),
  sentAt: timestamp('sent_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
}, (table) => ({
  tenantIdx: index('comms_tenant_idx').on(table.tenantId),
  customerIdx: index('comms_customer_idx').on(table.tenantId, table.customerId),
}));
