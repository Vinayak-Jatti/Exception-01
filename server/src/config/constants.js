export const API_PREFIX = '/api/v1';

export const JSON_BODY_LIMIT = '100kb';

export const DEFAULT_RATE_LIMIT = Object.freeze({
  windowMs: 60 * 1000,
  max: 120,
});

export const WRITE_RATE_LIMIT = Object.freeze({
  windowMs: 60 * 1000,
  max: 60,
});

export const SHUTDOWN_TIMEOUT_MS = 10_000;
export const DB_CONNECT_TIMEOUT_MS = 10_000;
