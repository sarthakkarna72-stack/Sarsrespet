import { serve } from '@hono/node-server';
import app from './index';
import { awaitRoleVerification } from './db/index';

// SYSTEM_DATABASE_URL, FIELDOS_APP_DATABASE_URL, and JWT_SECRET are required.
// Source via: source /etc/profile (in production) or set in .env (local dev).
if (!process.env.SYSTEM_DATABASE_URL) {
  console.error('FATAL: SYSTEM_DATABASE_URL is required. Source /etc/profile or set it in .env');
  process.exit(1);
}
if (!process.env.FIELDOS_APP_DATABASE_URL) {
  console.error('FATAL: FIELDOS_APP_DATABASE_URL is required. Source /etc/profile or set it in .env');
  process.exit(1);
}
if (process.env.SYSTEM_DATABASE_URL === process.env.FIELDOS_APP_DATABASE_URL) {
  console.error('FATAL: SYSTEM_DATABASE_URL and FIELDOS_APP_DATABASE_URL must use different connection strings');
  process.exit(1);
}
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 32) {
  console.error('FATAL: JWT_SECRET must be at least 32 characters and cannot be blank');
  process.exit(1);
}

const PORT = parseInt(process.env.PORT || '3001', 10);
console.log(`FieldOS API server starting on port ${PORT}...`);

// Verify system role has BYPASSRLS before accepting connections.
// This runs the startup check defined in db/index.ts.
awaitRoleVerification()
  .then(() => {
    console.log('✅ System role verification complete.');
  })
  .catch((err) => {
    console.error('FATAL: System role verification failed:', err.message);
    process.exit(1);
  })
  .then(() => {
    serve({
      fetch: app.fetch,
      port: PORT,
      hostname: '0.0.0.0',
    }, (info) => {
      console.log(`🚀 FieldOS API running at http://0.0.0.0:${info.port}`);
    });
  });
