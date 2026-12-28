import { useState, type FormEvent } from 'react';
import { getCurrentUser, login, register, type UserAccount } from '../auth';
import type { Health } from '../health';

interface AuthPageProps {
  health: Health;
  authError: string;
  onAuthenticated(user: UserAccount): void;
  onRetryHealth(): void;
}

type AuthMode = 'login' | 'register';

export function AuthPage({
  health,
  authError: sessionError,
  onAuthenticated,
  onRetryHealth,
}: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrors({});
    setError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const nextErrors: { email?: string; password?: string } = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!password) nextErrors.password = 'Enter your password.';
    else if (mode === 'register' && password.length < 12) {
      nextErrors.password = 'Use at least 12 characters for your password.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    try {
      if (mode === 'register') await register(email.trim(), password);
      await login(email.trim(), password);
      const currentUser = await getCurrentUser();
      if (!currentUser) throw new Error('Unable to verify your signed-in account.');
      setPassword('');
      onAuthenticated(currentUser);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to complete your request.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <header className="auth-page-header">
        <a className="brand-lockup" href="/" aria-label="CareerOS home">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span className="brand">CareerOS</span>
        </a>
        <div className="auth-health">
          <span className={`backend-pill ${health}`} role="status">
            <span aria-hidden="true" />
            {health === 'online' ? 'System online' : health === 'checking' ? 'Checking system' : 'System offline'}
          </span>
          {health === 'offline' && (
            <button type="button" className="text-button" onClick={onRetryHealth}>Retry</button>
          )}
        </div>
      </header>
      <main className="auth-main">
        <section className="auth-promo">
          <p className="eyebrow">CareerOS / YOUR NEXT MOVE</p>
          <h1>Your career, all in one place.</h1>
          <p>Keep your job search organized, track every opportunity and move forward with confidence.</p>
          <div className="auth-promo-points">
            <span><b aria-hidden="true">+</b> One clear view of your search</span>
            <span><b aria-hidden="true">+</b> Your data stays yours</span>
          </div>
        </section>
        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-tabs" role="group" aria-label="Account access">
            <button
              type="button"
              className={mode === 'login' ? 'auth-tab active' : 'auth-tab'}
              aria-pressed={mode === 'login'}
              disabled={busy}
              onClick={() => changeMode('login')}
            >Sign in</button>
            <button
              type="button"
              className={mode === 'register' ? 'auth-tab active' : 'auth-tab'}
              aria-pressed={mode === 'register'}
              disabled={busy}
              onClick={() => changeMode('register')}
            >Create account</button>
          </div>
          <div className="auth-content">
            <p className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Get started'}</p>
            <h2 id="auth-title">{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
            <p className="form-intro">{mode === 'login' ? 'Pick up where your next career move begins.' : 'Your career workspace is just a few details away.'}</p>
            {(error || sessionError) && (
              <p className="form-error" role="alert" aria-live="polite">{error || sessionError}</p>
            )}
            <form onSubmit={submit} noValidate>
              <div className="field">
                <label htmlFor="auth-email">Email address</label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'auth-email-error' : undefined}
                  onChange={event => {
                    setEmail(event.target.value);
                    setErrors(current => ({ ...current, email: undefined }));
                  }}
                />
                {errors.email && <p className="field-error" id="auth-email-error" role="alert">{errors.email}</p>}
              </div>
              <div className="field">
                <label htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  minLength={mode === 'register' ? 12 : undefined}
                  value={password}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={[
                    mode === 'register' && 'auth-password-hint',
                    errors.password && 'auth-password-error',
                  ].filter(Boolean).join(' ') || undefined}
                  onChange={event => {
                    setPassword(event.target.value);
                    setErrors(current => ({ ...current, password: undefined }));
                  }}
                />
                {mode === 'register' && <p className="field-hint" id="auth-password-hint">Use at least 12 characters.</p>}
                {errors.password && <p className="field-error" id="auth-password-error" role="alert">{errors.password}</p>}
              </div>
              <button className="submit-button" type="submit" disabled={busy}>
                {busy
                  ? mode === 'login' ? 'Signing in...' : 'Creating account...'
                  : mode === 'login' ? 'Sign in' : 'Create account'}
              </button>
            </form>
            <p className="auth-switch">
              {mode === 'login' ? 'New to CareerOS?' : 'Already have an account?'}{' '}
              <button type="button" disabled={busy} onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}>
                {mode === 'login' ? 'Create an account' : 'Sign in'}
              </button>
            </p>
          </div>
        </section>
      </main>
      <footer className="auth-footer">CareerOS <span aria-hidden="true">-</span> Your next move starts here</footer>
    </div>
  );
}
