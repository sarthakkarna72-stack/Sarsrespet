import { serve } from '@hono/node-server';
import app from './index';

const PORT = parseInt(process.env.PORT || '3001');
console.log(`FieldOS API server starting on port ${PORT}...`);

serve({
  fetch: app.fetch,
  port: PORT,
  hostname: '0.0.0.0',
}, (info) => {
  console.log(`🚀 FieldOS API running at http://0.0.0.0:${info.port}`);
});
