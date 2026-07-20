/**
 * PostgreSQL migration runner using Drizzle Kit's programmatic API.
 *
 * Reads generated SQL from the drizzle output directory and applies migrations.
 *
 * Usage: DATABASE_URL="..." bun run src/db/migrate.ts
 */

import { migrate } from 'drizzle-orm/neon-http/migrator';
import { db } from './index';

async function runMigrations() {
  console.log('Running database migrations...');

  await migrate(db, {
    migrationsFolder: './drizzle',
  });

  console.log('✅ Migrations complete.');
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
