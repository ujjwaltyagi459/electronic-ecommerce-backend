import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Lock, Mail, Zap } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function mapAuthError(res) {
  const status = res?.error?.status;
  const code = res?.error?.code;
  if (status === 401) return 'Invalid email or password.';
  if (status === 403) return 'You are not authorized to access this account.';
  if (status === 0 || code === 'BACKEND_UNAVAILABLE') return 'Unable to connect. Please try again.';
  if (status >= 500) return 'Something went wrong. Please try again.';
  return res?.message || 'Invalid email or password.';
}

export default function LoginPage() {
  const { loginMock } = useAdmin();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return;

    const trimmedEmail = email.trim();
    const errs = {};

    if (!trimmedEmail) {
      errs.email = 'Email address is required.';
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      errs.email = 'Please enter a valid email address.';
    }

    if (!password || password.trim().length === 0) {
      errs.password = 'Password is required.';
    }

    setFieldErrors(errs);
    setError('');
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      // Trim email only; NEVER trim or modify password value
      const res = await loginMock(trimmedEmail, password);
      if (res?.ok === false) {
        setError(mapAuthError(res));
        return;
      }
      setPassword('');
      navigate('/');
    } catch {
      setError('Unable to connect. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-bg p-4">
      <div className="w-full max-w-md rounded-3xl border border-surface-border bg-white p-8 shadow-sm sm:p-10">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Zap className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xl font-extrabold leading-none text-slate-900">
              BHOOMI<span className="text-brand-600">MART</span>
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">Store Management Console</p>
          </div>
        </div>

        <h1 className="text-2xl font-extrabold text-slate-900">BHOOMIMART Admin Login</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter your credentials to access the dashboard.
        </p>

        <form onSubmit={handleLogin} noValidate className="mt-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="admin-email" className="text-xs font-semibold text-slate-700">
              Email Address *
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'admin-email-err' : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                }}
                placeholder="admin@bhoomimart.in"
                className={`w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm focus:outline-none focus:ring-2 ${
                  fieldErrors.email
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                    : 'border-slate-200 focus:border-brand-500 focus:ring-brand-500/20'
                }`}
              />
            </div>
            {fieldErrors.email && (
              <p id="admin-email-err" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="admin-password" className="text-xs font-semibold text-slate-700">
              Password *
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'admin-password-err' : undefined}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                }}
                placeholder="Enter your password"
                className={`w-full rounded-xl border py-2.5 pl-10 pr-10 text-sm focus:outline-none focus:ring-2 ${
                  fieldErrors.password
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                    : 'border-slate-200 focus:border-brand-500 focus:ring-brand-500/20'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="admin-password-err" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-brand-400"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
