import { timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env.js';
import { UnauthorizedError } from '../errors/AppError.js';

export function requireApiKey(req, res, next) {
  const providedKey = req.get('x-api-key');

  if (!providedKey) {
    return next(new UnauthorizedError('Missing API key'));
  }

  const providedBuf = Buffer.from(providedKey, 'utf8');
  const expectedBuf = Buffer.from(env.INGEST_API_KEY, 'utf8');

  if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
    return next(new UnauthorizedError('Invalid API key'));
  }

  return next();
}
