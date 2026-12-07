import path from 'path';
import dotenv from 'dotenv';

// Load variables from server/.env reliably regardless of working directory
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

function parseAllowedOrigins(rawValue: string | undefined): string[] {
  const value = rawValue && rawValue.trim().length > 0 ? rawValue : 'http://localhost:5173';
  return value
    .split(',')
    .map(normalizeOrigin)
    .filter((origin) => origin.length > 0);
}

function parseCookieSameSite(rawValue: string | undefined): 'lax' | 'strict' | 'none' {
  const normalized = rawValue?.trim().toLowerCase();
  if (normalized === 'strict' || normalized === 'none' || normalized === 'lax') {
    return normalized;
  }
  return 'lax';
}

const allowedOrigins = parseAllowedOrigins(process.env.CLIENT_URL);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: allowedOrigins[0] || 'http://localhost:5173',
  allowedOrigins,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'smart_emergency_sos',
    ssl: process.env.DB_SSL === 'true',
    sslRejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
  },
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  authCookieName: 'sos_auth_token',
  cookieSameSite: parseCookieSameSite(process.env.COOKIE_SAME_SITE),
  demoModeDefault: process.env.DEMO_MODE_DEFAULT !== 'false',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Smart Emergency SOS <no-reply@smartsos.local>',
  },
};

/**
 * Ensures a valid JWT secret is configured before signing or verifying tokens.
 */
export function getJwtSecret(): string {
  if (!env.jwtSecret || env.jwtSecret === 'replace_with_a_long_random_secret_key') {
    throw new Error('JWT_SECRET is not configured in server/.env');
  }
  return env.jwtSecret;
}
