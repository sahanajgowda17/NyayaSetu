import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import { z } from 'zod';
import { isDatabaseConnected } from '../config/db.js';
import { env } from '../config/env.js';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import { AuditLogModel, SecurityEventModel } from '../models/index.js';
import { DocumentMetadataModel, DocumentPermissionModel } from '../models/vault.js';
import { getMalwareScanner } from '../services/clamavService.js';
import { getObjectStorage } from '../services/storageService.js';
import { hashIpForAudit } from '../utils/security.js';
import {
  decryptEnvelope,
  encryptEnvelope,
  generateOpaqueStorageKey,
  generateShareToken,
  MAX_VAULT_FILE_BYTES,
  sanitizeDisplayFilename,
  sha256Hex,
  validateFileSignature,
} from '../utils/vaultCrypto.js';

export const vaultRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VAULT_FILE_BYTES, files: 1, fields: 4 },
});

function handleUploadSingle(req: Request, res: Response, next: NextFunction): void {
  upload.single('file')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          error: `File exceeds the maximum allowed size of ${MAX_VAULT_FILE_BYTES / (1024 * 1024)} MB.`,
        });
        return;
      }
      res.status(400).json({ error: `Upload rejected: ${err.message}` });
      return;
    }
    if (err) {
      next(err);
      return;
    }
    next();
  });
}

const CategorySchema = z.enum([
  'identity',
  'education',
  'employment',
  'property',
  'legal',
  'financial',
  'other',
]);

const ValidateOnlySchema = z
  .object({
    mime_type: z.enum(['application/pdf', 'image/png', 'image/jpeg']),
    byte_size: z.number().int().min(1).max(MAX_VAULT_FILE_BYTES),
    header_base64: z.string().min(4).max(128),
  })
  .strict();

const ShareDocumentSchema = z
  .object({
    recipient_label: z.string().min(2).max(120),
    purpose: z.string().min(5).max(200),
    expires_in_hours: z.number().int().min(1).max(168), // max 7 days
    can_view: z.boolean().default(true),
    can_download: z.boolean().default(false),
  })
  .strict();

function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * PUBLIC TOKEN-GATED SHARE RETRIEVAL (mounted before requireAuth).
 * Recipients do not need an account — access is controlled strictly by the
 * SHA-256 hash of the short-lived, unrevoked, unexpired share token.
 */
