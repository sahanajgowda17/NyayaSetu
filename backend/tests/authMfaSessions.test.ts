import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import * as db from '../src/config/db.js';
import { signSessionToken } from '../src/middleware/auth.js';
import { UserSessionModel } from '../src/models/auth.js';
import { AuditLogModel, SecurityEventModel, UserModel } from '../src/models/index.js';
import { computeTotpCode, generateTotpSecret, verifyTotpCode } from '../src/utils/totp.js';
import { hashPassword } from '../src/utils/security.js';

describe('Phase 3 — Auth, TOTP MFA, Privilege Escalation & Lockout Tests', () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(db, 'isDatabaseConnected').mockReturnValue(true);
    vi.spyOn(AuditLogModel, 'create').mockResolvedValue({} as never);
    vi.spyOn(SecurityEventModel, 'create').mockResolvedValue({} as never);
  });

  it('generates and verifies RFC 6238 TOTP codes with skew window and rejects wrong codes', () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const code = computeTotpCode(secret, now);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code, now)).toBe(true);
    expect(verifyTotpCode(secret, code, now + 25_000)).toBe(true);
    expect(verifyTotpCode(secret, '000000', now)).toBe(false);
    expect(verifyTotpCode(secret, 'abc', now)).toBe(false);
  });

  it('prevents privilege escalation on /auth/register when roles field is sent (400)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'attacker@example.org',
        password: 'VeryStrongPassword!2026',
        roles: ['super_admin'],
      });
    expect(res.status).toBe(400);
  });

  it('registers citizen strictly with citizen_vault role', async () => {
    vi.spyOn(UserModel, 'findOne').mockReturnValue({ lean: async () => null } as never);
    vi.spyOn(UserModel, 'create').mockImplementation(async (doc: unknown) => ({
      ...(doc as Record<string, unknown>),
      _id: 'u-123',
    }) as never);

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'citizen@example.org',
        password: 'VeryStrongPassword!2026',
      });
    expect(res.status).toBe(201);
    expect(res.body.user.roles).toEqual(['citizen_vault']);
  });

  it('blocks locked accounts with HTTP 423', async () => {
    const hash = await hashPassword('VeryStrongPassword!2026');
    vi.spyOn(UserModel, 'findOne').mockReturnValue({
      select: async () => ({
        _id: 'u-locked',
        email: 'locked@example.org',
        password_hash: hash,
        roles: ['citizen_vault'],
        locked_until: new Date(Date.now() + 10 * 60 * 1000),
        failed_login_count: 5,
      }),
    } as never);

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'locked@example.org', password: 'VeryStrongPassword!2026' });
    expect(res.status).toBe(423);
  });

  it('blocks citizens from admin routes (403) and requires fresh auth for MFA disable (401)', async () => {
    const citizenToken = signSessionToken({
      sub: 'c-1',
      email: 'c@example.org',
      roles: ['citizen_vault'],
    });
    const adminRes = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(adminRes.status).toBe(403);

    const staleToken = signSessionToken({
      sub: 'c-1',
      email: 'c@example.org',
      roles: ['citizen_vault'],
      auth_at: Math.floor(Date.now() / 1000) - 3600, // 1 hour old
    });
    const staleRes = await request(app)
      .post('/api/v1/auth/mfa/enroll')
      .set('Authorization', `Bearer ${staleToken}`);
    expect(staleRes.status).toBe(401);
    expect(staleRes.body.code).toBe('FRESH_AUTH_REQUIRED');
  });

  it('revokes entire session family on refresh-token reuse detection', async () => {
    vi.spyOn(UserSessionModel, 'findOne').mockReturnValue({
      lean: async () => ({
        _id: 's-old',
        user_id: 'u-1',
        family_id: 'fam-99',
        revoked_at: new Date(),
        expires_at: new Date(Date.now() + 60_000),
      }),
    } as never);
    const updateManySpy = vi
      .spyOn(UserSessionModel, 'updateMany')
      .mockResolvedValue({ modifiedCount: 2 } as never);

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', ['nyayasetu_refresh=a_fake_but_long_enough_reused_token_123456']);
    expect(res.status).toBe(401);
    expect(updateManySpy).toHaveBeenCalledWith(
      { family_id: 'fam-99', revoked_at: null },
      expect.any(Object)
    );
    expect(SecurityEventModel.create).toHaveBeenCalled();
  });
});
