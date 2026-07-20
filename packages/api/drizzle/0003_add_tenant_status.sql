-- ============================================================================
-- FieldOS Migration 0003: Add Tenant Status Column
-- ============================================================================
-- Adds a 'status' column to the tenants table to support:
--   - Active tenants (normal operation)
--   - Suspended tenants (login blocked, data preserved)
--
-- The status is used by resolveTenantIdBySlug() to return null for
-- suspended tenants (same response as unknown slugs, preventing
-- enumeration of valid-but-suspended workspace URLs).
-- ============================================================================

ALTER TABLE tenants ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

-- Constraint: only 'active' and 'suspended' are valid statuses.
-- We use a DO block to add the constraint only if it doesn't exist.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'tenants_status_check'
  ) THEN
    ALTER TABLE tenants ADD CONSTRAINT tenants_status_check
      CHECK (status IN ('active', 'suspended'));
  END IF;
END
$$;
