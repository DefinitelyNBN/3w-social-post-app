/**
 * Central place for environment driven config so a missing secret fails loudly
 * at boot instead of quietly falling back to something insecure in production.
 */
const isProduction = process.env.NODE_ENV === 'production';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (isProduction) {
    throw new Error('JWT_SECRET must be set (16+ characters) when NODE_ENV=production.');
  }
  // Local/dev convenience only.
  return 'dev-only-insecure-secret-change-me';
}

export const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