vaultRouter.get('/shares/:token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawToken = String(req.params.token ?? '').trim();
    if (rawToken.length < 32 || rawToken.length > 128) {
      res.status(400).json({ error: 'Invalid share token format.' });
      return;
    }
    if (!isDatabaseConnected()) {
      res.status(503).json({ error: 'Database is not connected.' });
      return;
    }

    const tokenHash = sha256Hex(rawToken);
    const grant = await DocumentPermissionModel.findOne({ token_hash: tokenHash }).lean();

    if (!grant) {
      res.status(404).json({ error: 'Share link not found.' });
      return;
    }
    if (grant.revoked_at) {
      await AuditLogModel.create({
        actor_id: 'share_recipient',
        action: 'vault.share.access_revoked',
        target_collection: 'document_permissions',
        target_id: String(grant._id),
        outcome: 'denied',
        ip_hash: hashIpForAudit(req.ip),
      });
      res.status(403).json({ error: 'This share link has been revoked by the owner.' });
      return;
    }
    if (new Date(grant.expires_at).getTime() <= Date.now()) {
      res.status(410).json({ error: 'This share link has expired.' });
      return;
    }
    if (!grant.can_view && !grant.can_download) {
      res.status(403).json({ error: 'This share link grants no view or download permission.' });
      return;
    }

    const doc = await DocumentMetadataModel.findOne({
      _id: grant.document_id,
      is_deleted: false,
    })
      .select('+storage_key +wrapped_dek +dek_iv +dek_tag +content_iv +content_tag')
      .lean();

    if (!doc) {
      res.status(404).json({ error: 'Shared document is no longer available.' });
      return;
    }
    if (doc.scan_status === 'quarantined') {
      res.status(403).json({ error: 'Shared document is quarantined due to a security alert.' });
      return;
    }
    if (doc.scan_status !== 'clean') {
      res.status(403).json({
        error: 'Shared document cannot be accessed until malware scanning marks it clean.',
      });
      return;
    }
    if (
      !doc.storage_key ||
      !doc.wrapped_dek ||
      !doc.dek_iv ||
      !doc.dek_tag ||
      !doc.content_iv ||
      !doc.content_tag
    ) {
      res.status(410).json({ error: 'Shared document encryption material is no longer available.' });
      return;
    }

    const storage = getObjectStorage();
    if (!storage.isConfigured()) {
      res.status(503).json({ error: 'Private object storage is not configured.' });
      return;
    }

    const ciphertext = await storage.getEncryptedObject(doc.storage_key);
    const plaintext = decryptEnvelope({
      ciphertext,
      wrappedDek: doc.wrapped_dek,
      dekIv: doc.dek_iv,
      dekTag: doc.dek_tag,
      contentIv: doc.content_iv,
      contentTag: doc.content_tag,
    });

    if (sha256Hex(plaintext) !== doc.sha256) {
      await SecurityEventModel.create({
        event_type: 'malware_detected',
        severity: 'critical',
        route: '/api/v1/vault/shares/:token',
        ip_hash: hashIpForAudit(req.ip),
        note: 'Document integrity SHA-256 mismatch on share download',
      });
      res.status(500).json({ error: 'Document integrity check failed.' });
      return;
    }

    await AuditLogModel.create({
      actor_id: `share:${String(grant._id)}`,
      action: grant.can_download ? 'vault.share.download' : 'vault.share.view',
      target_collection: 'document_metadata',
      target_id: String(doc._id),
      outcome: 'success',
      ip_hash: hashIpForAudit(req.ip),
    });

    const wantDownload = req.query.download === '1' && grant.can_download;
    const disposition = wantDownload || !grant.can_view ? 'attachment' : 'inline';
    const safeName = sanitizeDisplayFilename(doc.display_name).replace(/"/g, '_');

    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store, private');
    res.send(plaintext);
  } catch (err) {
    next(err);
  }
});

// All remaining vault routes require strict authentication — NO admin bypass.
vaultRouter.use(requireAuth);

/** Validation-only helper (never stores metadata as a completed upload). */
vaultRouter.post(
  '/documents/validate-signature',
  validateBody(ValidateOnlySchema),
  async (req: AuthenticatedRequest, res) => {
    const body = req.body as z.infer<typeof ValidateOnlySchema>;
    const headerBuf = Buffer.from(body.header_base64, 'base64');
    const sigCheck = validateFileSignature(headerBuf, body.mime_type);

    if (!sigCheck.valid) {
      if (isDatabaseConnected()) {
        await SecurityEventModel.create({
          event_type: 'malware_detected',
          severity: 'high',
          route: '/api/v1/vault/documents/validate-signature',
          ip_hash: hashIpForAudit(req.ip),
          note: sigCheck.reason ?? 'Invalid file signature rejected',
        });
      }
      res.status(400).json({ valid: false, error: sigCheck.reason });
      return;
    }

    res.json({
      valid: true,
      note: 'Signature valid only — no file was uploaded or stored.',
    });
  }
);

/** List only the authenticated owner's documents (strict ABAC; no admin read-all). */
vaultRouter.get('/documents', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ error: 'Database is not connected.' });
      return;
    }
    const docs = await DocumentMetadataModel.find({
      owner_id: req.user!.sub,
      is_deleted: false,
    })
      .select('-__v')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: docs });
  } catch (err) {
    next(err);
  }
});

/**
 * REAL END-TO-END ENCRYPTED UPLOAD:
 * multipart/form-data (field "file" + field "category")
 * -> size check -> magic-byte signature validation -> ClamAV INSTREAM scan
 * -> SHA-256 plaintext hash -> AES-256-GCM envelope encryption
 * -> private MinIO/S3 PUT (octet-stream) -> metadata + wrapped DEK persisted -> audit log.
 */
