import { Hono } from 'hono';
import { cors } from 'hono/cors';
import authRoutes from './routes/auth';
import meRoutes from './routes/me';
import customerRoutes from './routes/customers';
import leadRoutes from './routes/leads';
import jobRoutes from './routes/jobs';
import dashboardRoutes from './routes/dashboard';

const app = new Hono();

// CORS for frontend dev
app.use('*', cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Health check
app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }));

// Auth routes (public)
app.route('/api/auth', authRoutes);
app.route('/api/auth', meRoutes);

// Protected routes
app.route('/api/customers', customerRoutes);
app.route('/api/leads', leadRoutes);
app.route('/api/jobs', jobRoutes);
app.route('/api/dashboard', dashboardRoutes);

// Global error handler
app.onError((err, c) => {
  console.error('Unhandled error:', err);
  return c.json({ error: 'Internal server error' }, 500);
});

export default app;
