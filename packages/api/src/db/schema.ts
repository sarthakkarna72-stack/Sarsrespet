import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

// ── Tenants ─────────────────────────────────────────────
export const tenants = sqliteTable('tenants', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  settings: text('settings').default('{}'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// ── Users ───────────────────────────────────────────────
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  email: text('email').notNull(),
  name: text('name').notNull(),
  role: text('role', { enum: ['owner', 'admin', 'employee'] }).notNull().default('employee'),
  passwordHash: text('password_hash').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
}, (table) => ({
  tenantIdx: index('users_tenant_idx').on(table.tenantId),
  emailIdx: index('users_email_idx').on(table.email),
  tenantEmailIdx: index('users_tenant_email_idx').on(table.tenantId, table.email),
}));

// ── Customers ───────────────────────────────────────────
export const customers = sqliteTable('customers', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email').default(''),
  phone: text('phone').default(''),
  address: text('address').default(''),
  notes: text('notes').default(''),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
}, (table) => ({
  tenantIdx: index('customers_tenant_idx').on(table.tenantId),
  emailIdx: index('customers_email_idx').on(table.email),
}));

// ── Leads ───────────────────────────────────────────────
export const leads = sqliteTable('leads', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  customerId: text('customer_id').references(() => customers.id),
  source: text('source', { enum: ['website', 'phone', 'referral', 'walk-in', 'social', 'email', 'other'] }).notNull().default('website'),
  status: text('status', { enum: ['new', 'qualified', 'contacted', 'converted', 'lost'] }).notNull().default('new'),
  priority: text('priority', { enum: ['low', 'medium', 'high'] }).notNull().default('medium'),
  notes: text('notes').default(''),
  assignedToId: text('assigned_to_id').references(() => users.id),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
}, (table) => ({
  tenantIdx: index('leads_tenant_idx').on(table.tenantId),
  statusIdx: index('leads_status_idx').on(table.tenantId, table.status),
  assignedIdx: index('leads_assigned_idx').on(table.tenantId, table.assignedToId),
}));

// ── Jobs ────────────────────────────────────────────────
export const jobs = sqliteTable('jobs', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  customerId: text('customer_id').notNull().references(() => customers.id),
  title: text('title').notNull(),
  description: text('description').default(''),
  status: text('status', { enum: ['scheduled', 'inProgress', 'completed', 'cancelled'] }).notNull().default('scheduled'),
  scheduledAt: text('scheduled_at'),
  completedAt: text('completed_at'),
  assignedToId: text('assigned_to_id').references(() => users.id),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
}, (table) => ({
  tenantIdx: index('jobs_tenant_idx').on(table.tenantId),
  statusIdx: index('jobs_status_idx').on(table.tenantId, table.status),
  customerIdx: index('jobs_customer_idx').on(table.tenantId, table.customerId),
}));

// ── Estimates ───────────────────────────────────────────
export const estimates = sqliteTable('estimates', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  customerId: text('customer_id').notNull().references(() => customers.id),
  jobId: text('job_id').references(() => jobs.id),
  amount: integer('amount').notNull().default(0), // in cents
  status: text('status', { enum: ['draft', 'sent', 'accepted', 'declined'] }).notNull().default('draft'),
  lineItems: text('line_items').default('[]'), // JSON
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
}, (table) => ({
  tenantIdx: index('estimates_tenant_idx').on(table.tenantId),
  statusIdx: index('estimates_status_idx').on(table.tenantId, table.status),
}));

// ── Communications ──────────────────────────────────────
export const communications = sqliteTable('communications', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull().references(() => tenants.id),
  customerId: text('customer_id').references(() => customers.id),
  leadId: text('lead_id').references(() => leads.id),
  type: text('type', { enum: ['email', 'sms', 'call', 'note'] }).notNull(),
  direction: text('direction', { enum: ['inbound', 'outbound'] }).notNull().default('outbound'),
  content: text('content').notNull().default(''),
  sentAt: text('sent_at'),
  createdAt: text('created_at').notNull(),
}, (table) => ({
  tenantIdx: index('comms_tenant_idx').on(table.tenantId),
  customerIdx: index('comms_customer_idx').on(table.tenantId, table.customerId),
}));
