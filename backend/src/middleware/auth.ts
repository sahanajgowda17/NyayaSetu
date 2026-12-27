import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export type UserRole =
  | 'citizen_vault'
  | 'content_editor'
  | 'verifier'
  | 'security_admin'
  | 'super_admin';

export const PRIVILEGED_ROLES: UserRole[] = [
  'content_editor',
  'verifier',
  'security_admin',
  'super_admin',
];

export interface AuthPayload {
  sub: string;
  email: string;
  roles: UserRole[];
  sid?: string;
  mfa_verified?: boolean;
  auth_at?: number; // epoch seconds for fresh-auth checks
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

export const AUTH_COOKIE_NAME = 'nyayasetu_session';
export const REFRESH_COOKIE_NAME = 'nyayasetu_refresh';

export function isPrivilegedUser(roles: UserRole[]): boolean {
  return roles.some((r) => PRIVILEGED_ROLES.includes(r));
}

export function signSessionToken(payload: AuthPayload): string {
  return jwt.sign(
    {
      ...payload,
      auth_at: payload.auth_at ?? Math.floor(Date.now() / 1000),
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
      algorithm: 'HS256',
      issuer: 'nyayasetu-api',
    }
  );
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : undefined;
  const token = cookieToken ?? bearerToken;

  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'nyayasetu-api',
    }) as AuthPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const hasRole = req.user.roles.some(
      (role) => role === 'super_admin' || allowedRoles.includes(role)
    );
    if (!hasRole) {
      res.status(403).json({ error: 'Forbidden: insufficient role permissions' });
      return;
    }
    next();
  };
}

/**
 * Enforces TOTP MFA for privileged admin accounts in production.
 * (In test/dev without enrolled MFA, non-privileged citizens are unaffected.)
 */
export function requireMfaForPrivileged(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (
    env.NODE_ENV === 'production' &&
    isPrivilegedUser(req.user.roles) &&
    !req.user.mfa_verified
  ) {
    res.status(403).json({
      error: 'MFA verification is required for privileged administrator actions.',
      code: 'MFA_REQUIRED',
    });
    return;
  }
  next();
}

/** Ensures sensitive actions occur within `maxAgeSeconds` of password/MFA authentication. */
export function requireFreshAuth(maxAgeSeconds = 600) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user?.auth_at) {
      res.status(401).json({ error: 'Fresh authentication required.' });
      return;
    }
    const age = Math.floor(Date.now() / 1000) - req.user.auth_at;
    if (age > maxAgeSeconds) {
      res.status(401).json({
        error: 'Please sign in again to perform this sensitive security action.',
        code: 'FRESH_AUTH_REQUIRED',
      });
      return;
    }
    next();
  };
}
