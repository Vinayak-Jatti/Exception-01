import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { resendCodeApi, verifyEmailApi } from '../api.js';
import {
  AUTH_INPUT_CLASS,
  AUTH_PRIMARY_BTN_CLASS,
  AUTH_SECONDARY_BTN_CLASS,
  AuthShell,
} from '../components/AuthShell.jsx';
import { validateEmailField, validateOtpField } from '../constants.js';

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [code, setCode] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('Enter the 6-digit verification code sent to your email.');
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
      const normalized = email.trim().toLowerCase();
      await verifyEmailApi({ email: normalized, code: code.trim() });
      navigate(`/login?verified=1&email=${encodeURIComponent(normalized)}`);
    } catch (err) {
      setError(err.message || 'Email verification failed.');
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
      const res = await resendCodeApi({ email: email.trim().toLowerCase(), purpose: 'EMAIL_VERIFY' });
      setNotice(res.data.message);
    } catch (err) {
      setError(err.message || 'Could not resend verification code.');
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthShell
      tag="AUTH · VERIFY"
      title="Verify Your Email"
      subtitle="Codes expire after 10 minutes and allow at most 5 attempts."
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
          <label htmlFor="verify-email" className="block text-xs font-medium text-neutral-700">
            Email
          </label>
          <input
            id="verify-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            className={AUTH_INPUT_CLASS}
          />
          {fieldErrors.email && <p className="text-xs text-rose-700">{fieldErrors.email}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="verify-code" className="block text-xs font-medium text-neutral-700">
            6-Digit Verification Code
          </label>
          <input
            id="verify-code"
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
          {submitting ? 'Verifying…' : 'Verify Email'}
        </button>

        <button
          type="button"
          disabled={resending || submitting}
          onClick={handleResend}
          className={AUTH_SECONDARY_BTN_CLASS}
        >
          {resending ? 'Sending…' : 'Resend verification code'}
        </button>
      </form>
    </AuthShell>
  );
}