vaultRouter.post(
  '/documents/upload',
  handleUploadSingle,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Missing file. Attach a PDF, PNG, or JPEG using field "file".' });
        return;
      }

      const categoryParsed = CategorySchema.safeParse(req.body?.category);
      if (!categoryParsed.success) {
        res.status(400).json({ error: 'Invalid document category.' });
        return;
      }

      const sigCheck = validateFileSignature(file.buffer, file.mimetype);
      if (!sigCheck.valid) {
        if (isDatabaseConnected()) {
          await SecurityEventModel.create({
            event_type: 'malware_detected',
            severity: 'high',
            route: '/api/v1/vault/documents/upload',
            ip_hash: hashIpForAudit(req.ip),
            note: sigCheck.reason ?? 'Spoofed file signature blocked during upload',
          });
        }
        res.status(400).json({ error: sigCheck.reason });
        return;
      }

      // Malware scan via ClamAV clamd INSTREAM before storing anything
      const scanResult = await getMalwareScanner().scanBuffer(file.buffer);
      if (scanResult.status === 'quarantined') {
        if (isDatabaseConnected()) {
          await SecurityEventModel.create({
            event_type: 'malware_detected',
            severity: 'critical',
            route: '/api/v1/vault/documents/upload',
            ip_hash: hashIpForAudit(req.ip),
            note: scanResult.detail,
          });
        }
        res.status(400).json({
          error: 'Upload rejected: malware scanner flagged this file as unsafe.',
        });
        return;
      }
      if (scanResult.status === 'pending' && env.CLAMAV_REQUIRED) {
        res.status(503).json({
          error: 'Upload paused: mandatory malware scanning service is currently unavailable.',
        });
        return;
      }

      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }

      const storage = getObjectStorage();
      if (!storage.isConfigured()) {
        res.status(503).json({
          error: 'Private object storage is not configured on the server.',
        });
        return;
      }

      const plaintextHash = sha256Hex(file.buffer);
      const envelope = encryptEnvelope(file.buffer);
      const storageKey = generateOpaqueStorageKey();

      await storage.putEncryptedObject(storageKey, envelope.ciphertext);

      try {
        const doc = await DocumentMetadataModel.create({
          owner_id: req.user!.sub,
          category: categoryParsed.data,
          display_name: sanitizeDisplayFilename(file.originalname),
          storage_key: storageKey,
          mime_type: file.mimetype,
          byte_size: file.size,
          sha256: plaintextHash,
          wrapped_dek: envelope.wrappedDek,
          dek_iv: envelope.dekIv,
          dek_tag: envelope.dekTag,
          content_iv: envelope.contentIv,
          content_tag: envelope.contentTag,
          scan_status: scanResult.status,
          scan_detail: scanResult.detail,
        });

        await AuditLogModel.create({
          actor_id: req.user!.sub,
          action: 'vault.document.upload',
          target_collection: 'document_metadata',
          target_id: String(doc._id),
          outcome: 'success',
          ip_hash: hashIpForAudit(req.ip),
        });

        // Never expose storage_key or envelope key fields in API responses
        res.status(201).json({
          data: {
            _id: String(doc._id),
            owner_id: doc.owner_id,
            category: doc.category,
            display_name: doc.display_name,
            mime_type: doc.mime_type,
            byte_size: doc.byte_size,
            sha256: doc.sha256,
            scan_status: doc.scan_status,
            scan_detail: doc.scan_detail,
            createdAt: doc.get('createdAt'),
          },
        });
      } catch (dbErr) {
        // Compensating cleanup: remove orphaned encrypted blob if DB insert fails
        await storage.deleteObject(storageKey).catch(() => undefined);
        throw dbErr;
      }
    } catch (err) {
      next(err);
    }
  }
);

