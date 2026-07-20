import type { SessionUser } from '@fieldos/shared';

const API_BASE = '/api';

interface ApiResponse<T> {
  data: T;
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('fieldos_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}

// ── Auth ────────────────────────────────────────────────
export async function signup(data: {
  tenantName: string;
  tenantSlug: string;
  name: string;
  email: string;
  password: string;
}) {
  return request<{ token: string; user: SessionUser; tenant: { id: string; name: string; slug: string } }>(
    '/auth/signup',
    { method: 'POST', body: JSON.stringify(data) }
  );
}

export async function login(data: { email: string; password: string }) {
  return request<{ token: string; user: SessionUser; tenant: { id: string; name: string; slug: string } }>(
    '/auth/login',
    { method: 'POST', body: JSON.stringify(data) }
  );
}

export async function getMe() {
  return request<{ user: SessionUser }>('/auth/me');
}

// ── Customers ───────────────────────────────────────────
export async function getCustomers(params?: { page?: number; limit?: number; search?: string }) {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.search) qs.set('search', params.search);
  return request<{ data: any[]; total: number; page: number; limit: number; totalPages: number }>(
    `/customers?${qs}`
  );
}

export async function createCustomer(data: {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
}) {
  return request<any>('/customers', { method: 'POST', body: JSON.stringify(data) });
}

// ── Leads ───────────────────────────────────────────────
export async function getLeads(params?: { page?: number; limit?: number; status?: string; priority?: string }) {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.status) qs.set('status', params.status);
  if (params?.priority) qs.set('priority', params.priority);
  return request<{ data: any[]; total: number; page: number; limit: number; totalPages: number }>(
    `/leads?${qs}`
  );
}

export async function createLead(data: {
  source?: string;
  status?: string;
  priority?: string;
  notes?: string;
  customerId?: string;
}) {
  return request<any>('/leads', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateLead(id: string, data: {
  status?: string;
  priority?: string;
  assignedToId?: string | null;
  notes?: string;
}) {
  return request<any>(`/leads/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
}

// ── Jobs ────────────────────────────────────────────────
export async function getJobs(params?: { page?: number; limit?: number; status?: string }) {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.status) qs.set('status', params.status);
  return request<{ data: any[]; total: number; page: number; limit: number; totalPages: number }>(
    `/jobs?${qs}`
  );
}

// ── Dashboard ───────────────────────────────────────────
export async function getDashboardStats() {
  return request<{
    leads: { total: number; new: number; converted: number };
    jobs: { total: number; active: number; completed: number };
    customers: { total: number };
    revenue: { totalCents: number; totalDollars: number };
  }>('/dashboard/stats');
}
