import { Router } from 'express';
import { z } from 'zod';
import { isDatabaseConnected } from '../config/db.js';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireMfaForPrivileged,
  requireRole,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import {
  AdminActivityModel,
  AuditLogModel,
  LegalAidOfficeModel,
  LegalRightModel,
  LegalSourceModel,
  SecurityEventModel,
} from '../models/index.js';
import { hashIpForAudit } from '../utils/security.js';

export const adminRouter = Router();

// Every admin route requires a valid authenticated session + MFA in prod (deny-by-default)
adminRouter.use(requireAuth, requireMfaForPrivileged);

const VerifyOfficeSchema = z
  .object({
    verification_status: z.enum(['verified', 'needs_verification']),
    address: z.string().max(400).nullable().optional(),
    phone: z.string().max(80).nullable().optional(),
    email: z.string().email().max(254).nullable().optional(),
    timings: z.string().max(120).nullable().optional(),
    lat: z.number().min(-90).max(90).nullable().optional(),
    lng: z.number().min(-180).max(180).nullable().optional(),
    justification: z.string().min(5).max(300),
  })
  .strict();

adminRouter.get(
  '/overview',
  requireRole('content_editor', 'verifier', 'security_admin'),
  async (_req, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }

      const [
        totalRights,
        totalSources,
        verifiedOffices,
        pendingOffices,
        recentSecurityEvents,
      ] = await Promise.all([
        LegalRightModel.countDocuments(),
        LegalSourceModel.countDocuments(),
        LegalAidOfficeModel.countDocuments({
          verification_status: { $in: ['verified', 'verified_portal_root'] },
        }),
        LegalAidOfficeModel.countDocuments({
          verification_status: 'needs_verification',
        }),
        SecurityEventModel.countDocuments(),
      ]);

      // Zero PII analytics — only aggregate public content & security counts
      res.json({
        metrics: {
          totalRights,
          totalSources,
          verifiedOffices,
          pendingOffices,
          recentSecurityEvents,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/legal-aid/:id/verify',
  requireRole('verifier'),
  validateBody(VerifyOfficeSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }

      const officeId = String(req.params.id);
      const body = req.body as z.infer<typeof VerifyOfficeSchema>;
      const updated = await LegalAidOfficeModel.findOneAndUpdate(
        { id: officeId },
        {
          $set: {
            verification_status: body.verification_status,
            last_verified_at:
              body.verification_status === 'verified'
                ? new Date().toISOString().slice(0, 10)
                : null,
            ...(body.address !== undefined ? { address: body.address } : {}),
            ...(body.phone !== undefined ? { phone: body.phone } : {}),
            ...(body.email !== undefined ? { email: body.email } : {}),
            ...(body.timings !== undefined ? { timings: body.timings } : {}),
            ...(body.lat !== undefined ? { lat: body.lat } : {}),
            ...(body.lng !== undefined ? { lng: body.lng } : {}),
          },
        },
        { new: true }
      ).lean();

      if (!updated) {
        res.status(404).json({ error: 'Legal aid office record not found' });
        return;
      }

      const actorId = req.user?.sub ?? 'unknown';
      await Promise.all([
        AdminActivityModel.create({
          actor_id: actorId,
          target_collection: 'legal_aid_contacts',
          target_id: officeId,
          summary: `Set verification_status=${body.verification_status}`,
          justification: body.justification,
        }),
        AuditLogModel.create({
          actor_id: actorId,
          action: 'legal_aid.verify',
          target_collection: 'legal_aid_contacts',
          target_id: officeId,
          outcome: 'success',
          ip_hash: hashIpForAudit(req.ip),
        }),
      ]);

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get(
  '/security-events',
  requireRole('security_admin'),
  async (_req, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }

      const events = await SecurityEventModel.find()
        .sort({ createdAt: -1 })
        .limit(50)
        .select('-__v')
        .lean();

      res.json({ data: events });
    } catch (err) {
      next(err);
    }
  }
);
