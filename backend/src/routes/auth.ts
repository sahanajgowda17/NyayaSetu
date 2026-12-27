import crypto from 'node:crypto';
import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { isDatabaseConnected } from '../config/db.js';
import { env } from '../config/env.js';
import {
  AUTH_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  type AuthenticatedRequest,
  isPrivilegedUser,
  requireAuth,
  requireFreshAuth,
  signSessionToken,
  type UserRole,
} from '../middleware/auth.js';
import { authRateLimiter, validateBody } from '../middleware/security.js';
import { PasswordResetTokenModel, UserSessionModel } from '../models/auth.js';
import { AuditLogModel, SecurityEventModel, UserModel } from '../models/index.js';
import { hashIpForAudit, hashPassword, verifyPassword } from '../utils/security.js';
import { sendPasswordResetEmail } from '../services/emailService.js';
import { buildOtpAuthUri, generateTotpSecret, verifyTotpCode } from '../utils/totp.js';
import {
  decryptEnvelope,
  encryptEnvelope,
  type EnvelopeEncryptedBlob,
  sha256Hex,
} from '../utils/vaultCrypto.js';

export const authRouter = Router();

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

const RegisterSchema = z
  .object({
    email: z.string().email().max(254),
    password: z
      .string()
      .min(10, 'Password must be at least 10 characters long')
      .max(128),
  })
  .strict(); // Rejects any attempt to supply `roles` (prevents privilege escalation)

const LoginSchema = z
  .object({
    email: z.string().email().max(254),
    password: z.string().min(8).max(128),
    totp_code: z.string().regex(/^\d{6}$/).optional(),
  })
  .strict();

const TotpConfirmSchema = z
  .object({
    totp_code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit authenticator code'),
  })
  .strict();

const ResetRequestSchema = z
  .object({
    email: z.string().email().max(254),
  })
  .strict();

const ResetConfirmSchema = z
  .object({
    token: z.string().min(32).max(128),
    new_password: z.string().min(10).max(128),
  })
  .strict();

function serializeSecretBlob(secret: string): string {
  const blob = encryptEnvelope(Buffer.from(secret, 'utf8'));
  return JSON.stringify({
    ciphertext: blob.ciphertext.toString('base64'),
    contentIv: blob.contentIv,
    contentTag: blob.contentTag,
    wrappedDek: blob.wrappedDek,
    dekIv: blob.dekIv,
    dekTag: blob.dekTag,
  });
}

function deserializeSecretBlob(serialized: string): string {
  const parsed = JSON.parse(serialized) as {
    ciphertext: string;
    contentIv: string;
    contentTag: string;
    wrappedDek: string;
    dekIv: string;
    dekTag: string;
  };
  const blob: EnvelopeEncryptedBlob = {
    ciphertext: Buffer.from(parsed.ciphertext, 'base64'),
    contentIv: parsed.contentIv,
    contentTag: parsed.contentTag,
    wrappedDek: parsed.wrappedDek,
    dekIv: parsed.dekIv,
    dekTag: parsed.dekTag,
  };
  return decryptEnvelope(blob).toString('utf8');
}

function setAuthCookies(
  res: import('express').Response,
  accessToken: string,
  refreshToken: string
): void {
  const secure = env.NODE_ENV === 'production';
  res.cookie(AUTH_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    maxAge: 30 * 60 * 1000,
  });
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/api/v1/auth',
    maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  });
}

function clearAuthCookies(res: import('express').Response): void {
  const secure = env.NODE_ENV === 'production';
  res.clearCookie(AUTH_COOKIE_NAME, { httpOnly: true, sameSite: 'strict', secure });
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/api/v1/auth',
  });
}

