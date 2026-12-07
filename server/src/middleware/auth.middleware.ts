import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { verifyAuthToken } from '../utils/authCookie';

/**
 * Protects private routes by verifying the JWT stored in the HttpOnly cookie.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.[env.authCookieName];

  if (!token || typeof token !== 'string') {
    res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in.',
    });
    return;
  }

  try {
    req.user = verifyAuthToken(token);
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: 'Your session has expired or is invalid. Please log in again.',
    });
  }
}
