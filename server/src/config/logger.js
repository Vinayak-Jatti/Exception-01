import { env } from './env.js';

const LEVELS = Object.freeze({
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
});

const COLORS = Object.freeze({
  debug: '\x1b[36m',
  info: '\x1b[32m',
  warn: '\x1b[33m',
  error: '\x1b[31m',
  dim: '\x1b[2m',
  reset: '\x1b[0m',
});

const activeLevel = LEVELS[env.LOG_LEVEL] ?? LEVELS.info;
const isPrettyDev = env.NODE_ENV === 'development';

function formatDevLine(entry) {
  const { timestamp, level, message, ...rest } = entry;
  const time = timestamp.slice(11, 23);
  const color = COLORS[level] ?? '';
  const tag = `${color}${level.toUpperCase().padEnd(5)}${COLORS.reset}`;
  const metaPairs = Object.entries(rest)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${typeof value === 'string' ? value : JSON.stringify(value)}`)
    .join(' ');
  const suffix = metaPairs ? ` ${COLORS.dim}${metaPairs}${COLORS.reset}` : '';
  return `${COLORS.dim}${time}${COLORS.reset} ${tag} ${message}${suffix}`;
}

function writeLog(level, message, meta = {}) {
  if ((LEVELS[level] ?? LEVELS.info) < activeLevel) {
    return;
  }

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  };

  const line = isPrettyDev ? formatDevLine(entry) : JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = Object.freeze({
  debug: (message, meta) => writeLog('debug', message, meta),
  info: (message, meta) => writeLog('info', message, meta),
  warn: (message, meta) => writeLog('warn', message, meta),
  error: (message, meta) => writeLog('error', message, meta),
});