/** Secure citizen account registration (strictly locked to citizen_vault role). */
authRouter.post(
  '/register',
  authRateLimiter,
  validateBody(RegisterSchema),
  async (req, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }

      const { email, password } = req.body as z.infer<typeof RegisterSchema>;
      const normalizedEmail = email.toLowerCase().trim();
      const existing = await UserModel.findOne({ email: normalizedEmail }).lean();
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = await hashPassword(password);
      const user = await UserModel.create({
        email: normalizedEmail,
        password_hash: passwordHash,
        // Hard-coded least privilege — users can never self-assign admin roles
        roles: ['citizen_vault'],
        mfa_enabled: false,
      });

      await AuditLogModel.create({
        actor_id: String(user._id),
        action: 'auth.register',
        target_collection: 'users',
        target_id: String(user._id),
        outcome: 'success',
        ip_hash: hashIpForAudit(req.ip),
      });

      res.status(201).json({
        user: {
          id: String(user._id),
          email: user.email,
          roles: ['citizen_vault'],
          mfa_enabled: false,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/login',
  authRateLimiter,
  validateBody(LoginSchema),
  async (req, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({
          error: 'Authentication unavailable: database is not connected.',
        });
        return;
      }

      const { email, password, totp_code } = req.body as z.infer<typeof LoginSchema>;
      const normalizedEmail = email.toLowerCase().trim();
      const ipHash = hashIpForAudit(req.ip);

      const user = await UserModel.findOne({ email: normalizedEmail, is_active: true }).select(
        '+password_hash +mfa_secret_enc'
      );

      // Progressive account lockout check
      if (user?.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
        await SecurityEventModel.create({
          event_type: 'rate_limit_hit',
          severity: 'high',
          route: '/api/v1/auth/login',
          ip_hash: ipHash,
          note: 'Login attempt against temporarily locked account',
        });
        res.status(423).json({
          error: 'Account temporarily locked after multiple failed attempts. Try again later.',
        });
        return;
      }

      const valid = user ? await verifyPassword(password, user.password_hash) : false;

      if (!user || !valid) {
        if (user) {
          const nextAttempts = (user.failed_login_count ?? 0) + 1;
          const lockedUntil =
            nextAttempts >= MAX_FAILED_ATTEMPTS
              ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
              : null;
          await UserModel.updateOne(
            { _id: user._id },
            { $set: { failed_login_count: nextAttempts, locked_until: lockedUntil } }
          );
        }
        await SecurityEventModel.create({
          event_type: 'login_failed',
          severity: 'medium',
          route: '/api/v1/auth/login',
          ip_hash: ipHash,
          note: 'Invalid email or password attempt',
        });
        res.status(401).json({ error: 'Invalid credentials' });
        return;
      }

      let mfaVerified = false;
      if (user.mfa_enabled && user.mfa_secret_enc) {
        if (!totp_code) {
          res.status(401).json({
            error: 'Two-factor authenticator code required.',
            code: 'MFA_CODE_REQUIRED',
          });
          return;
        }
        const secret = deserializeSecretBlob(user.mfa_secret_enc);
        if (!verifyTotpCode(secret, totp_code)) {
          await SecurityEventModel.create({
            event_type: 'login_failed',
            severity: 'high',
            route: '/api/v1/auth/login',
            ip_hash: ipHash,
            note: 'Invalid TOTP MFA code attempt',
          });
          res.status(401).json({ error: 'Invalid authenticator code.' });
          return;
        }
        mfaVerified = true;
      }

      // Reset lockout counter on successful login
      await UserModel.updateOne(
        { _id: user._id },
        { $set: { failed_login_count: 0, locked_until: null } }
      );

      const roles = user.roles as UserRole[];
      const familyId = crypto.randomUUID();
      const rawRefresh = crypto.randomBytes(32).toString('base64url');
      const expiresAt = new Date(
        Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000
      );

      const session = await UserSessionModel.create({
        user_id: String(user._id),
        family_id: familyId,
        refresh_token_hash: sha256Hex(rawRefresh),
        user_agent: String(req.headers['user-agent'] ?? '').slice(0, 200),
        ip_hash: ipHash,
        mfa_verified: mfaVerified,
        last_auth_at: new Date(),
        expires_at: expiresAt,
      });

      const accessToken = signSessionToken({
        sub: String(user._id),
        email: user.email,
        roles,
        sid: String(session._id),
        mfa_verified: mfaVerified,
      });

      setAuthCookies(res, accessToken, rawRefresh);

      await AuditLogModel.create({
        actor_id: String(user._id),
        action: 'auth.login',
        target_collection: 'users',
        target_id: String(user._id),
        outcome: 'success',
        ip_hash: ipHash,
      });

      res.json({
        user: {
          id: String(user._id),
          email: user.email,
          roles,
          mfa_enabled: user.mfa_enabled,
          mfa_enrollment_recommended: isPrivilegedUser(roles) && !user.mfa_enabled,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * Refresh-token rotation with reuse detection:
 * If a revoked/used refresh token is presented, the entire session family is revoked.
 */
authRouter.post('/refresh', authRateLimiter, async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ error: 'Database is not connected.' });
      return;
    }

    const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (!rawRefresh || rawRefresh.length < 32) {
      res.status(401).json({ error: 'Missing refresh session.' });
      return;
    }

    const refreshHash = sha256Hex(rawRefresh);
    const existing = await UserSessionModel.findOne({ refresh_token_hash: refreshHash }).lean();

    if (!existing) {
      clearAuthCookies(res);
      res.status(401).json({ error: 'Invalid refresh session.' });
      return;
    }

    if (existing.revoked_at) {
      // Reuse detected — revoke entire session family immediately
      await UserSessionModel.updateMany(
        { family_id: existing.family_id, revoked_at: null },
        { $set: { revoked_at: new Date() } }
      );
      await SecurityEventModel.create({
        event_type: 'unauthorized_access',
        severity: 'critical',
        route: '/api/v1/auth/refresh',
        ip_hash: hashIpForAudit(req.ip),
        note: 'Refresh token reuse detected; session family revoked',
      });
      clearAuthCookies(res);
      res.status(401).json({ error: 'Session revoked for security. Please sign in again.' });
      return;
    }

    if (new Date(existing.expires_at).getTime() <= Date.now()) {
      clearAuthCookies(res);
      res.status(401).json({ error: 'Refresh session expired.' });
      return;
    }

    const user = await UserModel.findOne({ _id: existing.user_id, is_active: true }).lean();
    if (!user) {
      clearAuthCookies(res);
      res.status(401).json({ error: 'Account unavailable.' });
      return;
    }

    // Rotate token atomically
    await UserSessionModel.updateOne(
      { _id: existing._id },
      { $set: { revoked_at: new Date() } }
    );

    const newRawRefresh = crypto.randomBytes(32).toString('base64url');
    const newSession = await UserSessionModel.create({
      user_id: String(user._id),
      family_id: existing.family_id,
      refresh_token_hash: sha256Hex(newRawRefresh),
      user_agent: String(req.headers['user-agent'] ?? '').slice(0, 200),
      ip_hash: hashIpForAudit(req.ip),
      mfa_verified: existing.mfa_verified,
      last_auth_at: existing.last_auth_at,
      expires_at: new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000),
    });

    const roles = user.roles as UserRole[];
    const accessToken = signSessionToken({
      sub: String(user._id),
      email: user.email,
      roles,
      sid: String(newSession._id),
      mfa_verified: existing.mfa_verified,
      auth_at: Math.floor(new Date(existing.last_auth_at).getTime() / 1000),
    });

    setAuthCookies(res, accessToken, newRawRefresh);
    res.json({ rotated: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (rawRefresh && isDatabaseConnected()) {
      await UserSessionModel.updateOne(
        { refresh_token_hash: sha256Hex(rawRefresh), revoked_at: null },
        { $set: { revoked_at: new Date() } }
      );
    }
    clearAuthCookies(res);
    res.json({ message: 'Signed out cleanly' });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout-all', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ error: 'Database is not connected.' });
      return;
    }
    await UserSessionModel.updateMany(
      { user_id: req.user!.sub, revoked_at: null },
      { $set: { revoked_at: new Date() } }
    );
    clearAuthCookies(res);
    await AuditLogModel.create({
      actor_id: req.user!.sub,
      action: 'auth.logout_all',
      target_collection: 'user_sessions',
      target_id: req.user!.sub,
      outcome: 'success',
      ip_hash: hashIpForAudit(req.ip),
    });
    res.json({ message: 'All active sessions revoked.' });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    user: {
      id: req.user?.sub,
      email: req.user?.email,
      roles: req.user?.roles ?? [],
      mfa_verified: Boolean(req.user?.mfa_verified),
    },
  });
});

authRouter.get('/sessions', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ error: 'Database is not connected.' });
      return;
    }
    const sessions = await UserSessionModel.find({
      user_id: req.user!.sub,
      revoked_at: null,
    })
      .select('-__v')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: sessions });
  } catch (err) {
    next(err);
  }
});

