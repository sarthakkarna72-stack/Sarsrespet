/**
 * PostgreSQL migration runner using Drizzle Kit's programmatic API.
 *
 * Reads generated SQL from the drizzle output directory and applies migrations.
 * Uses the node-postgres driver (Pool) instead of neon HTTP.
 *
 * Usage: SYSTEM_DATABASE_URL="..." bun run src/db/migrate.ts
 */

import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

async function runMigrations() {
  const databaseUrl = process.env.SYSTEM_DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('SYSTEM_DATABASE_URL is required for migrations. Source /etc/profile or set it in your environment.');
  }

  console.log('Running database migrations...');

  const pool = new Pool({ connectionString: databaseUrl, max: 1 });
  const db = drizzle(pool, { schema });

  try {
    await migrate(db, {
      migrationsFolder: './drizzle',
    });
    console.log('✅ Migrations complete.');
  } finally {
    await pool.end();
  }
}

runMigrations()
  .then(() => {
    console.log('Migration finished successfully.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  });
