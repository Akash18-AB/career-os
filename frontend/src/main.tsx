import { StrictMode, useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  getCurrentUser,
  login,
  logout,
  register,
  type UserAccount,
} from './auth';
import { checkHealth, type Health } from './health';
import './styles.css';

const healthLabels: Record<Health, string> = {
  checking: 'Checking connection',
  online: 'Backend online',
  offline: 'Backend unavailable',
};

type AuthMode = 'login' | 'register';
type FormErrors = { email?: string; password?: string };

function App() {
  const [health, setHealth] = useState<Health>('checking');
  const [healthAttempt, setHealthAttempt] = useState(0);
  const [user, setUser] = useState<UserAccount | null | undefined>();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal).then(result => {
      if (!controller.signal.aborted) setHealth(result);
    });
    return () => controller.abort();
  }, [healthAttempt]);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then(currentUser => {
        if (active) setUser(currentUser);
      })
      .catch(error => {
        if (active) {
          setAuthError(error instanceof Error ? error.message : 'Unable to restore your session.');
          setUser(null);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  function retryHealth() {
    setHealth('checking');
    setHealthAttempt(attempt => attempt + 1);
  }

  function validateForm(): boolean {
    const nextErrors: FormErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Enter your password.';
    } else if (mode === 'register' && password.length < 12) {
      nextErrors.password = 'Use at least 12 characters for your password.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError('');
    if (!validateForm()) return;

    setBusy(true);
    try {
      if (mode === 'register') {
        const account = await register(email.trim(), password);
        await login(email.trim(), password);
        setUser(account);
      } else {
        await login(email.trim(), password);
        const currentUser = await getCurrentUser();
        if (!currentUser) throw new Error('Unable to verify your signed-in account.');
        setUser(currentUser);
      }
      setPassword('');
      setErrors({});
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to complete your request.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setAuthError('');
    setBusy(true);
    try {
      await logout();
      setUser(null);
      setPassword('');
      setMode('login');
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to sign out.');
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrors({});
    setAuthError('');
  }

  return (
    <div className="shell">
      <header className="site-header">
        <a className="brand-lockup" href="/" aria-label="CareerOS home">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span className="brand">CareerOS</span>
        </a>
        <p className={`health-indicator ${health}`} role="status">
          <span aria-hidden="true" />
          {healthLabels[health]}
        </p>
      </header>

      <main>
        {user === undefined ? (
          <section className="loading-panel" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
              <p>Restoring your secure session...</p>
          </section>
        ) : user ? (
          <section className="dashboard" aria-labelledby="dashboard-title">
            <div className="dashboard-heading">
              <div>
                <p className="eyebrow">Your workspace</p>
                <h1 id="dashboard-title">Welcome to CareerOS.</h1>
                <p className="intro">You are signed in as <strong>{user.email}</strong>. This is your starting point for managing your next career move.</p>
              </div>
              <button className="secondary-button" onClick={signOut} disabled={busy}>
                {busy ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
            {authError && <p className="form-error" role="alert">{authError}</p>}
            <div className="dashboard-card">
              <span className="card-icon" aria-hidden="true">&gt;</span>
              <div>
                <h2>Your career workspace starts here</h2>
                <p>Job tracking, resume insights and interview preparation are on the way.</p>
              </div>
            </div>
            <HealthCard health={health} onRetry={retryHealth} />
          </section>
        ) : (
          <div className="auth-layout">
            <section className="hero">
              <p className="eyebrow">Build your next move</p>
              <h1>Your career, all in one place.</h1>
              <p className="intro">Keep your job search organized and move forward with confidence. Your personal career workspace starts here.</p>
              <ul className="benefit-list">
                <li><span aria-hidden="true">+</span> Keep applications on track</li>
                <li><span aria-hidden="true">+</span> Prepare for every opportunity</li>
                <li><span aria-hidden="true">+</span> Make your next move with clarity</li>
              </ul>
            </section>

            <section className="auth-card" aria-labelledby="auth-title">
              <div className="auth-tabs" role="group" aria-label="Account access">
                <button
                  type="button"
                  className={mode === 'login' ? 'auth-tab active' : 'auth-tab'}
                  aria-pressed={mode === 'login'}
                  disabled={busy}
                  onClick={() => changeMode('login')}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  className={mode === 'register' ? 'auth-tab active' : 'auth-tab'}
                  aria-pressed={mode === 'register'}
                  disabled={busy}
                  onClick={() => changeMode('register')}
                >
                  Create account
                </button>
              </div>
              <div className="auth-content">
                <p className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Get started'}</p>
                <h2 id="auth-title">{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
                <p className="form-intro">{mode === 'login' ? 'Pick up where your next career move begins.' : 'Your career workspace is just a few details away.'}</p>

                {authError && <p className="form-error" role="alert" aria-live="polite">{authError}</p>}
                <form onSubmit={submit} noValidate>
                  <div className="field">
                    <label htmlFor="email">Email address</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'email-error' : undefined}
                      onChange={event => {
                        setEmail(event.target.value);
                        setErrors(current => ({ ...current, email: undefined }));
                      }}
                    />
                    {errors.email && <p className="field-error" id="email-error" role="alert">{errors.email}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="password">Password</label>
                    <input
                      id="password"
                      name="password"
                      type="password"
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      minLength={mode === 'register' ? 12 : undefined}
                      required
                      value={password}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={[
                        mode === 'register' && 'password-hint',
                        errors.password && 'password-error',
                      ].filter(Boolean).join(' ') || undefined}
                      onChange={event => {
                        setPassword(event.target.value);
                        setErrors(current => ({ ...current, password: undefined }));
                      }}
                    />
                    {mode === 'register' && <p className="field-hint" id="password-hint">Use at least 12 characters.</p>}
                    {errors.password && <p className="field-error" id="password-error" role="alert">{errors.password}</p>}
                  </div>
                  <button className="submit-button" type="submit" disabled={busy}>
                    {busy ? (mode === 'login' ? 'Signing in...' : 'Creating account...') : (mode === 'login' ? 'Sign in' : 'Create account')}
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
          </div>
        )}
      </main>
      <footer>CareerOS <span aria-hidden="true">-</span> Your next move starts here</footer>
    </div>
  );
}

function HealthCard({ health, onRetry }: { health: Health; onRetry: () => void }) {
  const detail = health === 'online'
    ? 'The API health check is responding.'
    : health === 'checking'
      ? 'Contacting the API.'
      : 'Start the backend and database, then retry.';

  return (
    <section className="connection" aria-labelledby="connection-title">
      <div>
        <h2 id="connection-title">System connection</h2>
        <p className={`status ${health}`}><span aria-hidden="true" />{healthLabels[health]}</p>
        <p className="detail">{detail}</p>
      </div>
      <button className="secondary-button" onClick={onRetry} disabled={health === 'checking'}>Check again</button>
    </section>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
