import { Router } from 'express';
import { z } from 'zod';
import { isDatabaseConnected } from '../config/db.js';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import { AuditLogModel, SecurityEventModel } from '../models/index.js';
import { DocumentMetadataModel, DocumentPermissionModel } from '../models/vault.js';
import { hashIpForAudit } from '../utils/security.js';
import {
  generateOpaqueStorageKey,
  generateShareToken,
  MAX_VAULT_FILE_BYTES,
  sanitizeDisplayFilename,
  sha256Hex,
  validateFileSignature,
} from '../utils/vaultCrypto.js';

export const vaultRouter = Router();

// Strictly authenticated — NO anonymous access and NO automatic admin bypass.
vaultRouter.use(requireAuth);

const RegisterDocumentSchema = z
  .object({
    category: z.enum([
      'identity',
      'education',
      'employment',
      'property',
      'legal',
      'financial',
      'other',
    ]),
    filename: z.string().min(1).max(200),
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

vaultRouter.get('/documents', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ error: 'Database is not connected.' });
      return;
    }
    // ABAC strictly scoped to req.user.sub (even super_admin cannot read others' files)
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

vaultRouter.post(
  '/documents/validate-and-register',
  validateBody(RegisterDocumentSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const body = req.body as z.infer<typeof RegisterDocumentSchema>;
      const headerBuf = Buffer.from(body.header_base64, 'base64');
      const sigCheck = validateFileSignature(headerBuf, body.mime_type);

      if (!sigCheck.valid) {
        if (isDatabaseConnected()) {
          await SecurityEventModel.create({
            event_type: 'malware_detected',
            severity: 'high',
            route: '/api/v1/vault/documents/validate-and-register',
            ip_hash: hashIpForAudit(req.ip),
            note: sigCheck.reason ?? 'Invalid file signature rejected',
          });
        }
        res.status(400).json({ error: sigCheck.reason });
        return;
      }

      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }

      const storageKey = generateOpaqueStorageKey();
      const doc = await DocumentMetadataModel.create({
        owner_id: req.user!.sub,
        category: body.category,
        display_name: sanitizeDisplayFilename(body.filename),
        storage_key: storageKey,
        mime_type: body.mime_type,
        byte_size: body.byte_size,
        sha256: sha256Hex(headerBuf),
        scan_status: 'pending', // Must remain quarantined until ClamAV scan clears it
      });

      await AuditLogModel.create({
        actor_id: req.user!.sub,
        action: 'vault.document.register',
        target_collection: 'document_metadata',
        target_id: String(doc._id),
        outcome: 'success',
        ip_hash: hashIpForAudit(req.ip),
      });

      res.status(201).json({ data: doc });
    } catch (err) {
      next(err);
    }
  }
);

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
      const doc = await DocumentMetadataModel.findOne({
        _id: docId,
        owner_id: req.user!.sub,
        is_deleted: false,
      });

      if (!doc) {
        res.status(404).json({ error: 'Document not found or access denied' });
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

vaultRouter.delete(
  '/documents/:id',
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }
      const docId = String(req.params.id);
      const doc = await DocumentMetadataModel.findOneAndUpdate(
        { _id: docId, owner_id: req.user!.sub, is_deleted: false },
        { $set: { is_deleted: true } },
        { new: true }
      );
      if (!doc) {
        res.status(404).json({ error: 'Document not found or access denied' });
        return;
      }

      await AuditLogModel.create({
        actor_id: req.user!.sub,
        action: 'vault.document.delete',
        target_collection: 'document_metadata',
        target_id: docId,
        outcome: 'success',
        ip_hash: hashIpForAudit(req.ip),
      });

      res.json({ message: 'Document marked deleted and queued for secure object wipe' });
    } catch (err) {
      next(err);
    }
  }
);
