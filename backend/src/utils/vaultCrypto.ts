import crypto from 'node:crypto';
import { env } from '../config/env.js';

export const ALLOWED_VAULT_TYPES = {
  'application/pdf': { ext: 'pdf', signature: Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]) }, // %PDF-
  'image/png': { ext: 'png', signature: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  'image/jpeg': { ext: 'jpg', signature: Buffer.from([0xff, 0xd8, 0xff]) },
} as const;

export type AllowedMimeType = keyof typeof ALLOWED_VAULT_TYPES;

export const MAX_VAULT_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Inspect leading magic bytes — never trust file extensions or browser Content-Type headers.
 */
export function validateFileSignature(
  headerBytes: Buffer,
  declaredMime: string
): { valid: boolean; reason?: string } {
  if (!(declaredMime in ALLOWED_VAULT_TYPES)) {
    return { valid: false, reason: 'File type not permitted. Allowed: PDF, PNG, JPEG.' };
  }
  const spec = ALLOWED_VAULT_TYPES[declaredMime as AllowedMimeType];
  if (headerBytes.length < spec.signature.length) {
    return { valid: false, reason: 'File header is too short to verify signature.' };
  }
  const slice = headerBytes.subarray(0, spec.signature.length);
  if (!slice.equals(spec.signature)) {
    return {
      valid: false,
      reason: `File signature mismatch: content bytes do not match declared ${declaredMime}.`,
    };
  }
  return { valid: true };
}

/**
 * Strip path traversal characters, quotes, and control bytes from display filenames.
 */
export function sanitizeDisplayFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? 'document';
  const cleaned = base.replace(/[^a-zA-Z0-9._ -]/g, '_').replace(/\.{2,}/g, '.').trim();
  return cleaned.slice(0, 120) || 'document';
}

export function generateOpaqueStorageKey(): string {
  return `vault/${crypto.randomUUID()}`;
}

export function sha256Hex(input: Buffer | string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function generateShareToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  return { rawToken, tokenHash: sha256Hex(rawToken) };
}

/**
 * Derive a 32-byte master key (KEK) from dedicated VAULT_MASTER_KEY.
 * Strictly separated from JWT_SECRET (fails closed in production if missing).
 * In production, prefer wrapping DEKs through a managed KMS (AWS KMS / Cloud KMS / Vault).
 */
function deriveMasterKek(overrideSecret?: string): Buffer {
  const material = overrideSecret ?? process.env.VAULT_MASTER_KEY ?? env.VAULT_MASTER_KEY;
  if (!material || material.length < 16) {
    if (env.NODE_ENV === 'production') {
      throw new Error('VAULT_MASTER_KEY is not configured for production encryption.');
    }
    // Explicit dev/test fallback — never reuses JWT_SECRET.
    return crypto.createHash('sha256').update('nyayasetu-dev-only-vault-kek-do-not-use-in-prod').digest();
  }
  return crypto.createHash('sha256').update(`nyayasetu-kek:${material}`).digest();
}

export interface EnvelopeEncryptedBlob {
  ciphertext: Buffer;
  contentIv: string;
  contentTag: string;
  wrappedDek: string;
  dekIv: string;
  dekTag: string;
}

/**
 * AES-256-GCM envelope encryption: each document uses a unique random DEK,
 * which is itself encrypted by the dedicated master KEK.
 */
export function encryptEnvelope(
  plaintext: Buffer,
  masterSecretOverride?: string
): EnvelopeEncryptedBlob {
  const kek = deriveMasterKek(masterSecretOverride);
  const dek = crypto.randomBytes(32);

  try {
    const contentIv = crypto.randomBytes(12);
    const contentCipher = crypto.createCipheriv('aes-256-gcm', dek, contentIv);
    const ciphertext = Buffer.concat([contentCipher.update(plaintext), contentCipher.final()]);
    const contentTag = contentCipher.getAuthTag();

    const dekIv = crypto.randomBytes(12);
    const dekCipher = crypto.createCipheriv('aes-256-gcm', kek, dekIv);
    const wrappedDek = Buffer.concat([dekCipher.update(dek), dekCipher.final()]);
    const dekTag = dekCipher.getAuthTag();

    return {
      ciphertext,
      contentIv: contentIv.toString('base64'),
      contentTag: contentTag.toString('base64'),
      wrappedDek: wrappedDek.toString('base64'),
      dekIv: dekIv.toString('base64'),
      dekTag: dekTag.toString('base64'),
    };
  } finally {
    // Zero plaintext DEK bytes in memory as soon as encryption completes
    dek.fill(0);
  }
}

export function decryptEnvelope(
  blob: EnvelopeEncryptedBlob,
  masterSecretOverride?: string
): Buffer {
  const kek = deriveMasterKek(masterSecretOverride);

  const dekDecipher = crypto.createDecipheriv(
    'aes-256-gcm',
    kek,
    Buffer.from(blob.dekIv, 'base64')
  );
  dekDecipher.setAuthTag(Buffer.from(blob.dekTag, 'base64'));
  const dek = Buffer.concat([
    dekDecipher.update(Buffer.from(blob.wrappedDek, 'base64')),
    dekDecipher.final(),
  ]);

  try {
    const contentDecipher = crypto.createDecipheriv(
      'aes-256-gcm',
      dek,
      Buffer.from(blob.contentIv, 'base64')
    );
    contentDecipher.setAuthTag(Buffer.from(blob.contentTag, 'base64'));
    return Buffer.concat([contentDecipher.update(blob.ciphertext), contentDecipher.final()]);
  } finally {
    dek.fill(0);
  }
}
