import type { ReactNode } from 'react';
import type { UserAccount } from '../auth';
import type { DashboardPage } from '../dashboardTypes';
import type { Health } from '../health';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface DashboardShellProps {
  page: DashboardPage;
  user: UserAccount;
  health: Health;
  theme: 'light' | 'dark';
  collapsed: boolean;
  mobileOpen: boolean;
  logoutBusy: boolean;
  error: string;
  children: ReactNode;
  onNavigate(page: DashboardPage): void;
  onCollapse(): void;
  onOpenMobileNav(): void;
  onCloseMobileNav(): void;
  onToggleTheme(): void;
  onLogout(): void;
}

export function DashboardShell(props: DashboardShellProps) {
  return (
    <div className={`app-shell theme-${props.theme}`}>
      <Sidebar
        activePage={props.page}
        collapsed={props.collapsed}
        mobileOpen={props.mobileOpen}
        onCollapse={props.onCollapse}
        onNavigate={props.onNavigate}
        onCloseMobile={props.onCloseMobileNav}
      />
      <div className="workspace-frame">
        <Topbar
          page={props.page}
          user={props.user}
          health={props.health}
          theme={props.theme}
          logoutBusy={props.logoutBusy}
          onToggleTheme={props.onToggleTheme}
          onLogout={props.onLogout}
          onOpenMobileNav={props.onOpenMobileNav}
        />
        {props.error && <div className="global-alert" role="alert">{props.error}</div>}
        <main className="main-content" id="main-content">
          {props.children}
        </main>
        <footer className="workspace-footer">
          <span>CareerOS</span>
          <span>Built for your next move</span>
        </footer>
      </div>
    </div>
  );
}
