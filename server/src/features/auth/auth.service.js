import { env } from '../../config/env.js';
import { NotFoundError, UnauthorizedError } from '../../shared/errors/AppError.js';
import { sendOtpEmail, sendResetEmail } from '../../shared/mail/mail.service.js';
import {
  DEMO_EMAIL_SET,
  LOCKOUT_DURATION_MS,
  MAX_LOGIN_FAILURES,
  OTP_TTL_MS,
  RESET_TTL_MS,
  ROLES,
  TOKEN_PURPOSES,
  getPermissionsForRole,
} from './auth.constants.js';
import {
  generateOtpCode,
  generateResetToken,
  hashPassword,
  signSessionJwt,
  verifyAgainstDummyHash,
  verifyPassword,
  verifySessionJwt,
} from './auth.crypto.js';
import { User } from './auth.model.js';
import { consumeHashedToken, issueHashedToken, recordAuditEvent } from './auth.tokens.js';

const GENERIC_AUTH_ERROR = 'Invalid credentials';
const GENERIC_SIGNUP_MSG = 'If this email can be registered, a 6-digit verification code has been sent.';
const GENERIC_RESEND_MSG = 'If the account is eligible, a new verification code has been sent.';
const GENERIC_FORGOT_MSG = 'If an account exists for that email, password reset instructions have been sent.';

function formatPublicUser(user) {
  const id = String(user._id || user.id);
  return {
    id,
    email: user.email,
    role: user.role,
    emailVerified: Boolean(user.emailVerified),
    permissions: getPermissionsForRole(user.role),
  };
}

async function issueAndEmailOtp(user, purpose) {
  const code = generateOtpCode();
  await issueHashedToken({ userId: user._id, purpose, rawSecret: code, ttlMs: OTP_TTL_MS });
  await sendOtpEmail({ to: user.email, code, purpose });
}

export async function signup({ email, password, ip }) {
  const existing = await User.findOne({ email });
  if (existing?.emailVerified) {
    return { message: GENERIC_SIGNUP_MSG };
  }

  const passwordHash = await hashPassword(password);
  const user = existing
    ? Object.assign(existing, { passwordHash })
    : new User({ email, passwordHash, role: ROLES.VIEWER, emailVerified: false });

  await user.save();
  await issueAndEmailOtp(user, TOKEN_PURPOSES.EMAIL_VERIFY);
  await recordAuditEvent({ action: 'SIGNUP', userId: user._id, email, ip });
  return { message: GENERIC_SIGNUP_MSG };
}

export async function verifyEmail({ email, code, ip }) {
  const user = await User.findOne({ email });
  if (!user) {
    throw new UnauthorizedError('Invalid or expired verification code');
  }
  await consumeHashedToken({ userId: user._id, purpose: TOKEN_PURPOSES.EMAIL_VERIFY, candidateRaw: code });
  user.emailVerified = true;
  await user.save();
  await recordAuditEvent({ action: 'EMAIL_VERIFIED', userId: user._id, email, ip });
  return { verified: true };
}

async function handleFailedPassword(user, ip) {
  user.failedAttempts += 1;
  const locked = user.failedAttempts >= MAX_LOGIN_FAILURES;
  if (locked) {
    user.lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
    user.failedAttempts = 0;
  }
  await user.save();
  await recordAuditEvent({
    action: locked ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILURE',
    userId: user._id,
    email: user.email,
    ip,
  });
  throw new UnauthorizedError(GENERIC_AUTH_ERROR);
}

export async function login({ email, password, ip }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    await verifyAgainstDummyHash(password);
    await recordAuditEvent({ action: 'LOGIN_FAILURE', email, ip, metadata: { reason: 'unknown' } });
    throw new UnauthorizedError(GENERIC_AUTH_ERROR);
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    await recordAuditEvent({ action: 'LOGIN_FAILURE', userId: user._id, email, ip, metadata: { reason: 'locked' } });
    throw new UnauthorizedError(GENERIC_AUTH_ERROR);
  }

  const passwordOk = await verifyPassword(user.passwordHash, password);
  if (!passwordOk) {
    await handleFailedPassword(user, ip);
  }

  if (!user.emailVerified) {
    await recordAuditEvent({ action: 'LOGIN_FAILURE', userId: user._id, email, ip, metadata: { reason: 'unverified' } });
    throw new UnauthorizedError(GENERIC_AUTH_ERROR);
  }

  user.failedAttempts = 0;
  user.lockUntil = null;
  await user.save();

  if (env.AUTH_DEMO_MODE && (user.isDemoUser || DEMO_EMAIL_SET.has(user.email))) {
    const token = signSessionJwt({ userId: user._id, role: user.role, tokenVersion: user.tokenVersion });
    await recordAuditEvent({ action: 'LOGIN_SUCCESS', userId: user._id, email, ip, metadata: { demoSkipOtp: true } });
    return { otpRequired: false, user: formatPublicUser(user), token };
  }

  await issueAndEmailOtp(user, TOKEN_PURPOSES.LOGIN_OTP);
  await recordAuditEvent({ action: 'LOGIN_OTP_SENT', userId: user._id, email, ip });
  return { otpRequired: true, message: 'A 6-digit login code has been emailed to you.' };
}

