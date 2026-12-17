import { z } from 'zod';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  ROLE_VALUES,
  TOKEN_PURPOSES,
} from './auth.constants.js';

const objectIdRegex = /^[a-f\d]{24}$/i;

const emailField = z.string().trim().toLowerCase().email('Valid email is required').max(160);
const passwordField = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH);
const otpCodeField = z.string().trim().regex(/^\d{6}$/, 'Verification code must be 6 digits');

export const signupSchema = z.object({
  email: emailField,
  password: passwordField,
});

export const verifyEmailSchema = z.object({
  email: emailField,
  code: otpCodeField,
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Password is required').max(PASSWORD_MAX_LENGTH),
});

export const verifyLoginOtpSchema = z.object({
  email: emailField,
  code: otpCodeField,
});

export const resendSchema = z.object({
  email: emailField,
  purpose: z.enum([TOKEN_PURPOSES.EMAIL_VERIFY, TOKEN_PURPOSES.LOGIN_OTP]),
});

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z.object({
  email: emailField,
  token: z.string().trim().min(16, 'Invalid reset token').max(256),
  newPassword: passwordField,
});

export const userIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid user id'),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(ROLE_VALUES),
});
