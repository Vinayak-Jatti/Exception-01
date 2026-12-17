import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { resendCodeApi, verifyLoginOtpApi } from '../api.js';
import {
  AUTH_INPUT_CLASS,
  AUTH_PRIMARY_BTN_CLASS,
  AUTH_SECONDARY_BTN_CLASS,
  AuthShell,
} from '../components/AuthShell.jsx';
import { validateEmailField, validateOtpField } from '../constants.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginOtpPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [code, setCode] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('Check your inbox (or dev Ethereal preview log) for the 6-digit code.');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const emailErr = validateEmailField(email);
    const codeErr = validateOtpField(code);
    if (emailErr || codeErr) {
      setFieldErrors({ email: emailErr, code: codeErr });
      return;
    }

    setFieldErrors({});
    setError(null);
    setSubmitting(true);
    try {
      const res = await verifyLoginOtpApi({ email: email.trim().toLowerCase(), code: code.trim() });
      setUser(res.data.user);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message || 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    const emailErr = validateEmailField(email);
    if (emailErr) {
      setFieldErrors({ email: emailErr });
      return;
    }
    setError(null);
    setResending(true);
    try {
      const res = await resendCodeApi({ email: email.trim().toLowerCase(), purpose: 'LOGIN_OTP' });
      setNotice(res.data.message);
    } catch (err) {
      setError(err.message || 'Could not resend code.');
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthShell
      tag="AUTH · 2FA"
      title="Enter Login Code"
      subtitle="Two-step verification protects live logistics controls."
      notice={notice}
      error={error}
      footer={
        <Link to="/login" className="font-medium text-neutral-700 hover:text-neutral-950">
          ← Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="otp-email" className="block text-xs font-medium text-neutral-700">
            Email
          </label>
          <input
            id="otp-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            className={AUTH_INPUT_CLASS}
          />
          {fieldErrors.email && <p className="text-xs text-rose-700">{fieldErrors.email}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="otp-code" className="block text-xs font-medium text-neutral-700">
            6-Digit Code
          </label>
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-invalid={Boolean(fieldErrors.code)}
            placeholder="123456"
            className={`${AUTH_INPUT_CLASS} font-mono tracking-widest`}
          />
          {fieldErrors.code && <p className="text-xs text-rose-700">{fieldErrors.code}</p>}
        </div>

        <button type="submit" disabled={submitting} className={AUTH_PRIMARY_BTN_CLASS}>
          {submitting ? 'Verifying…' : 'Verify & Sign In'}
        </button>

        <button
          type="button"
          disabled={resending || submitting}
          onClick={handleResend}
          className={AUTH_SECONDARY_BTN_CLASS}
        >
          {resending ? 'Sending…' : 'Resend login code'}
        </button>
      </form>
    </AuthShell>
  );
}
