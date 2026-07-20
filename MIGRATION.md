# FieldOS — Database Migration Guide

## Prerequisites

- **PostgreSQL database** (Neon with pooled connection recommended)
- **DATABASE_URL** environment variable configured (sourced from `/etc/profile` or set in `.env`)
- **JWT_SECRET** environment variable configured (for server startup)
- **Node.js 20+** or **Bun** installed

## Environment Setup

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Fill in `.env` with your actual values:
   ```
   DATABASE_URL="postgresql://user:password@host/db?sslmode=require"
   JWT_SECRET="your-strong-random-secret"
   NODE_ENV=development
   ```

3. `.env` and `.env.local` are gitignored — never commit secrets.

## Migration Workflow

### 1. Generate Migrations

Generate SQL migration files from schema changes:

```bash
# Source env vars first
source /etc/profile

# From the platform root:
bun run db:generate
# or:
npm run db:generate
```

This reads `packages/api/src/db/schema.ts` and generates SQL in `packages/api/drizzle/`.

### 2. Apply Migrations

```bash
# Apply generated migrations to the database:
cd packages/api
DATABASE_URL="$DATABASE_URL" bun run db:migrate
```

The migrate script (`src/db/migrate.ts`) reads from the drizzle output directory and applies all pending migrations.

### 3. Verify

Check that the tables were created:

```bash
# Connect to your PostgreSQL and list tables:
psql "$DATABASE_URL" -c "\dt"
```

Expected tables: `tenants`, `users`, `customers`, `leads`, `jobs`, `estimates`, `communications`.

## Seeding Development Data

Seed the database with sample tenants, users, customers, leads, and jobs:

```bash
# The seed script refuses to run in production (checks NODE_ENV):
NODE_ENV=development bun run src/db/seed.ts
```

Seed data includes:
- **Acme Roofing** (tenant with 3 users: owner, admin, employee; 2 customers; 2 leads; 1 job)
- **Green Lawn Care** (tenant with 1 owner user; 1 customer)

All test accounts use password: `password123`

## Resetting the Database

To start fresh:

```bash
# Drop all tables (requires psql):
psql "$DATABASE_URL" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Re-apply migrations:
cd packages/api && DATABASE_URL="$DATABASE_URL" bun run db:migrate

# Re-seed:
NODE_ENV=development bun run src/db/seed.ts
```

## Troubleshooting

### "DATABASE_URL is required"
Ensure you've sourced `/etc/profile` or set `DATABASE_URL` in your `.env` file before running any command.

### "JWT_SECRET is required"
Set `JWT_SECRET` in your `.env` file. Generate a strong secret:
```bash
openssl rand -hex 32
```

### "drizzle-kit: command not found"
Run from the project root where node_modules are installed:
```bash
cd /home/team/shared/platform && npx drizzle-kit generate --config packages/api/drizzle.config.ts
```

### Pooled connections
The DATABASE_URL should use Neon's pooled connection (`-pooler` endpoint) for serverless environments. The `@neondatabase/serverless` driver uses HTTP fetch, not raw TCP.