/** Owner-only decrypted document download (blocks quarantined, checks GCM + SHA-256). */
vaultRouter.get('/documents/:id/download', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ error: 'Database is not connected.' });
      return;
    }
    const docId = String(req.params.id);
    if (!isValidObjectId(docId)) {
      res.status(400).json({ error: 'Invalid document ID.' });
      return;
    }

    const doc = await DocumentMetadataModel.findOne({
      _id: docId,
      owner_id: req.user!.sub,
      is_deleted: false,
    })
      .select('+storage_key +wrapped_dek +dek_iv +dek_tag +content_iv +content_tag')
      .lean();

    if (!doc) {
      res.status(404).json({ error: 'Document not found or access denied' });
      return;
    }
    if (doc.scan_status === 'quarantined') {
      res.status(403).json({ error: 'Document is quarantined and cannot be downloaded.' });
      return;
    }
    if (
      !doc.storage_key ||
      !doc.wrapped_dek ||
      !doc.dek_iv ||
      !doc.dek_tag ||
      !doc.content_iv ||
      !doc.content_tag
    ) {
      res.status(410).json({ error: 'Encrypted document payload is no longer available.' });
      return;
    }

    const storage = getObjectStorage();
    if (!storage.isConfigured()) {
      res.status(503).json({ error: 'Private object storage is not configured.' });
      return;
    }

    const ciphertext = await storage.getEncryptedObject(doc.storage_key);
    const plaintext = decryptEnvelope({
      ciphertext,
      wrappedDek: doc.wrapped_dek,
      dekIv: doc.dek_iv,
      dekTag: doc.dek_tag,
      contentIv: doc.content_iv,
      contentTag: doc.content_tag,
    });

    if (sha256Hex(plaintext) !== doc.sha256) {
      await SecurityEventModel.create({
        event_type: 'malware_detected',
        severity: 'critical',
        route: '/api/v1/vault/documents/:id/download',
        ip_hash: hashIpForAudit(req.ip),
        note: 'Document integrity SHA-256 mismatch on owner download',
      });
      res.status(500).json({ error: 'Document integrity verification failed.' });
      return;
    }

    await AuditLogModel.create({
      actor_id: req.user!.sub,
      action: 'vault.document.download',
      target_collection: 'document_metadata',
      target_id: docId,
      outcome: 'success',
      ip_hash: hashIpForAudit(req.ip),
    });

    const safeName = sanitizeDisplayFilename(doc.display_name).replace(/"/g, '_');
    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Vault-Scan-Status', doc.scan_status);
    res.setHeader('Cache-Control', 'no-store, private');
    res.send(plaintext);
  } catch (err) {
    next(err);
  }
});

/** List share grants for an owner's document (never exposes token_hash). */
vaultRouter.get('/documents/:id/shares', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ error: 'Database is not connected.' });
      return;
    }
    const docId = String(req.params.id);
    if (!isValidObjectId(docId)) {
      res.status(400).json({ error: 'Invalid document ID.' });
      return;
    }

    const doc = await DocumentMetadataModel.findOne({
      _id: docId,
      owner_id: req.user!.sub,
      is_deleted: false,
    }).lean();
    if (!doc) {
      res.status(404).json({ error: 'Document not found or access denied' });
      return;
    }

    const grants = await DocumentPermissionModel.find({
      document_id: docId,
      owner_id: req.user!.sub,
    })
      .select('-__v')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: grants });
  } catch (err) {
    next(err);
  }
});

