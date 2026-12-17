import { sendSuccess } from '../../shared/utils/response.js';
import { SESSION_COOKIE_NAME } from './auth.constants.js';
import { buildSessionCookieOptions } from './auth.crypto.js';
import * as authService from './auth.service.js';

export async function signup(req, res, next) {
  try {
    const result = await authService.signup({ ...req.body, ip: req.ip });
    return sendSuccess(res, result, 201);
  } catch (err) {
    return next(err);
  }
}

export async function verifyEmail(req, res, next) {
  try {
    const result = await authService.verifyEmail({ ...req.body, ip: req.ip });
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await authService.login({ ...req.body, ip: req.ip });
    if (!result.otpRequired && result.token) {
      res.cookie(SESSION_COOKIE_NAME, result.token, buildSessionCookieOptions());
      return sendSuccess(res, { otpRequired: false, user: result.user });
    }
    return sendSuccess(res, { otpRequired: true, message: result.message });
  } catch (err) {
    return next(err);
  }
}

export async function verifyLoginOtp(req, res, next) {
  try {
    const result = await authService.verifyLoginOtp({ ...req.body, ip: req.ip });
    res.cookie(SESSION_COOKIE_NAME, result.token, buildSessionCookieOptions());
    return sendSuccess(res, { user: result.user });
  } catch (err) {
    return next(err);
  }
}

export async function resend(req, res, next) {
  try {
    const result = await authService.resendCode(req.body);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const result = await authService.forgotPassword({ ...req.body, ip: req.ip });
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const result = await authService.resetPassword({ ...req.body, ip: req.ip });
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function logout(req, res, next) {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
    const result = await authService.logout({ rawToken, ip: req.ip });
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export function me(req, res) {
  return sendSuccess(res, { user: req.user });
}

export async function updateRole(req, res, next) {
  try {
    const user = await authService.updateUserRole({
      actorId: req.user.id,
      targetUserId: req.params.id,
      role: req.body.role,
      ip: req.ip,
    });
    return sendSuccess(res, { user });
  } catch (err) {
    return next(err);
  }
}
