import { Response } from 'express';
import jwt from 'jsonwebtoken';
import { env, getJwtSecret } from '../config/env';
import { AuthJwtPayload } from '../types/auth';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function signAuthToken(payload: AuthJwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAuthToken(token: string): AuthJwtPayload {
  const decoded = jwt.verify(token, getJwtSecret());
  if (typeof decoded === 'string' || typeof decoded.userId !== 'number' || typeof decoded.email !== 'string') {
    throw new Error('Invalid token payload');
  }
  return {
    userId: decoded.userId,
    email: decoded.email,
  };
}

function getCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  const sameSite = env.cookieSameSite;
  // Browsers require Secure=true whenever SameSite=None
  const secure = sameSite === 'none' ? true : isProd;

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
  };
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(env.authCookieName, token, {
    ...getCookieOptions(),
    maxAge: SEVEN_DAYS_MS,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(env.authCookieName, getCookieOptions());
}
