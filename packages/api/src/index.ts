import { Hono } from 'hono';
import { cors } from 'hono/cors';
import authRoutes from './routes/auth';
import meRoutes from './routes/me';
import customerRoutes from './routes/customers';
import leadRoutes from './routes/leads';
import jobRoutes from './routes/jobs';
import dashboardRoutes from './routes/dashboard';

const app = new Hono();

// CORS — env-driven origin allowlist
const corsOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

app.use('*', cors({
  origin: corsOrigins,
  allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Health check — no auth required
app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }));

// Auth routes (public)
app.route('/api/auth', authRoutes);
app.route('/api/auth', meRoutes);

// Protected routes — capability-based authorization applied per-route inside each module
app.route('/api/customers', customerRoutes);
app.route('/api/leads', leadRoutes);
app.route('/api/jobs', jobRoutes);
app.route('/api/dashboard', dashboardRoutes);

// Global error handler — standardized error response shape
app.onError((err, c) => {
  console.error('Unhandled error:', err);
  return c.json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
  }, 500);
});

// 404 handler — returns 404 not 500 for unknown routes
app.notFound((c) => {
  return c.json({
    error: 'Not found',
    code: 'NOT_FOUND',
  }, 404);
});

export default app;
