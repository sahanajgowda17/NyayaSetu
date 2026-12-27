import { Schema, model } from 'mongoose';

/**
 * Server-side session registry supporting refresh-token rotation,
 * reuse detection, device listing, and instant logout/revocation.
 */
const UserSessionSchema = new Schema(
  {
    user_id: { type: String, required: true, index: true },
    family_id: { type: String, required: true, index: true },
    refresh_token_hash: { type: String, required: true, unique: true, select: false },
    user_agent: { type: String, default: '' },
    ip_hash: { type: String, default: 'unknown' },
    mfa_verified: { type: Boolean, default: false },
    last_auth_at: { type: Date, required: true, default: () => new Date() },
    expires_at: { type: Date, required: true },
    revoked_at: { type: Date, default: null, index: true },
  },
  { timestamps: true, collection: 'user_sessions' }
);
UserSessionSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

/**
 * Single-use expiring password reset tokens (stores SHA-256 hash only).
 */
const PasswordResetTokenSchema = new Schema(
  {
    user_id: { type: String, required: true, index: true },
    token_hash: { type: String, required: true, unique: true, select: false },
    expires_at: { type: Date, required: true },
    used_at: { type: Date, default: null },
  },
  { timestamps: true, collection: 'password_reset_tokens' }
);
PasswordResetTokenSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export const UserSessionModel = model('UserSession', UserSessionSchema);
export const PasswordResetTokenModel = model('PasswordResetToken', PasswordResetTokenSchema);
