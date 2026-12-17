import { apiRequest } from '../../shared/lib/apiClient.js';

export const signupApi = (payload) =>
  apiRequest('/auth/signup', { method: 'POST', body: JSON.stringify(payload) });

export const verifyEmailApi = (payload) =>
  apiRequest('/auth/verify-email', { method: 'POST', body: JSON.stringify(payload) });

export const loginApi = (payload) =>
  apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) });

export const verifyLoginOtpApi = (payload) =>
  apiRequest('/auth/login/verify-otp', { method: 'POST', body: JSON.stringify(payload) });

export const resendCodeApi = (payload) =>
  apiRequest('/auth/resend', { method: 'POST', body: JSON.stringify(payload) });

export const forgotPasswordApi = (payload) =>
  apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify(payload) });

export const resetPasswordApi = (payload) =>
  apiRequest('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) });

export const logoutApi = () =>
  apiRequest('/auth/logout', { method: 'POST', body: '{}' });

export const fetchMeApi = (signal) =>
  apiRequest('/auth/me', { signal });
