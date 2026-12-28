import type { Health } from '../health';
import type { DashboardPage } from '../dashboardTypes';
import { navigationItems } from '../dashboardTypes';
import type { UserAccount } from '../auth';

interface TopbarProps {
  page: DashboardPage;
  user: UserAccount;
  health: Health;
  theme: 'light' | 'dark';
  logoutBusy: boolean;
  onToggleTheme(): void;
  onLogout(): void;
  onOpenMobileNav(): void;
}

export function Topbar({
  page,
  user,
  health,
  theme,
  logoutBusy,
  onToggleTheme,
  onLogout,
  onOpenMobileNav,
}: TopbarProps) {
  const title = navigationItems.find(item => item.id === page)?.label ?? 'Overview';
  const displayName = user.email.split('@')[0].replace(/[._-]+/g, ' ');
  const initial = displayName.slice(0, 1).toUpperCase() || 'U';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-nav-toggle icon-button"
          aria-label="Open navigation"
          onClick={onOpenMobileNav}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
        <div>
          <p className="topbar-kicker">CAREEROS / WORKSPACE</p>
          <h1 className="topbar-title">{title}</h1>
        </div>
      </div>
      <div className="topbar-actions">
        <span className={`backend-pill ${health}`} role="status">
          <span aria-hidden="true" />
          {health === 'online' ? 'System online' : health === 'checking' ? 'Checking system' : 'System offline'}
        </span>
        <button
          type="button"
          className="icon-button theme-toggle"
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          onClick={onToggleTheme}
        >
          {theme === 'light' ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.1A8.3 8.3 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1z" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
          )}
        </button>
        <details className="profile-menu">
          <summary aria-label={`Profile menu for ${user.email}`}>
            <span className="profile-avatar" aria-hidden="true">{initial}</span>
            <span className="profile-email">{user.email}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
          </summary>
          <div className="profile-popover">
            <span className="profile-avatar large" aria-hidden="true">{initial}</span>
            <strong>{displayName}</strong>
            <span>{user.email}</span>
            <button type="button" onClick={onLogout} disabled={logoutBusy}>
              {logoutBusy ? 'Signing out...' : 'Sign out'}
            </button>
          </div>
        </details>
      </div>
    </header>
  );
}
