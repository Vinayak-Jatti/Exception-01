export const PASSWORD_MIN_LENGTH = 10;

export const ROLE_BADGE_TONES = Object.freeze({
  ADMIN: 'danger',
  OPS_MANAGER: 'indigo',
  WAREHOUSE: 'teal',
  VIEWER: 'neutral',
});

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const OTP_REGEX = /^\d{6}$/;

export function validateEmailField(email) {
  const trimmed = (email || '').trim();
  if (!trimmed) return 'Email is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address.';
  return null;
}

export function validatePasswordField(password, minLength = PASSWORD_MIN_LENGTH) {
  if (!password) return 'Password is required.';
  if (password.length < minLength) return `Password must be at least ${minLength} characters.`;
  return null;
}

export function validateOtpField(code) {
  const trimmed = (code || '').trim();
  if (!OTP_REGEX.test(trimmed)) return 'Enter the 6-digit numeric verification code.';
  return null;
}