authRouter.post(
  '/sessions/:sessionId/revoke',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }
      const sid = String(req.params.sessionId);
      if (!mongoose.Types.ObjectId.isValid(sid)) {
        res.status(400).json({ error: 'Invalid session ID.' });
        return;
      }
      const updated = await UserSessionModel.findOneAndUpdate(
        { _id: sid, user_id: req.user!.sub, revoked_at: null },
        { $set: { revoked_at: new Date() } },
        { new: true }
      ).lean();
      if (!updated) {
        res.status(404).json({ error: 'Active session not found.' });
        return;
      }
      res.json({ message: 'Session revoked.' });
    } catch (err) {
      next(err);
    }
  }
);

/** Begin TOTP MFA enrollment (requires fresh auth). */
authRouter.post(
  '/mfa/enroll',
  requireAuth,
  requireFreshAuth(600),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }
      const secret = generateTotpSecret();
      await UserModel.updateOne(
        { _id: req.user!.sub },
        { $set: { mfa_pending_secret_enc: serializeSecretBlob(secret) } }
      );
      res.json({
        secret, // Shown ONCE during enrollment so user can add to authenticator app
        otpauth_uri: buildOtpAuthUri(req.user!.email, secret),
      });
    } catch (err) {
      next(err);
    }
  }
);

