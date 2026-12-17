import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signupApi } from '../api.js';
import {
  AUTH_INPUT_CLASS,
  AUTH_PRIMARY_BTN_CLASS,
  AuthShell,
} from '../components/AuthShell.jsx';
import { PASSWORD_MIN_LENGTH, validateEmailField, validatePasswordField } from '../constants.js';

export default function SignupPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const emailErr = validateEmailField(email);
    const passErr = validatePasswordField(password);
    const confirmErr = password !== confirmPassword ? 'Passwords do not match.' : null;
    if (emailErr || passErr || confirmErr) {
      setFieldErrors({ email: emailErr, password: passErr, confirmPassword: confirmErr });
      return;
    }

    setFieldErrors({});
    setError(null);
    setSubmitting(true);
    try {
      const normalized = email.trim().toLowerCase();
      await signupApi({ email: normalized, password });
      navigate(`/verify-email?email=${encodeURIComponent(normalized)}`);
    } catch (err) {
      setError(err.message || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      tag="AUTH · REGISTER"
      title="Create Account"
      subtitle="New accounts start with VIEWER read access after email verification."
      error={error}
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-neutral-950 underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="signup-email" className="block text-xs font-medium text-neutral-700">
            Work Email
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            placeholder="name@dundermifflin.com"
            className={AUTH_INPUT_CLASS}
          />
          {fieldErrors.email && <p className="text-xs text-rose-700">{fieldErrors.email}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="signup-password" className="block text-xs font-medium text-neutral-700">
            Password (min {PASSWORD_MIN_LENGTH} characters)
          </label>
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            placeholder="At least 10 characters"
            className={AUTH_INPUT_CLASS}
          />
          {fieldErrors.password && <p className="text-xs text-rose-700">{fieldErrors.password}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="signup-confirm" className="block text-xs font-medium text-neutral-700">
            Confirm Password
          </label>
          <input
            id="signup-confirm"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            placeholder="Repeat password"
            className={AUTH_INPUT_CLASS}
          />
          {fieldErrors.confirmPassword && <p className="text-xs text-rose-700">{fieldErrors.confirmPassword}</p>}
        </div>

        <button type="submit" disabled={submitting} className={AUTH_PRIMARY_BTN_CLASS}>
          {submitting ? 'Sending verification code…' : 'Create Account'}
        </button>
      </form>
    </AuthShell>
  );
}
