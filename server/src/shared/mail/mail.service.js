import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

const SMTP_TIMEOUT_MS = 8_000;
let cachedTransportPromise = null;

function createConfiguredSmtpTransport() {
  return nodemailer.createTransport({
    pool: true,
    maxConnections: 3,
    host: env.SMTP_HOST,
    port: env.SMTP_PORT || 587,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS || '' } : undefined,
    connectionTimeout: SMTP_TIMEOUT_MS,
    greetingTimeout: SMTP_TIMEOUT_MS,
    socketTimeout: SMTP_TIMEOUT_MS,
  });
}

async function createDevEtherealTransport() {
  try {
    const testAccount = await nodemailer.createTestAccount();
    logger.info('Initialized Ethereal development mail transport', {
      feature: 'mail',
      smtpHost: testAccount.smtp.host,
    });
    return nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: { user: testAccount.user, pass: testAccount.pass },
      connectionTimeout: SMTP_TIMEOUT_MS,
      greetingTimeout: SMTP_TIMEOUT_MS,
      socketTimeout: SMTP_TIMEOUT_MS,
    });
  } catch (err) {
    logger.warn('Ethereal unavailable; falling back to local JSON stream transport', {
      feature: 'mail',
      message: err.message,
    });
    return nodemailer.createTransport({ jsonTransport: true });
  }
}

async function getTransport() {
  if (env.NODE_ENV === 'test') {
    return nodemailer.createTransport({ jsonTransport: true });
  }
  if (env.NODE_ENV === 'production' && !env.SMTP_HOST) {
    throw new Error('SMTP_HOST must be configured in production');
  }
  if (!cachedTransportPromise) {
    cachedTransportPromise = env.SMTP_HOST
      ? Promise.resolve(createConfiguredSmtpTransport())
      : createDevEtherealTransport();
  }
  return cachedTransportPromise;
}

/**
 * Verifies the active mail transport connectivity (without sending an email).
 */
export async function verifyMailTransport() {
  const transport = await getTransport();
  if (typeof transport.verify === 'function') {
    return transport.verify();
  }
  return true;
}

async function deliverMail({ to, subject, text, html, category }) {
  const transport = await getTransport();
  const info = await transport.sendMail({
    from: env.MAIL_FROM,
    to,
    subject,
    text,
    html,
  });

  if (env.NODE_ENV === 'development' && !env.SMTP_HOST) {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      logger.info('Development email preview ready', {
        feature: 'mail',
        category,
        previewUrl,
      });
    }
  }
  return info;
}

/**
 * Sends a 6-digit verification or login OTP. Never logs the raw OTP.
 */
export async function sendOtpEmail({ to, code, purpose }) {
  const label = purpose === 'EMAIL_VERIFY' ? 'Verify your email' : 'Your login verification code';
  return deliverMail({
    to,
    category: purpose,
    subject: `[Dunder Mifflin] ${label}`,
    text: `${label}: ${code}. This code expires in 10 minutes and can only be used once.`,
    html: `<p>${label}: <strong style="font-family:monospace;font-size:18px">${code}</strong></p><p>Expires in 10 minutes.</p>`,
  });
}

/**
 * Sends a single-use password reset link. Never logs the raw token.
 */
export async function sendResetEmail({ to, resetUrl }) {
  return deliverMail({
    to,
    category: 'PASSWORD_RESET',
    subject: '[Dunder Mifflin] Password reset request',
    text: `Reset your password using this single-use link (expires in 15 minutes): ${resetUrl}`,
    html: `<p>Reset your Dunder Mifflin password (valid for 15 minutes):</p><p><a href="${resetUrl}">Reset Password</a></p>`,
  });
}