/** Confirm TOTP MFA enrollment with a valid 6-digit code. */
authRouter.post(
  '/mfa/confirm',
  requireAuth,
  validateBody(TotpConfirmSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }
      const { totp_code } = req.body as z.infer<typeof TotpConfirmSchema>;
      const user = await UserModel.findOne({ _id: req.user!.sub }).select(
        '+mfa_pending_secret_enc'
      );
      if (!user?.mfa_pending_secret_enc) {
        res.status(400).json({ error: 'No pending MFA enrollment found.' });
        return;
      }
      const secret = deserializeSecretBlob(user.mfa_pending_secret_enc);
      if (!verifyTotpCode(secret, totp_code)) {
        res.status(400).json({ error: 'Invalid authenticator code.' });
        return;
      }
      await UserModel.updateOne(
        { _id: user._id },
        {
          $set: {
            mfa_enabled: true,
            mfa_secret_enc: user.mfa_pending_secret_enc,
            mfa_pending_secret_enc: null,
          },
        }
      );
      await AuditLogModel.create({
        actor_id: String(user._id),
        action: 'auth.mfa.enabled',
        target_collection: 'users',
        target_id: String(user._id),
        outcome: 'success',
        ip_hash: hashIpForAudit(req.ip),
      });
      res.json({ message: 'TOTP MFA enabled successfully.' });
    } catch (err) {
      next(err);
    }
  }
);

/** Disable MFA (requires fresh auth + valid live TOTP code). */
authRouter.post(
  '/mfa/disable',
  requireAuth,
  requireFreshAuth(600),
  validateBody(TotpConfirmSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }
      const { totp_code } = req.body as z.infer<typeof TotpConfirmSchema>;
      const user = await UserModel.findOne({ _id: req.user!.sub }).select('+mfa_secret_enc');
      if (!user?.mfa_enabled || !user.mfa_secret_enc) {
        res.status(400).json({ error: 'MFA is not currently enabled.' });
        return;
      }
      const secret = deserializeSecretBlob(user.mfa_secret_enc);
      if (!verifyTotpCode(secret, totp_code)) {
        res.status(400).json({ error: 'Invalid authenticator code.' });
        return;
      }
      await UserModel.updateOne(
        { _id: user._id },
        { $set: { mfa_enabled: false, mfa_secret_enc: null } }
      );
      await AuditLogModel.create({
        actor_id: String(user._id),
        action: 'auth.mfa.disabled',
        target_collection: 'users',
        target_id: String(user._id),
        outcome: 'success',
        ip_hash: hashIpForAudit(req.ip),
      });
      res.json({ message: 'MFA disabled.' });
    } catch (err) {
      next(err);
    }
  }
);

/** Password reset request — never reveals whether the email exists. */
authRouter.post(
  '/password-reset/request',
  authRateLimiter,
  validateBody(ResetRequestSchema),
  async (req, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }
      const { email } = req.body as z.infer<typeof ResetRequestSchema>;
      const user = await UserModel.findOne({ email: email.toLowerCase().trim() }).lean();
      if (user) {
        const rawToken = crypto.randomBytes(32).toString('base64url');
        await PasswordResetTokenModel.create({
          user_id: String(user._id),
          token_hash: sha256Hex(rawToken),
          expires_at: new Date(Date.now() + 30 * 60 * 1000),
        });
        await AuditLogModel.create({
          actor_id: String(user._id),
          action: 'auth.password_reset.requested',
          target_collection: 'password_reset_tokens',
          target_id: String(user._id),
          outcome: 'success',
          ip_hash: hashIpForAudit(req.ip),
        });
        // Deliver via configured HTTPS email provider (never return raw token in HTTP response)
        await sendPasswordResetEmail(user.email, rawToken).catch(() => undefined);
      }
      res.json({
        message:
          'If an account matches that email, a password reset link will be sent through the configured email service.',
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/password-reset/confirm',
  authRateLimiter,
  validateBody(ResetConfirmSchema),
  async (req, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        res.status(503).json({ error: 'Database is not connected.' });
        return;
      }
      const { token, new_password } = req.body as z.infer<typeof ResetConfirmSchema>;
      const record = await PasswordResetTokenModel.findOne({
        token_hash: sha256Hex(token),
        used_at: null,
      }).lean();

      if (!record || new Date(record.expires_at).getTime() <= Date.now()) {
        res.status(400).json({ error: 'Invalid or expired reset token.' });
        return;
      }

      const passwordHash = await hashPassword(new_password);
      await UserModel.updateOne(
        { _id: record.user_id },
        {
          $set: {
            password_hash: passwordHash,
            password_changed_at: new Date(),
            failed_login_count: 0,
            locked_until: null,
          },
        }
      );
      await PasswordResetTokenModel.updateOne(
        { _id: record._id },
        { $set: { used_at: new Date() } }
      );
      // Force re-login on all devices after password reset
      await UserSessionModel.updateMany(
        { user_id: record.user_id, revoked_at: null },
        { $set: { revoked_at: new Date() } }
      );

      clearAuthCookies(res);
      res.json({ message: 'Password updated. All active sessions have been revoked.' });
    } catch (err) {
      next(err);
    }
  }
);
