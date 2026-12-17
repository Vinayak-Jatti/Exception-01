import { logger } from '../../config/logger.js';
import { AppError } from '../errors/AppError.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const requestId = res.locals.requestId ?? null;
  const isOperational = err instanceof AppError && err.isOperational;
  const statusCode = isOperational ? err.statusCode : 500;
  const code = isOperational ? err.code : 'INTERNAL_ERROR';
  const clientMessage = isOperational ? err.message : 'An unexpected error occurred';

  const logLevel = statusCode >= 500 ? 'error' : 'warn';
  logger[logLevel](err.message || 'Unhandled error', {
    requestId,
    feature: req.baseUrl || 'app',
    route: `${req.method} ${req.originalUrl}`,
    statusCode,
    code,
    stack: isOperational ? undefined : err.stack,
  });

  const errorPayload = {
    code,
    message: clientMessage,
  };

  if (isOperational && err.details) {
    errorPayload.details = err.details;
  }

  return res.status(statusCode).json({
    data: null,
    error: errorPayload,
    meta: { requestId },
  });
}
