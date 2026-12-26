import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { signSessionToken } from '../src/middleware/auth.js';
import { sanitizeNoSqlInput } from '../src/middleware/security.js';
import { hashPassword, verifyPassword } from '../src/utils/security.js';

describe('NyayaSetu backend security & RBAC controls', () => {
  const app = createApp();

  it('hashes and verifies passwords using salted scrypt safely', async () => {
    const hash = await hashPassword('StrongPass!2026');
    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(await verifyPassword('StrongPass!2026', hash)).toBe(true);
    expect(await verifyPassword('WrongPass!2026', hash)).toBe(false);
  });

  it('strips MongoDB operators and prototype pollution keys recursively', () => {
    const dirty = {
      email: { $ne: null },
      nested: { 'user.role': 'super_admin', safe: 'ok' },
      __proto__: { polluted: true },
    };
    const clean = sanitizeNoSqlInput(dirty) as Record<string, unknown>;
    expect(clean.email).toEqual({});
    expect(clean.nested).toEqual({ safe: 'ok' });
    expect(Object.prototype.hasOwnProperty.call(clean, '__proto__')).toBe(false);
  });

  it('serves /api/v1/health with Helmet security headers and no X-Powered-By', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('denies unauthenticated access to admin endpoints (401)', async () => {
    const res = await request(app).get('/api/v1/admin/overview');
    expect(res.status).toBe(401);
  });

  it('enforces RBAC: blocks content_editor from security-events endpoint (403)', async () => {
    const editorToken = signSessionToken({
      sub: 'editor-1',
      email: 'editor@example.org',
      roles: ['content_editor'],
    });
    const res = await request(app)
      .get('/api/v1/admin/security-events')
      .set('Authorization', `Bearer ${editorToken}`);
    expect(res.status).toBe(403);
  });

  it('blocks NoSQL operator injection attempts on login via sanitizer + Zod (400)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: { $ne: null }, password: { $ne: '' } });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
  });
});
