import { useEffect, useState } from 'react';
import { getCurrentUser, logout, type UserAccount } from './auth';
import { DashboardShell } from './components/DashboardShell';
import type { DashboardPage } from './dashboardTypes';
import { checkHealth, type Health } from './health';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { AuthPage } from './pages/AuthPage';
import { FutureModulePage } from './pages/FutureModulePage';
import { OverviewPage } from './pages/OverviewPage';

export function App() {
  const [health, setHealth] = useState<Health>('checking');
  const [healthAttempt, setHealthAttempt] = useState(0);
  const [user, setUser] = useState<UserAccount | null | undefined>();
  const [authError, setAuthError] = useState('');
  const [shellError, setShellError] = useState('');
  const [page, setPage] = useState<DashboardPage>('overview');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);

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

  function authenticated(currentUser: UserAccount) {
    setAuthError('');
    setShellError('');
    setPage('overview');
    setUser(currentUser);
  }

  async function signOut() {
    setLogoutBusy(true);
    setShellError('');
    try {
      await logout();
      setUser(null);
      setPage('overview');
    } catch (error) {
      setShellError(error instanceof Error ? error.message : 'Unable to sign out.');
    } finally {
      setLogoutBusy(false);
    }
  }

  if (user === undefined) {
    return (
      <div className="auth-page">
        <header className="auth-page-header">
          <a className="brand-lockup" href="/" aria-label="CareerOS home">
            <span className="brand-mark" aria-hidden="true">C</span>
            <span className="brand">CareerOS</span>
          </a>
        </header>
        <main className="page-loading" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <span>Restoring your secure session...</span>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        health={health}
        authError={authError}
        onAuthenticated={authenticated}
        onRetryHealth={retryHealth}
      />
    );
  }

  let content;
  if (page === 'overview') {
    content = <OverviewPage user={user} onNavigate={setPage} />;
  } else if (page === 'applications') {
    content = <ApplicationsPage />;
  } else if (page === 'ai-assistant') {
    content = <AiAssistantPage />;
  } else {
    content = <FutureModulePage page={page} />;
  }

  return (
    <DashboardShell
      page={page}
      user={user}
      health={health}
      theme={theme}
      collapsed={sidebarCollapsed}
      mobileOpen={mobileNavOpen}
      logoutBusy={logoutBusy}
      error={shellError}
      onNavigate={setPage}
      onCollapse={() => setSidebarCollapsed(collapsed => !collapsed)}
      onOpenMobileNav={() => setMobileNavOpen(true)}
      onCloseMobileNav={() => setMobileNavOpen(false)}
      onToggleTheme={() => setTheme(current => current === 'light' ? 'dark' : 'light')}
      onLogout={signOut}
    >
      {content}
    </DashboardShell>
  );
}
