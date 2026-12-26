import crypto from 'node:crypto';

/**
 * Password hashing using Node.js built-in crypto.scrypt with OWASP-recommended
 * parameters (N=16384, r=8, p=1) and constant-time verification.
 * Chosen over native C++ bindings (e.g. argon2) so it builds reliably on
 * Windows, Linux, and Docker with zero native compilation issues.
 */
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, keyLen: 64 };

export function hashPassword(plainPassword: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(
      plainPassword,
      salt,
      SCRYPT_PARAMS.keyLen,
      { N: SCRYPT_PARAMS.N, r: SCRYPT_PARAMS.r, p: SCRYPT_PARAMS.p },
      (err, derivedKey) => {
        if (err) return reject(err);
        resolve(
          `scrypt$${SCRYPT_PARAMS.N}$${SCRYPT_PARAMS.r}$${SCRYPT_PARAMS.p}$${salt}$${derivedKey.toString('hex')}`
        );
      }
    );
  });
}

export function verifyPassword(plainPassword: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve) => {
    const parts = storedHash.split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') {
      return resolve(false);
    }
    const N = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    const salt = parts[4];
    const hashHex = parts[5];

    if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p) || !salt || !hashHex) {
      return resolve(false);
    }

    const expectedBuf = Buffer.from(hashHex, 'hex');
    crypto.scrypt(
      plainPassword,
      salt,
      expectedBuf.length,
      { N, r, p },
      (err, derivedKey) => {
        if (err || derivedKey.length !== expectedBuf.length) {
          return resolve(false);
        }
        resolve(crypto.timingSafeEqual(derivedKey, expectedBuf));
      }
    );
  });
}

export function hashIpForAudit(ip: string | undefined): string {
  if (!ip) return 'unknown';
  return crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
}
