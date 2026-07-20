import { z } from 'zod';

// ── Tenant ──────────────────────────────────────────────
export const TENANT_ROLES = ['owner', 'admin', 'employee'] as const;
export type TenantRole = (typeof TENANT_ROLES)[number];

// ── Lead ────────────────────────────────────────────────
export const LEAD_STATUSES = ['new', 'qualified', 'contacted', 'converted', 'lost'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_PRIORITIES = ['low', 'medium', 'high'] as const;
export type LeadPriority = (typeof LEAD_PRIORITIES)[number];

export const LEAD_SOURCES = ['website', 'phone', 'referral', 'walk-in', 'social', 'email', 'other'] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

// ── Job ─────────────────────────────────────────────────
export const JOB_STATUSES = ['scheduled', 'inProgress', 'completed', 'cancelled'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

// ── Estimate ────────────────────────────────────────────
export const ESTIMATE_STATUSES = ['draft', 'sent', 'accepted', 'declined'] as const;
export type EstimateStatus = (typeof ESTIMATE_STATUSES)[number];

// ── Communication ───────────────────────────────────────
export const COMM_TYPES = ['email', 'sms', 'call', 'note'] as const;
export type CommType = (typeof COMM_TYPES)[number];

export const COMM_DIRECTIONS = ['inbound', 'outbound'] as const;
export type CommDirection = (typeof COMM_DIRECTIONS)[number];

// ── Validation Schemas ──────────────────────────────────

export const signupSchema = z.object({
  tenantName: z.string().min(2).max(100),
  tenantSlug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const createCustomerSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(30).optional().or(z.literal('')),
  address: z.string().max(500).optional().or(z.literal('')),
  notes: z.string().max(2000).optional().or(z.literal('')),
});

export const createLeadSchema = z.object({
  customerId: z.string().optional(),
  source: z.enum(LEAD_SOURCES).default('website'),
  status: z.enum(LEAD_STATUSES).default('new'),
  priority: z.enum(LEAD_PRIORITIES).default('medium'),
  notes: z.string().max(2000).optional(),
  assignedToId: z.string().optional(),
});

export const updateLeadSchema = z.object({
  status: z.enum(LEAD_STATUSES).optional(),
  priority: z.enum(LEAD_PRIORITIES).optional(),
  assignedToId: z.string().optional().nullable(),
  notes: z.string().max(2000).optional(),
});

export const createJobSchema = z.object({
  customerId: z.string(),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  status: z.enum(JOB_STATUSES).default('scheduled'),
  scheduledAt: z.string().optional(),
  assignedToId: z.string().optional(),
});

export const createEstimateSchema = z.object({
  customerId: z.string(),
  jobId: z.string().optional(),
  amount: z.number().int().min(0),
  status: z.enum(ESTIMATE_STATUSES).default('draft'),
  lineItems: z.array(z.object({
    description: z.string(),
    quantity: z.number(),
    unitPrice: z.number().int(),
  })).optional(),
});

// ── API Types ───────────────────────────────────────────

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiError {
  error: string;
  details?: unknown;
}

// ── Session ─────────────────────────────────────────────
export interface SessionUser {
  id: string;
  tenantId: string;
  email: string;
  name: string;
  role: TenantRole;
}

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type CreateJobInput = z.infer<typeof createJobSchema>;
export type CreateEstimateInput = z.infer<typeof createEstimateSchema>;
