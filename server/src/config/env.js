import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../../../.env');

dotenv.config({ path: rootEnvPath });
dotenv.config();

const emptyToUndefined = (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val);
const optionalString = (schema = z.string()) => z.preprocess(emptyToUndefined, schema.optional());
const optionalPort = () =>
  z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(65535).optional());

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
    CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
    CLIENT_URL: z.string().url().default('http://localhost:5173'),
    AT_RISK_THRESHOLD_MINUTES: z.coerce.number().int().min(1).default(15),
    INGEST_API_KEY: z.string().min(8, 'INGEST_API_KEY must be at least 8 characters'),
    JWT_SECRET: optionalString(z.string().min(32, 'JWT_SECRET must be at least 32 characters')),
    SMTP_HOST: optionalString(z.string().trim()),
    SMTP_PORT: optionalPort(),
    SMTP_USER: optionalString(z.string().trim()),
    SMTP_PASS: optionalString(z.string()),
    MAIL_FROM: z
      .preprocess(emptyToUndefined, z.string().trim().default('Dunder Mifflin Security <no-reply@dundermifflin.local>')),
    AUTH_DEMO_MODE: z.enum(['true', 'false']).default('false'),
    DEMO_ADMIN_PASSWORD: optionalString(z.string().min(10)),
    DEMO_OPS_PASSWORD: optionalString(z.string().min(10)),
    DEMO_WAREHOUSE_PASSWORD: optionalString(z.string().min(10)),
    DEMO_VIEWER_PASSWORD: optionalString(z.string().min(10)),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    SIM_TICK_MS: z.coerce.number().int().min(500).max(60_000).default(2000),
  })
  .superRefine((val, ctx) => {
    if (val.NODE_ENV === 'production' && !val.JWT_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET is required in production',
      });
    }
    if (val.NODE_ENV === 'production' && !val.SMTP_HOST) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SMTP_HOST'],
        message: 'SMTP_HOST is required in production',
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formatted = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
  console.error(
    JSON.stringify({
      level: 'error',
      message: 'Environment validation failed',
      details: formatted,
    })
  );
  process.exit(1);
}

const resolvedJwtSecret =
  parsed.data.JWT_SECRET ||
  createHash('sha256').update(`${parsed.data.INGEST_API_KEY}:dm-dev-jwt-secret`).digest('hex');

const baseOrigins = parsed.data.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOrigins = new Set(baseOrigins);
if (parsed.data.NODE_ENV !== 'production') {
  for (const origin of baseOrigins) {
    if (origin.includes('localhost')) corsOrigins.add(origin.replace('localhost', '127.0.0.1'));
    if (origin.includes('127.0.0.1')) corsOrigins.add(origin.replace('127.0.0.1', 'localhost'));
  }
}

export const env = Object.freeze({
  ...parsed.data,
  JWT_SECRET: resolvedJwtSecret,
  AUTH_DEMO_MODE: parsed.data.AUTH_DEMO_MODE === 'true',
  CORS_ORIGINS: Array.from(corsOrigins),
});