export async function verifyLoginOtp({ email, code, ip }) {
  const user = await User.findOne({ email });
  const isLocked = user?.lockUntil && user.lockUntil > new Date();
  if (!user || !user.emailVerified || isLocked) {
    throw new UnauthorizedError('Invalid or expired verification code');
  }

  await consumeHashedToken({ userId: user._id, purpose: TOKEN_PURPOSES.LOGIN_OTP, candidateRaw: code });
  const token = signSessionJwt({ userId: user._id, role: user.role, tokenVersion: user.tokenVersion });
  await recordAuditEvent({ action: 'LOGIN_SUCCESS', userId: user._id, email, ip });
  return { user: formatPublicUser(user), token };
}

export async function resendCode({ email, purpose }) {
  const user = await User.findOne({ email });
  if (!user) return { message: GENERIC_RESEND_MSG };
  if (purpose === TOKEN_PURPOSES.EMAIL_VERIFY && !user.emailVerified) {
    await issueAndEmailOtp(user, TOKEN_PURPOSES.EMAIL_VERIFY);
  } else if (purpose === TOKEN_PURPOSES.LOGIN_OTP && user.emailVerified) {
    await issueAndEmailOtp(user, TOKEN_PURPOSES.LOGIN_OTP);
  }
  return { message: GENERIC_RESEND_MSG };
}

export async function forgotPassword({ email, ip }) {
  const user = await User.findOne({ email });
  if (user?.emailVerified) {
    const rawToken = generateResetToken();
    await issueHashedToken({
      userId: user._id,
      purpose: TOKEN_PURPOSES.PASSWORD_RESET,
      rawSecret: rawToken,
      ttlMs: RESET_TTL_MS,
    });
    const resetUrl = `${env.CLIENT_URL}/reset-password?email=${encodeURIComponent(user.email)}&token=${rawToken}`;
    await sendResetEmail({ to: user.email, resetUrl });
    await recordAuditEvent({ action: 'PASSWORD_RESET_REQUESTED', userId: user._id, email, ip });
  }
  return { message: GENERIC_FORGOT_MSG };
}

export async function resetPassword({ email, token, newPassword, ip }) {
  const user = await User.findOne({ email });
  if (!user) {
    throw new UnauthorizedError('Invalid or expired reset token');
  }

  await consumeHashedToken({
    userId: user._id,
    purpose: TOKEN_PURPOSES.PASSWORD_RESET,
    candidateRaw: token,
    errorMessage: 'Invalid or expired reset token',
  });

  user.passwordHash = await hashPassword(newPassword);
  user.tokenVersion += 1;
  user.failedAttempts = 0;
  user.lockUntil = null;
  user.emailVerified = true;
  await user.save();

  await recordAuditEvent({ action: 'PASSWORD_RESET_COMPLETED', userId: user._id, email, ip });
  return { reset: true };
}

export async function logout({ rawToken, ip }) {
  if (rawToken) {
    try {
      const payload = verifySessionJwt(rawToken);
      const user = await User.findById(payload.sub).select('email').lean();
      if (user) {
        await recordAuditEvent({ action: 'LOGOUT', userId: user._id, email: user.email, ip });
      }
    } catch {
      // Expired or invalid session cookie is still cleared cleanly.
    }
  }
  return { loggedOut: true };
}

export async function updateUserRole({ actorId, targetUserId, role, ip }) {
  const user = await User.findById(targetUserId);
  if (!user) {
    throw new NotFoundError('User not found');
  }
  user.role = role;
  await user.save();
  await recordAuditEvent({
    action: 'ROLE_UPDATED',
    userId: user._id,
    email: user.email,
    ip,
    metadata: { actorId, role },
  });
  return formatPublicUser(user);
}
