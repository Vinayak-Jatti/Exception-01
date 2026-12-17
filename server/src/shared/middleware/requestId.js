import { randomUUID } from 'node:crypto';
import { logger } from '../../config/logger.js';

export function requestIdMiddleware(req, res, next) {
  const incomingId = req.get('x-request-id');
  const requestId = incomingId && incomingId.trim().length > 0 ? incomingId.trim() : randomUUID();

  req.id = requestId;
  res.locals.requestId = requestId;
  res.setHeader('x-request-id', requestId);

  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    logger.info('HTTP request completed', {
      requestId,
      feature: req.baseUrl || 'app',
      route: `${req.method} ${req.originalUrl}`,
      statusCode: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    });
  });

  next();
}
