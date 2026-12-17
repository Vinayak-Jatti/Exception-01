import rateLimit from 'express-rate-limit';
import { DEFAULT_RATE_LIMIT } from '../../config/constants.js';

export function createRateLimiter(options = {}) {
  return rateLimit({
    windowMs: options.windowMs ?? DEFAULT_RATE_LIMIT.windowMs,
    max: options.max ?? DEFAULT_RATE_LIMIT.max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        data: null,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests, please try again later.',
        },
        meta: {
          requestId: res.locals.requestId ?? null,
        },
      });
    },
  });
}