vaultRouter.post(
  '/documents/:id/share',
  validateBody(ShareDocumentSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }

      const docId = String(req.params.id);
      if (!isValidObjectId(docId)) {
        res.status(400).json({ error: 'Invalid document ID.' });
        return;
      }

      const doc = await DocumentMetadataModel.findOne({
        _id: docId,
        owner_id: req.user!.sub,
        is_deleted: false,
      });

      if (!doc) {
        res.status(404).json({ error: 'Document not found or access denied' });
        return;
      }
      if (doc.scan_status !== 'clean') {
        res.status(403).json({
          error:
            'Only malware-scanned clean documents can be shared externally. Current status: ' +
            doc.scan_status,
        });
        return;
      }

      const body = req.body as z.infer<typeof ShareDocumentSchema>;
      const { rawToken, tokenHash } = generateShareToken();
      const expiresAt = new Date(Date.now() + body.expires_in_hours * 60 * 60 * 1000);

      const grant = await DocumentPermissionModel.create({
        document_id: String(doc._id),
        owner_id: req.user!.sub,
        recipient_label: body.recipient_label,
        purpose: body.purpose,
        can_view: body.can_view,
        can_download: body.can_download,
        token_hash: tokenHash,
        expires_at: expiresAt,
      });

      await AuditLogModel.create({
        actor_id: req.user!.sub,
        action: 'vault.document.share',
        target_collection: 'document_permissions',
        target_id: String(grant._id),
        outcome: 'success',
        ip_hash: hashIpForAudit(req.ip),
      });

      res.status(201).json({
        share_id: String(grant._id),
        share_token: rawToken, // Shown ONCE; only SHA-256 hash is stored in DB
        expires_at: expiresAt.toISOString(),
        notice:
          'Revoking access stops future access through NyayaSetu, but cannot erase copies already downloaded or photographed by a recipient.',
      });
    } catch (err) {
      next(err);
    }
  }
);

vaultRouter.post(
  '/shares/:shareId/revoke',
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }
      const shareId = String(req.params.shareId);
      if (!isValidObjectId(shareId)) {
        res.status(400).json({ error: 'Invalid share ID.' });
        return;
      }

      const updated = await DocumentPermissionModel.findOneAndUpdate(
        { _id: shareId, owner_id: req.user!.sub, revoked_at: null },
        { $set: { revoked_at: new Date() } },
        { new: true }
      ).lean();

      if (!updated) {
        res.status(404).json({ error: 'Active share grant not found' });
        return;
      }

      await AuditLogModel.create({
        actor_id: req.user!.sub,
        action: 'vault.share.revoke',
        target_collection: 'document_permissions',
        target_id: shareId,
        outcome: 'success',
        ip_hash: hashIpForAudit(req.ip),
      });

      res.json({ message: 'Access revoked', revoked_at: updated.revoked_at });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * Full deletion & crypto-shredding:
 * 1) Deletes encrypted blob from private MinIO/S3 storage
 * 2) Revokes all active share links for the document
 * 3) Clears wrapped_dek/IV/authTag in MongoDB (crypto-shred) & marks is_deleted=true
 * 4) Records immutable AuditLog
 */
vaultRouter.delete(
  '/documents/:id',
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }
      const docId = String(req.params.id);
      if (!isValidObjectId(docId)) {
        res.status(400).json({ error: 'Invalid document ID.' });
        return;
      }

      const doc = await DocumentMetadataModel.findOne({
        _id: docId,
        owner_id: req.user!.sub,
        is_deleted: false,
      })
        .select('+storage_key')
        .lean();

      if (!doc) {
        res.status(404).json({ error: 'Document not found or access denied' });
        return;
      }

      const storage = getObjectStorage();
      let storageDeleted = false;
      if (storage.isConfigured() && doc.storage_key) {
        await storage.deleteObject(doc.storage_key);
        storageDeleted = true;
      }

      await DocumentMetadataModel.updateOne(
        { _id: docId, owner_id: req.user!.sub },
        {
          $set: {
            is_deleted: true,
            deleted_at: new Date(),
            wrapped_dek: null,
            dek_iv: null,
            dek_tag: null,
            content_iv: null,
            content_tag: null,
          },
        }
      );

      await DocumentPermissionModel.updateMany(
        { document_id: docId, owner_id: req.user!.sub, revoked_at: null },
        { $set: { revoked_at: new Date() } }
      );

      await AuditLogModel.create({
        actor_id: req.user!.sub,
        action: 'vault.document.delete',
        target_collection: 'document_metadata',
        target_id: docId,
        outcome: 'success',
        ip_hash: hashIpForAudit(req.ip),
      });

      res.json({
        message: 'Document deleted, encrypted key shredded, and active shares revoked.',
        storage_deleted: storageDeleted,
      });
    } catch (err) {
      next(err);
    }
  }
);
