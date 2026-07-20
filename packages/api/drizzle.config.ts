import { defineConfig } from 'drizzle-kit';

// DATABASE_URL must be sourced from the environment before running drizzle-kit.
// For local development: source /etc/profile && bun run db:generate
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is required. Source /etc/profile or set it in your environment.');
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: databaseUrl,
  },
});
