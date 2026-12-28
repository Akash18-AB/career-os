import type { DashboardPage } from '../dashboardTypes';
import { navigationItems } from '../dashboardTypes';

const iconPaths: Record<DashboardPage, string> = {
  overview: 'M3 3h7v7H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 14h7v7H3z',
  applications: 'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01',
  'find-jobs': 'M10 4h4l2 3h4v13H4V7h4l2-3z M4 11h16 M10 11v2h4v-2',
  resumes: 'M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M14 3v5h5 M9 13h7 M9 17h7',
  interviews: 'M4 5h16v13H8l-4 3V5z M8 10h8 M8 14h5',
  analytics: 'M4 19V5 M4 19h17 M8 15l4-4 3 2 5-6',
  'ai-assistant': 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z',
  'opt-tracker': 'M12 3l8 3v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6l8-3z M8 12l2.5 2.5L16 9',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 3.1-.2-.1a1.7 1.7 0 0 0-1.8-.1l-.2.1h-3.6l-.1-.2a1.7 1.7 0 0 0-1.5-1.1l-.2-.1-3.1-1.8.1-.2a1.7 1.7 0 0 0-.1-1.8l-.1-.2V11l.2-.1a1.7 1.7 0 0 0 1.1-1.5l.1-.2 1.8-3.1.2.1a1.7 1.7 0 0 0 1.8-.1l.2-.1h3.6l.1.2a1.7 1.7 0 0 0 1.5 1.1l.2.1 3.1 1.8-.1.2a1.7 1.7 0 0 0 .1 1.8l.1.2v3.6z',
};

interface SidebarProps {
  activePage: DashboardPage;
  collapsed: boolean;
  mobileOpen: boolean;
  onCollapse(): void;
  onNavigate(page: DashboardPage): void;
  onCloseMobile(): void;
}

export function Sidebar({
  activePage,
  collapsed,
  mobileOpen,
  onCollapse,
  onNavigate,
  onCloseMobile,
}: SidebarProps) {
  const isCollapsed = collapsed && !mobileOpen;

  return (
    <>
      {mobileOpen && (
        <button
          className="sidebar-scrim"
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
        />
      )}
      <aside className={`sidebar${isCollapsed ? ' is-collapsed' : ''}${mobileOpen ? ' is-mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <a className="brand-lockup" href="/" aria-label="CareerOS home">
            <span className="brand-mark" aria-hidden="true">C</span>
            {!isCollapsed && <span className="brand">CareerOS</span>}
          </a>
          <button
            type="button"
            className="sidebar-collapse"
            onClick={onCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <span aria-hidden="true">{isCollapsed ? '>' : '<'}</span>
          </button>
        </div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {(['workspace', 'career'] as const).map(group => (
            <div className="nav-group" key={group}>
              {!isCollapsed && <p className="nav-heading">{group === 'workspace' ? 'Workspace' : 'Career tools'}</p>}
              {navigationItems.filter(item => item.group === group).map(item => (
                <button
                  type="button"
                  key={item.id}
                  className={`nav-item${activePage === item.id ? ' is-active' : ''}`}
                  aria-current={activePage === item.id ? 'page' : undefined}
                  aria-label={item.label}
                  title={isCollapsed ? item.label : undefined}
                  onClick={() => {
                    onNavigate(item.id);
                    onCloseMobile();
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d={iconPaths[item.id]} />
                  </svg>
                  {!isCollapsed && <span>{item.label}</span>}
                  {!isCollapsed && item.id === 'ai-assistant' && <span className="nav-soon">Soon</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        {!isCollapsed && (
          <div className="sidebar-note">
            <span className="sidebar-note-mark" aria-hidden="true">C</span>
            <span><strong>CareerOS</strong><small>Career workspace</small></span>
          </div>
        )}
      </aside>
    </>
  );
}
