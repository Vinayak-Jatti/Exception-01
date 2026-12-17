import { Router } from 'express';
import { WRITE_RATE_LIMIT } from '../../config/constants.js';
import { createRateLimiter } from '../../shared/middleware/rateLimit.js';
import { validate } from '../../shared/middleware/validate.js';
import * as controller from './auth.controller.js';
import { requireAuth, requirePermission } from './auth.middleware.js';
import { authEmailRateLimiter, authIpRateLimiter } from './auth.rateLimit.js';
import {
  forgotPasswordSchema,
  loginSchema,
  resendSchema,
  resetPasswordSchema,
  signupSchema,
  updateUserRoleSchema,
  userIdParamSchema,
  verifyEmailSchema,
  verifyLoginOtpSchema,
} from './auth.schema.js';

const auth = Router();
auth.use(authIpRateLimiter);

auth.post('/signup', authEmailRateLimiter, validate(signupSchema, 'body'), controller.signup);
auth.post('/verify-email', authEmailRateLimiter, validate(verifyEmailSchema, 'body'), controller.verifyEmail);
auth.post('/login', authEmailRateLimiter, validate(loginSchema, 'body'), controller.login);
auth.post('/login/verify-otp', authEmailRateLimiter, validate(verifyLoginOtpSchema, 'body'), controller.verifyLoginOtp);
auth.post('/resend', authEmailRateLimiter, validate(resendSchema, 'body'), controller.resend);
auth.post('/forgot-password', authEmailRateLimiter, validate(forgotPasswordSchema, 'body'), controller.forgotPassword);
auth.post('/reset-password', authEmailRateLimiter, validate(resetPasswordSchema, 'body'), controller.resetPassword);
auth.post('/logout', controller.logout);
auth.get('/me', requireAuth, controller.me);

export const authRouter = auth;

const users = Router();
const adminLimiter = createRateLimiter(WRITE_RATE_LIMIT);

users.patch(
  '/:id/role',
  requireAuth,
  requirePermission('user:manage'),
  adminLimiter,
  validate(userIdParamSchema, 'params'),
  validate(updateUserRoleSchema, 'body'),
  controller.updateRole
);

export const usersRouter = users;
