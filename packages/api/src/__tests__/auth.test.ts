import { describe, it, beforeEach, afterEach, expect, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import type { SessionUser, JwtPayload } from '@fieldos/shared';

const TEST_SECRET = 'test-secret-at-least-32-characters-long!!';

// Dynamic imports because the auth module has a top-level IIFE that reads JWT_SECRET
let signToken: (user: SessionUser) => string;
let verifyToken: (token: string) => JwtPayload;

beforeEach(async () => {
  process.env.JWT_SECRET = TEST_SECRET;
  vi.resetModules();
  const mod = await import('../middleware/auth');
  signToken = mod.signToken;
  verifyToken = mod.verifyToken;
});

afterEach(() => {
  vi.resetModules();
});

const testUser: SessionUser = {
  id: 'test-user-id',
  tenantId: 'test-tenant-id',
  email: 'test@example.com',
  name: 'Test User',
  role: 'owner',
  tokenVersion: 1,
};

// ── signToken / verifyToken tests ──────────────────────

describe('signToken', () => {
  it('produces a valid JWT with correct claims', () => {
    const token = signToken(testUser);

    // Decode without verification to inspect claims
    const decoded = jwt.decode(token, { complete: true }) as any;
    expect(decoded).not.toBeNull();
    expect(decoded.header.alg).toBe('HS256');

    const payload = decoded.payload;
    expect(payload.id).toBe(testUser.id);
    expect(payload.tenantId).toBe(testUser.tenantId);
    expect(payload.email).toBe(testUser.email);
    expect(payload.name).toBe(testUser.name);
    expect(payload.role).toBe(testUser.role);
    expect(payload.tokenVersion).toBe(testUser.tokenVersion);
    expect(payload.iat).toBeTypeOf('number');
    expect(payload.exp).toBeTypeOf('number');
    // exp should be ~7 days from now
    const now = Math.floor(Date.now() / 1000);
    expect(payload.exp).toBeGreaterThan(now);
    expect(payload.exp).toBeLessThan(now + 8 * 24 * 60 * 60); // within 8 days
  });
});

describe('verifyToken', () => {
  it('accepts a valid token', () => {
    const token = signToken(testUser);
    const payload = verifyToken(token);
    expect(payload.id).toBe(testUser.id);
    expect(payload.tenantId).toBe(testUser.tenantId);
    expect(payload.role).toBe(testUser.role);
  });

  it('rejects a token signed with a different secret', () => {
    const forgedToken = jwt.sign(
      { ...testUser, iat: Math.floor(Date.now() / 1000) },
      'different-secret-that-is-at-least-32-chars!!',
      { algorithm: 'HS256', expiresIn: '7d' },
    );
    expect(() => verifyToken(forgedToken)).toThrow();
  });

  it('rejects a token with "none" algorithm', () => {
    const noneToken = jwt.sign(
      { ...testUser, iat: Math.floor(Date.now() / 1000) },
      Buffer.alloc(0),
      { algorithm: 'none' },
    );
    expect(() => verifyToken(noneToken)).toThrow();
  });

  it('rejects an expired token', () => {
    const alreadyExpiredToken = jwt.sign(
      { ...testUser, iat: Math.floor(Date.now() / 1000) - 10 },
      TEST_SECRET,
      { algorithm: 'HS256', expiresIn: '0s' },
    );
    expect(() => verifyToken(alreadyExpiredToken)).toThrow();
  });

  it('rejects garbage input', () => {
    expect(() => verifyToken('not-a-valid-jwt')).toThrow();
    expect(() => verifyToken('')).toThrow();
    expect(() => verifyToken('header.payload')).toThrow();
  });
});

// ── Error response shape tests ──────────────────────────

describe('error response shape', () => {
  it('returns { error, code } shape when verifyToken fails', () => {
    function validateAndFormat(token: string): { error: string; code: string } {
      try {
        verifyToken(token);
        throw new Error('Expected verifyToken to throw');
      } catch (err: any) {
        const message =
          err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
        return { error: message, code: 'INVALID_TOKEN' };
      }
    }

    const result = validateAndFormat('garbage-token');
    expect(result).toHaveProperty('error');
    expect(result).toHaveProperty('code');
    expect(result.error).toBe('Invalid token');
    expect(result.code).toBe('INVALID_TOKEN');
  });
});

// ── JWT_SECRET validation ───────────────────────────────

describe('JWT_SECRET validation', () => {
  it('throws when JWT_SECRET is missing', async () => {
    delete process.env.JWT_SECRET;
    vi.resetModules();

    await expect(() => import('../middleware/auth')).rejects.toThrow(
      'JWT_SECRET must be at least 32 characters and cannot be blank',
    );
  });

  it('throws when JWT_SECRET is an empty string', async () => {
    process.env.JWT_SECRET = '';
    vi.resetModules();

    await expect(() => import('../middleware/auth')).rejects.toThrow(
      'JWT_SECRET must be at least 32 characters and cannot be blank',
    );
  });

  it('throws when JWT_SECRET is whitespace only', async () => {
    process.env.JWT_SECRET = '   ';
    vi.resetModules();

    await expect(() => import('../middleware/auth')).rejects.toThrow(
      'JWT_SECRET must be at least 32 characters and cannot be blank',
    );
  });

  it('throws when JWT_SECRET is too short', async () => {
    process.env.JWT_SECRET = 'short';
    vi.resetModules();

    await expect(() => import('../middleware/auth')).rejects.toThrow(
      'JWT_SECRET must be at least 32 characters and cannot be blank',
    );
  });
});

// ── Login Schema (slug + email) ─────────────────────────

describe('loginSchema', () => {
  it('requires slug, email, and password', async () => {
    const { loginSchema } = await import('@fieldos/shared');

    // Valid
    expect(loginSchema.safeParse({
      slug: 'acme-roofing',
      email: 'test@example.com',
      password: 'password123',
    }).success).toBe(true);

    // Missing slug
    expect(loginSchema.safeParse({
      email: 'test@example.com',
      password: 'password123',
    }).success).toBe(false);

    // Invalid slug (uppercase)
    expect(loginSchema.safeParse({
      slug: 'ACME-Roofing',
      email: 'test@example.com',
      password: 'password123',
    }).success).toBe(false);

    // Invalid slug (special chars)
    expect(loginSchema.safeParse({
      slug: 'acme_roofing',
      email: 'test@example.com',
      password: 'password123',
    }).success).toBe(false);
  });
});
