import mongoose from 'mongoose';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import * as db from '../src/config/db.js';
import { signSessionToken } from '../src/middleware/auth.js';
import { AuditLogModel, SecurityEventModel } from '../src/models/index.js';
import { DocumentMetadataModel, DocumentPermissionModel } from '../src/models/vault.js';
import { setMalwareScannerForTesting } from '../src/services/clamavService.js';
import { setObjectStorageForTesting, type ObjectStorageClient } from '../src/services/storageService.js';

function createMemoryStorage(): { client: ObjectStorageClient; blobs: Map<string, Buffer> } {
  const blobs = new Map<string, Buffer>();
  return {
    blobs,
    client: {
      isConfigured: () => true,
      putEncryptedObject: async (key, ciphertext) => {
        blobs.set(key, Buffer.from(ciphertext));
      },
      getEncryptedObject: async (key) => {
        const b = blobs.get(key);
        if (!b) throw new Error('NoSuchKey');
        return Buffer.from(b);
      },
      deleteObject: async (key) => {
        blobs.delete(key);
      },
    },
  };
}

function makeQueryMock<T>(value: T) {
  return {
    select: () => ({ lean: async () => value }),
    lean: async () => value,
  };
}

describe('Phase 1 — Document Vault End-to-End Flow (Mocked S3, ClamAV & DB)', () => {
  const app = createApp();
  const citizen1Token = signSessionToken({
    sub: 'citizen-1',
    email: 'c1@example.org',
    roles: ['citizen_vault'],
  });
  const citizen2Token = signSessionToken({
    sub: 'citizen-2',
    email: 'c2@example.org',
    roles: ['citizen_vault'],
  });
  const superAdminToken = signSessionToken({
    sub: 'admin-root',
    email: 'admin@example.org',
    roles: ['super_admin'],
  });

  const validPdf = Buffer.from('%PDF-1.7\nNyayaSetu Confidential Test Payload 12345\n%%EOF');
  const docsStore = new Map<string, Record<string, unknown>>();
  const sharesStore = new Map<string, Record<string, unknown>>();
  let storage = createMemoryStorage();

  beforeEach(() => {
    vi.restoreAllMocks();
    docsStore.clear();
    sharesStore.clear();
    storage = createMemoryStorage();
    setObjectStorageForTesting(storage.client);
    setMalwareScannerForTesting({
      scanBuffer: async () => ({ status: 'clean', detail: 'ClamAV: clean' }),
    });

    vi.spyOn(db, 'isDatabaseConnected').mockReturnValue(true);
    vi.spyOn(AuditLogModel, 'create').mockResolvedValue({} as never);
    vi.spyOn(SecurityEventModel, 'create').mockResolvedValue({} as never);

    vi.spyOn(DocumentMetadataModel, 'create').mockImplementation(async (payload: unknown) => {
      const id = new mongoose.Types.ObjectId().toString();
      const rec = {
        ...(payload as Record<string, unknown>),
        _id: id,
        is_deleted: false,
        createdAt: new Date(),
        get: (k: string) => (rec as Record<string, unknown>)[k],
      };
      docsStore.set(id, rec);
      return rec as never;
    });

    vi.spyOn(DocumentMetadataModel, 'findOne').mockImplementation(((filter: Record<string, unknown>) => {
      const match = Array.from(docsStore.values()).find((d) => {
        if (filter._id && d._id !== String(filter._id)) return false;
        if (filter.owner_id && d.owner_id !== filter.owner_id) return false;
        if (filter.is_deleted === false && d.is_deleted === true) return false;
        return true;
      });
      return Object.assign(Promise.resolve(match ?? null), makeQueryMock(match ?? null));
    }) as never);

    vi.spyOn(DocumentMetadataModel, 'updateOne').mockImplementation(
      async (filter: Record<string, unknown>, update: Record<string, unknown>) => {
        const rec = docsStore.get(String(filter._id));
        if (rec && rec.owner_id === filter.owner_id) {
          Object.assign(rec, (update.$set as Record<string, unknown>) ?? {});
        }
        return { modifiedCount: 1 } as never;
      }
    );

    vi.spyOn(DocumentPermissionModel, 'create').mockImplementation(async (payload: unknown) => {
      const id = new mongoose.Types.ObjectId().toString();
      const rec = {
        ...(payload as Record<string, unknown>),
        _id: id,
        revoked_at: null,
        createdAt: new Date(),
      };
      sharesStore.set(id, rec);
      return rec as never;
    });

    vi.spyOn(DocumentPermissionModel, 'findOne').mockImplementation(((filter: Record<string, unknown>) => {
      const match = Array.from(sharesStore.values()).find((s) => {
        if (filter.token_hash && s.token_hash !== filter.token_hash) return false;
        return true;
      });
      return makeQueryMock(match ?? null);
    }) as never);

    vi.spyOn(DocumentPermissionModel, 'findOneAndUpdate').mockImplementation(((
      filter: Record<string, unknown>,
      update: Record<string, unknown>
    ) => {
      const rec = sharesStore.get(String(filter._id));
      if (rec && rec.owner_id === filter.owner_id && rec.revoked_at === null) {
        Object.assign(rec, (update.$set as Record<string, unknown>) ?? {});
        return makeQueryMock(rec);
      }
      return makeQueryMock(null);
    }) as never);

    vi.spyOn(DocumentPermissionModel, 'updateMany').mockImplementation(
      async (filter: Record<string, unknown>, update: Record<string, unknown>) => {
        for (const s of sharesStore.values()) {
          if (s.document_id === filter.document_id && s.owner_id === filter.owner_id && s.revoked_at === null) {
            Object.assign(s, (update.$set as Record<string, unknown>) ?? {});
          }
        }
        return { modifiedCount: 1 } as never;
      }
    );
  });

  it('uploads encrypted ciphertext to private storage, never exposes DEK, and decrypts accurately for owner', async () => {
    const uploadRes = await request(app)
      .post('/api/v1/vault/documents/upload')
      .set('Authorization', `Bearer ${citizen1Token}`)
      .field('category', 'legal')
      .attach('file', validPdf, { filename: 'rti_copy.pdf', contentType: 'application/pdf' });

    expect(uploadRes.status).toBe(201);
    const docId = uploadRes.body.data._id as string;
    expect(uploadRes.body.data.scan_status).toBe('clean');
    // Must NEVER expose encryption material or opaque storage key
    expect(uploadRes.body.data.wrapped_dek).toBeUndefined();
    expect(uploadRes.body.data.storage_key).toBeUndefined();

    // Stored blob MUST be encrypted (not plaintext PDF bytes)
    expect(storage.blobs.size).toBe(1);
    const storedBlob = Array.from(storage.blobs.values())[0];
    expect(storedBlob.includes(Buffer.from('Confidential Test Payload'))).toBe(false);

    // Owner download returns exact decrypted bytes with nosniff + no-store
    const dlRes = await request(app)
      .get(`/api/v1/vault/documents/${docId}/download`)
      .set('Authorization', `Bearer ${citizen1Token}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers['x-content-type-options']).toBe('nosniff');
    expect(dlRes.headers['cache-control']).toContain('no-store');
    expect((dlRes.body as Buffer).equals(validPdf)).toBe(true);
  });

  it('enforces strict ABAC: blocks other citizens AND super_admin from downloading citizen files', async () => {
    const uploadRes = await request(app)
      .post('/api/v1/vault/documents/upload')
      .set('Authorization', `Bearer ${citizen1Token}`)
      .field('category', 'identity')
      .attach('file', validPdf, { filename: 'id.pdf', contentType: 'application/pdf' });
    const docId = uploadRes.body.data._id as string;

    const otherCitizen = await request(app)
      .get(`/api/v1/vault/documents/${docId}/download`)
      .set('Authorization', `Bearer ${citizen2Token}`);
    expect(otherCitizen.status).toBe(404);

    const adminAttempt = await request(app)
      .get(`/api/v1/vault/documents/${docId}/download`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(adminAttempt.status).toBe(404);
  });

  it('rejects malware-flagged uploads via ClamAV and stores zero blobs', async () => {
    setMalwareScannerForTesting({
      scanBuffer: async () => ({ status: 'quarantined', detail: 'Eicar-Signature FOUND' }),
    });

    const res = await request(app)
      .post('/api/v1/vault/documents/upload')
      .set('Authorization', `Bearer ${citizen1Token}`)
      .field('category', 'legal')
      .attach('file', validPdf, { filename: 'bad.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(400);
    expect(storage.blobs.size).toBe(0);
    expect(SecurityEventModel.create).toHaveBeenCalled();
  });

  it('detects ciphertext tampering during owner download', async () => {
    const uploadRes = await request(app)
      .post('/api/v1/vault/documents/upload')
      .set('Authorization', `Bearer ${citizen1Token}`)
      .field('category', 'legal')
      .attach('file', validPdf, { filename: 'tamper.pdf', contentType: 'application/pdf' });
    const docId = uploadRes.body.data._id as string;

    // Flip 1 byte in stored encrypted blob
    const key = Array.from(storage.blobs.keys())[0];
    const corrupted = Buffer.from(storage.blobs.get(key)!);
    corrupted[0] ^= 0xff;
    storage.blobs.set(key, corrupted);

    const res = await request(app)
      .get(`/api/v1/vault/documents/${docId}/download`)
      .set('Authorization', `Bearer ${citizen1Token}`);
    expect(res.status).toBe(500);
  });

  it('supports share link access, expiry (410), revocation (403), and delete + crypto-shredding', async () => {
    const uploadRes = await request(app)
      .post('/api/v1/vault/documents/upload')
      .set('Authorization', `Bearer ${citizen1Token}`)
      .field('category', 'legal')
      .attach('file', validPdf, { filename: 'shared.pdf', contentType: 'application/pdf' });
    const docId = uploadRes.body.data._id as string;

    const shareRes = await request(app)
      .post(`/api/v1/vault/documents/${docId}/share`)
      .set('Authorization', `Bearer ${citizen1Token}`)
      .send({
        recipient_label: 'DLSA Legal Aid Desk',
        purpose: 'Review RTI appeal draft',
        expires_in_hours: 24,
        can_view: true,
        can_download: false,
      });
    expect(shareRes.status).toBe(201);
    const { share_id, share_token } = shareRes.body as { share_id: string; share_token: string };

    // Valid share link works (inline because can_download=false)
    const viewRes = await request(app)
      .get(`/api/v1/vault/shares/${share_token}?download=1`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(viewRes.status).toBe(200);
    expect(viewRes.headers['content-disposition']).toMatch(/^inline;/);
    expect((viewRes.body as Buffer).equals(validPdf)).toBe(true);

    // Expire share -> 410
    sharesStore.get(share_id)!.expires_at = new Date(Date.now() - 1000);
    const expiredRes = await request(app).get(`/api/v1/vault/shares/${share_token}`);
    expect(expiredRes.status).toBe(410);

    // Restore expiry then revoke -> 403
    sharesStore.get(share_id)!.expires_at = new Date(Date.now() + 60_000);
    const revokeRes = await request(app)
      .post(`/api/v1/vault/shares/${share_id}/revoke`)
      .set('Authorization', `Bearer ${citizen1Token}`);
    expect(revokeRes.status).toBe(200);
    const revokedAccess = await request(app).get(`/api/v1/vault/shares/${share_token}`);
    expect(revokedAccess.status).toBe(403);

    // Delete document -> wipes blob from storage & shreds DEK
    const delRes = await request(app)
      .delete(`/api/v1/vault/documents/${docId}`)
      .set('Authorization', `Bearer ${citizen1Token}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.storage_deleted).toBe(true);
    expect(storage.blobs.size).toBe(0);
    expect(docsStore.get(docId)!.wrapped_dek).toBeNull();
  });
});
