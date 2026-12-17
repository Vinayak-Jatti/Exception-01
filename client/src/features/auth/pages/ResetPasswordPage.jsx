import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { resetPasswordApi } from '../api.js';
import {
  AUTH_INPUT_CLASS,
  AUTH_PRIMARY_BTN_CLASS,
  AuthShell,
} from '../components/AuthShell.jsx';
import { PASSWORD_MIN_LENGTH, validateEmailField, validatePasswordField } from '../constants.js';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const emailErr = validateEmailField(email);
    const tokenErr = token.trim().length >= 16 ? null : 'Valid reset token is required.';
    const passErr = validatePasswordField(newPassword);
    const confirmErr = newPassword !== confirmPassword ? 'Passwords do not match.' : null;
    if (emailErr || tokenErr || passErr || confirmErr) {
      setFieldErrors({ email: emailErr, token: tokenErr, newPassword: passErr, confirmPassword: confirmErr });
      return;
    }

    setFieldErrors({});
    setError(null);
    setSubmitting(true);
    try {
      const normalized = email.trim().toLowerCase();
      await resetPasswordApi({ email: normalized, token: token.trim(), newPassword });
      navigate(`/login?reset=1&email=${encodeURIComponent(normalized)}`);
    } catch (err) {
      setError(err.message || 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      tag="AUTH · NEW PASSWORD"
      title="Choose a New Password"
      subtitle="Resetting your password immediately revokes all active sessions."
      error={error}
      footer={
        <Link to="/login" className="font-medium text-neutral-700 hover:text-neutral-950">
          ← Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="reset-email" className="block text-xs font-medium text-neutral-700">
            Email
          </label>
          <input
            id="reset-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            className={AUTH_INPUT_CLASS}
          />
          {fieldErrors.email && <p className="text-xs text-rose-700">{fieldErrors.email}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reset-token" className="block text-xs font-medium text-neutral-700">
            Reset Token
          </label>
          <input
            id="reset-token"
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            aria-invalid={Boolean(fieldErrors.token)}
            className={`${AUTH_INPUT_CLASS} font-mono text-xs`}
          />
          {fieldErrors.token && <p className="text-xs text-rose-700">{fieldErrors.token}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reset-password" className="block text-xs font-medium text-neutral-700">
            New Password (min {PASSWORD_MIN_LENGTH} characters)
          </label>
          <input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.newPassword)}
            className={AUTH_INPUT_CLASS}
          />
          {fieldErrors.newPassword && <p className="text-xs text-rose-700">{fieldErrors.newPassword}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reset-confirm" className="block text-xs font-medium text-neutral-700">
            Confirm New Password
          </label>
          <input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            className={AUTH_INPUT_CLASS}
          />
          {fieldErrors.confirmPassword && <p className="text-xs text-rose-700">{fieldErrors.confirmPassword}</p>}
        </div>

        <button type="submit" disabled={submitting} className={AUTH_PRIMARY_BTN_CLASS}>
          {submitting ? 'Updating password…' : 'Reset Password'}
        </button>
      </form>
    </AuthShell>
  );
}
