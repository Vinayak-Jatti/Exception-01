import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { loginApi } from '../api.js';
import {
  AUTH_INPUT_CLASS,
  AUTH_PRIMARY_BTN_CLASS,
  AuthShell,
} from '../components/AuthShell.jsx';
import { validateEmailField } from '../constants.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={location.state?.from || '/'} replace />;
  }

  const notice = searchParams.get('verified')
    ? 'Email verified. Sign in to receive your one-time login code.'
    : searchParams.get('reset')
      ? 'Password updated and prior sessions revoked. Sign in with your new password.'
      : null;

  async function handleSubmit(e) {
    e.preventDefault();
    const emailErr = validateEmailField(email);
    const passErr = password ? null : 'Password is required.';
    if (emailErr || passErr) {
      setFieldErrors({ email: emailErr, password: passErr });
      return;
    }

    setFieldErrors({});
    setError(null);
    setSubmitting(true);
    try {
      const normalized = email.trim().toLowerCase();
      const res = await loginApi({ email: normalized, password });
      if (res?.data?.otpRequired === false && res?.data?.user) {
        setUser(res.data.user);
        navigate(location.state?.from || '/', { replace: true });
        return;
      }
      navigate(`/login/otp?email=${encodeURIComponent(normalized)}`, {
        state: { from: location.state?.from || '/' },
      });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      tag="AUTH · 01"
      title="Sign in to Operations"
      subtitle="Enter your credentials to receive a 6-digit login code."
      notice={notice}
      error={error}
      footer={
        <>
          Need an account?{' '}
          <Link to="/signup" className="font-semibold text-neutral-950 underline underline-offset-4">
            Create account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-xs font-medium text-neutral-700">
            Work Email
          </label>
          <input
            id="login-email"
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
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="block text-xs font-medium text-neutral-700">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs font-medium text-neutral-600 hover:text-neutral-950">
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            placeholder="••••••••••"
            className={AUTH_INPUT_CLASS}
          />
          {fieldErrors.password && <p className="text-xs text-rose-700">{fieldErrors.password}</p>}
        </div>

        <button type="submit" disabled={submitting} className={AUTH_PRIMARY_BTN_CLASS}>
          {submitting ? 'Verifying credentials…' : 'Continue'}
        </button>
      </form>
    </AuthShell>
  );
}
