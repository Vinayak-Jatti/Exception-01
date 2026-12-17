import { lazy } from 'react';

export { AuthProvider, useAuth } from './context/AuthContext.jsx';
export { ProtectedRoute } from './components/ProtectedRoute.jsx';
export { ROLE_BADGE_TONES } from './constants.js';

export const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
export const LoginOtpPage = lazy(() => import('./pages/LoginOtpPage.jsx'));
export const SignupPage = lazy(() => import('./pages/SignupPage.jsx'));
export const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage.jsx'));
export const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'));
export const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'));
