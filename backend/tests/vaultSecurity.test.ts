import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { signSessionToken } from '../src/middleware/auth.js';
import {
  decryptEnvelope,
  encryptEnvelope,
  generateShareToken,
  sanitizeDisplayFilename,
  validateFileSignature,
} from '../src/utils/vaultCrypto.js';

describe('Zero-Trust Document Vault security controls', () => {
  const app = createApp();

  it('encrypts and decrypts via AES-256-GCM envelope encryption and detects tampering', () => {
    const plaintext = Buffer.from('Sample legal awareness checklist bytes');
    const blob = encryptEnvelope(plaintext, 'unit-test-master-key-secret-32ch');
    expect(decryptEnvelope(blob, 'unit-test-master-key-secret-32ch').toString()).toBe(
      plaintext.toString()
    );

    // Wrong master key must fail decryption
    expect(() => decryptEnvelope(blob, 'different-master-key-secret-32ch')).toThrow();

    // Flip 1 byte in ciphertext -> GCM authentication tag must throw!
    const tampered = { ...blob, ciphertext: Buffer.from(blob.ciphertext) };
    tampered.ciphertext[0] ^= 0xff;
    expect(() => decryptEnvelope(tampered, 'unit-test-master-key-secret-32ch')).toThrow();
  });

  it('validates real PDF/PNG/JPEG magic bytes and rejects disguised executables', () => {
    expect(validateFileSignature(Buffer.from('%PDF-1.7\n'), 'application/pdf').valid).toBe(true);
    expect(
      validateFileSignature(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        'image/png'
      ).valid
    ).toBe(true);
    expect(validateFileSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg').valid).toBe(
      true
    );

    // Disguised Windows EXE ("MZ") claiming to be PDF
    const spoofedExe = validateFileSignature(Buffer.from('MZ\x90\x00\x03'), 'application/pdf');
    expect(spoofedExe.valid).toBe(false);

    // HTML/script spoofed as PNG
    const spoofedHtml = validateFileSignature(Buffer.from('<script>alert(1)</script>'), 'image/png');
    expect(spoofedHtml.valid).toBe(false);
  });

  it('sanitizes traversal filenames and hashes share tokens securely', () => {
    expect(sanitizeDisplayFilename('../../etc/passwd?a=1')).toBe('passwd_a_1');
    expect(sanitizeDisplayFilename('a..b\\evil.pdf')).toBe('evil.pdf');
    const pair = generateShareToken();
    expect(pair.rawToken.length).toBeGreaterThanOrEqual(32);
    expect(pair.tokenHash).not.toBe(pair.rawToken);
    expect(pair.tokenHash).toHaveLength(64);
  });

  it('rejects spoofed upload header via /api/v1/vault/documents/validate-signature (400)', async () => {
    const token = signSessionToken({
      sub: 'citizen-1',
      email: 'citizen@example.org',
      roles: ['citizen_vault'],
    });
    const res = await request(app)
      .post('/api/v1/vault/documents/validate-signature')
      .set('Authorization', `Bearer ${token}`)
      .send({
        mime_type: 'application/pdf',
        byte_size: 1024,
        header_base64: Buffer.from('MZ\x90\x00\x03\x00').toString('base64'),
      });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/signature mismatch/i);
  });

  it('rejects oversized uploads (>5MB) and spoofed executables on real /upload endpoint', async () => {
    const token = signSessionToken({
      sub: 'citizen-1',
      email: 'citizen@example.org',
      roles: ['citizen_vault'],
    });

    const exeRes = await request(app)
      .post('/api/v1/vault/documents/upload')
      .set('Authorization', `Bearer ${token}`)
      .field('category', 'legal')
      .attach('file', Buffer.from('MZ\x90\x00\x03\x00fake-pdf'), {
        filename: 'notice.pdf',
        contentType: 'application/pdf',
      });
    expect(exeRes.status).toBe(400);

    const hugeBuf = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(5 * 1024 * 1024 + 10)]);
    const bigRes = await request(app)
      .post('/api/v1/vault/documents/upload')
      .set('Authorization', `Bearer ${token}`)
      .field('category', 'legal')
      .attach('file', hugeBuf, { filename: 'huge.pdf', contentType: 'application/pdf' });
    expect(bigRes.status).toBe(413);
  });

  it('blocks unauthenticated access to vault endpoints (401)', async () => {
    const res = await request(app).get('/api/v1/vault/documents');
    expect(res.status).toBe(401);
  });
});
