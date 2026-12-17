import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { SESSION_JWT_EXPIRES_IN, SESSION_TTL_MS } from './auth.constants.js';

const ARGON2_OPTIONS = Object.freeze({
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
});

let dummyHashPromise = null;

export async function hashPassword(plainPassword) {
  return argon2.hash(plainPassword, ARGON2_OPTIONS);
}

export async function verifyPassword(storedHash, plainPassword) {
  return argon2.verify(storedHash, plainPassword);
}

/**
 * Equalizes response latency when an email does not exist during login.
 */
export async function verifyAgainstDummyHash(plainPassword) {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword('dummy-anti-enumeration-baseline');
  }
  const dummy = await dummyHashPromise;
  await argon2.verify(dummy, plainPassword).catch(() => false);
}

export function generateOtpCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function generateResetToken() {
  return randomBytes(32).toString('hex');
}

export function sha256Hex(rawValue) {
  return createHash('sha256').update(String(rawValue), 'utf8').digest('hex');
}

/**
 * Constant-time comparison between a candidate raw secret and a stored SHA-256 hex digest.
 */
export function constantTimeHashMatch(candidateRaw, storedHexHash) {
  if (!storedHexHash || typeof storedHexHash !== 'string' || storedHexHash.length !== 64) {
    return false;
  }
  const candidateBuf = Buffer.from(sha256Hex(candidateRaw), 'hex');
  const storedBuf = Buffer.from(storedHexHash, 'hex');
  if (candidateBuf.length !== storedBuf.length) {
    return false;
  }
  return timingSafeEqual(candidateBuf, storedBuf);
}

export function signSessionJwt({ userId, role, tokenVersion }) {
  return jwt.sign(
    { sub: String(userId), role, tv: tokenVersion },
    env.JWT_SECRET,
    { expiresIn: SESSION_JWT_EXPIRES_IN, algorithm: 'HS256' }
  );
}

export function verifySessionJwt(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
}

export function buildSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_MS,
    path: '/',
  };
}

export function maskEmail(email) {
  if (!email || typeof email !== 'string' || !email.includes('@')) return 'unknown';
  const [local, domain] = email.toLowerCase().split('@');
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}
