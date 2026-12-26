import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { isDatabaseConnected } from '../config/db.js';
import {
  AUTH_COOKIE_NAME,
  type AuthenticatedRequest,
  requireAuth,
  signSessionToken,
  type UserRole,
} from '../middleware/auth.js';
import { authRateLimiter, validateBody } from '../middleware/security.js';
import { AuditLogModel, SecurityEventModel, UserModel } from '../models/index.js';
import { hashIpForAudit, verifyPassword } from '../utils/security.js';

export const authRouter = Router();

const LoginSchema = z
  .object({
    email: z.string().email().max(254),
    password: z.string().min(8).max(128),
  })
  .strict();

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

      const { email, password } = req.body as z.infer<typeof LoginSchema>;
      const normalizedEmail = email.toLowerCase().trim();
      const ipHash = hashIpForAudit(req.ip);

      const user = await UserModel.findOne({ email: normalizedEmail, is_active: true });
      const valid = user ? await verifyPassword(password, user.password_hash) : false;

      if (!user || !valid) {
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

      const roles = user.roles as UserRole[];
      const token = signSessionToken({
        sub: String(user._id),
        email: user.email,
        roles,
      });

      res.cookie(AUTH_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'strict',
        secure: env.NODE_ENV === 'production',
        maxAge: 30 * 60 * 1000,
      });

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
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'strict',
    secure: env.NODE_ENV === 'production',
  });
  res.json({ message: 'Signed out cleanly' });
});

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    user: {
      id: req.user?.sub,
      email: req.user?.email,
      roles: req.user?.roles ?? [],
    },
  });
});
