import rateLimit from 'express-rate-limit';

/**
 * Limits repeated login and registration attempts to reduce brute-force risk.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
  },
});

/**
 * Limits SOS trigger frequency (max 5 triggers per 10 minutes) to prevent spam
 * while allowing genuine retries if an alert is resolved or cancelled.
 */
export const sosRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many SOS requests. Please wait 10 minutes before triggering another alert.',
  },
});
