import { useState } from 'react';
import { Link } from 'react-router-dom';
import { forgotPasswordApi } from '../api.js';
import {
  AUTH_INPUT_CLASS,
  AUTH_PRIMARY_BTN_CLASS,
  AuthShell,
} from '../components/AuthShell.jsx';
import { validateEmailField } from '../constants.js';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const emailErr = validateEmailField(email);
    if (emailErr) {
      setFieldError(emailErr);
      return;
    }

    setFieldError(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await forgotPasswordApi({ email: email.trim().toLowerCase() });
      setNotice(res.data.message);
    } catch (err) {
      setError(err.message || 'Request failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      tag="AUTH · RECOVERY"
      title="Reset Your Password"
      subtitle="We will send a single-use reset link valid for 15 minutes."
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
          <label htmlFor="forgot-email" className="block text-xs font-medium text-neutral-700">
            Account Email
          </label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldError)}
            placeholder="name@dundermifflin.com"
            className={AUTH_INPUT_CLASS}
          />
          {fieldError && <p className="text-xs text-rose-700">{fieldError}</p>}
        </div>

        <button type="submit" disabled={submitting} className={AUTH_PRIMARY_BTN_CLASS}>
          {submitting ? 'Sending link…' : 'Send Reset Link'}
        </button>
      </form>
    </AuthShell>
  );
}
