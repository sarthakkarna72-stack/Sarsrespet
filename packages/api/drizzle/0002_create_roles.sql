-- ============================================================================
-- FieldOS Migration 0002: Create Database Roles
-- ============================================================================
-- Creates two database roles for the dual-role architecture:
--   fieldos_system — has BYPASSRLS, used for signup and slug resolution
--   fieldos_app    — no BYPASSRLS, used for all tenant-scoped queries
--
-- The fieldos_system role owns BYPASSRLS so it can perform bootstrap
-- operations (creating tenants, resolving slugs) without RLS interference.
-- The fieldos_app role is the workhorse — every query goes through a
-- connection authenticated as fieldos_app, and FORCE RLS ensures
-- tenant isolation at the database level.
--
-- IMPORTANT: Passwords are set via ALTER ROLE or Neon console AFTER
-- this migration runs. Never commit passwords to migration files.
-- Each environment (dev, staging, prod) must set its own passwords.
-- ============================================================================

-- Create roles if they don't exist (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'fieldos_system') THEN
    CREATE ROLE fieldos_system WITH LOGIN BYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'fieldos_app') THEN
    CREATE ROLE fieldos_app WITH LOGIN;
  END IF;
END
$$;

-- Grant fieldos_system full access to schema (needs BYPASSRLS for bootstrap)
GRANT USAGE ON SCHEMA public TO fieldos_system;
GRANT ALL ON ALL TABLES IN SCHEMA public TO fieldos_system;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO fieldos_system;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO fieldos_system;

-- Grant fieldos_app standard CRUD access (RLS will enforce tenant scoping)
GRANT USAGE ON SCHEMA public TO fieldos_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO fieldos_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO fieldos_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE ON SEQUENCES TO fieldos_app;

-- fieldos_app must NOT be able to disable RLS or change roles
REVOKE BYPASSRLS FROM fieldos_app;
ALTER ROLE fieldos_app NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
