import type { Context, Next } from 'hono';
import type { Resource, TenantRole } from '@fieldos/shared';
import { ROLE_CAPABILITIES } from '@fieldos/shared';

/**
 * Capability-based authorization middleware.
 *
 * Maps the authenticated user's role to a set of capabilities
 * and checks whether the user has the required capability.
 *
 * Usage: app.get('/api/leads', requireCapability('leads', 'read'), handler)
 */

export function requireCapability(resource: Resource, action: string) {
  return async function capabilityMiddleware(c: Context, next: Next) {
    const user = c.get('user');
    if (!user) {
      return c.json({ error: 'Unauthorized', code: 'NO_USER' }, 401);
    }

    const role = user.role as TenantRole;
    const capabilities = ROLE_CAPABILITIES[role];

    if (!capabilities) {
      return c.json({ error: 'Forbidden', code: 'NO_CAPABILITIES' }, 403);
    }

    const hasCapability = capabilities.some(
      (cap) => cap.resource === resource && cap.action === action
    );

    if (!hasCapability) {
      return c.json({
        error: 'Forbidden',
        code: 'INSUFFICIENT_CAPABILITY',
        details: { resource, action, role },
      }, 403);
    }

    await next();
  };
}

/**
 * Helper to check if a user has a capability programmatically
 * (for use inside route handlers, not as middleware).
 */
export function userHasCapability(role: TenantRole, resource: Resource, action: string): boolean {
  const capabilities = ROLE_CAPABILITIES[role];
  if (!capabilities) return false;
  return capabilities.some((cap) => cap.resource === resource && cap.action === action);
}
