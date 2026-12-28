import { useEffect, useState } from 'react';
import { getDashboard, type DashboardData, type JobApplication } from '../applications';
import type { UserAccount } from '../auth';
import type { DashboardPage } from '../dashboardTypes';
import { StatusBadge, statusLabels } from '../components/StatusBadge';

interface OverviewPageProps {
  user: UserAccount;
  onNavigate(page: DashboardPage): void;
}

function displayDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));
}

function ActivityChart({ data }: { data: DashboardData['applicationActivity'] }) {
  const max = Math.max(...data.map(point => point.count), 1);
  const baseline = 125;
  const chartHeight = 96;
  const barWidth = 28;
  const gap = 50;

  return (
    <div className="activity-chart">
      <svg
        viewBox="0 0 520 150"
        role="img"
        aria-label={`Application status activity over the last six months: ${data.map(point => `${point.month}, ${point.count}`).join('; ')}`}
      >
        <line x1="20" x2="500" y1={baseline} y2={baseline} className="chart-baseline" />
        {data.map((point, index) => {
          const height = point.count === 0 ? 3 : Math.max(8, point.count / max * chartHeight);
          const x = 35 + index * (barWidth + gap);
          return (
            <g key={point.month}>
              <rect
                x={x}
                y={baseline - height}
                width={barWidth}
                height={height}
                rx="7"
                className={point.count ? 'chart-bar' : 'chart-bar-empty'}
              />
              <text x={x + barWidth / 2} y="145" textAnchor="middle" className="chart-label">
                {new Intl.DateTimeFormat(undefined, { month: 'short', timeZone: 'UTC' })
                  .format(new Date(`${point.month}-01T00:00:00Z`))}
              </text>
              <text x={x + barWidth / 2} y={baseline - height - 8} textAnchor="middle" className="chart-value">
                {point.count || ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function RecentApplications({
  applications,
  onViewAll,
}: {
  applications: JobApplication[];
  onViewAll(): void;
}) {
  return (
    <section className="panel recent-panel" aria-labelledby="recent-title">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Latest activity</p>
          <h2 id="recent-title">Recent applications</h2>
        </div>
        <button type="button" className="text-button" onClick={onViewAll}>View all <span aria-hidden="true">-&gt;</span></button>
      </div>
      {applications.length ? (
        <ul className="recent-list">
          {applications.map(application => (
            <li key={application.id}>
              <span className="company-monogram" aria-hidden="true">
                {application.companyName.slice(0, 1).toUpperCase()}
              </span>
              <span className="recent-copy">
                <strong>{application.jobTitle}</strong>
                <span>{application.companyName} <span aria-hidden="true">·</span> {displayDate(application.applicationDate)}</span>
              </span>
              <StatusBadge status={application.status} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="panel-empty">
          <span className="empty-art" aria-hidden="true">+</span>
          <h3>No applications yet</h3>
          <p>Your application activity will appear here once you add your first role.</p>
          <button type="button" className="button-primary" onClick={onViewAll}>Add your first application</button>
        </div>
      )}
    </section>
  );
}

function UpcomingInterviews({ applications }: { applications: JobApplication[] }) {
  return (
    <section className="panel" aria-labelledby="upcoming-title">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Stay prepared</p>
          <h2 id="upcoming-title">Upcoming interviews</h2>
        </div>
      </div>
      {applications.length ? (
        <ul className="upcoming-list">
          {applications.map(application => (
            <li key={application.id}>
              <span className="interview-date">
                <strong>{new Intl.DateTimeFormat(undefined, {
                  day: '2-digit',
                  timeZone: 'UTC',
                }).format(new Date(`${application.interviewDate}T00:00:00Z`))}</strong>
                <small>{new Intl.DateTimeFormat(undefined, {
                  month: 'short',
                  timeZone: 'UTC',
                }).format(new Date(`${application.interviewDate}T00:00:00Z`))}</small>
              </span>
              <span className="upcoming-copy">
                <strong>{application.companyName}</strong>
                <span>{application.jobTitle}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="compact-empty">
          <span className="empty-art small" aria-hidden="true">◎</span>
          <p>No upcoming interviews on your calendar.</p>
          <span>Add an interview date to an application to see it here.</span>
        </div>
      )}
    </section>
  );
}

function StatusBreakdown({ data }: { data: DashboardData['statusBreakdown'] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  return (
    <section className="panel" aria-labelledby="breakdown-title">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Pipeline overview</p>
          <h2 id="breakdown-title">Application status</h2>
        </div>
      </div>
      <ul className="breakdown-list">
        {data.map(item => (
          <li key={item.status}>
            <div className="breakdown-label">
              <span>{statusLabels[item.status]}</span><strong>{item.count}</strong>
            </div>
            <div className="breakdown-track" aria-hidden="true">
              <span className={`breakdown-fill fill-${item.status.toLowerCase()}`} style={{
                width: `${total === 0 ? 0 : item.count / total * 100}%`,
              }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OverviewPage({ user, onNavigate }: OverviewPageProps) {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const firstName = user.email.split('@')[0].split(/[._-]/)[0];
  const greetingName = firstName.charAt(0).toUpperCase() + firstName.slice(1);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setDashboard(await getDashboard());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  if (loading) {
    return (
      <section className="page-loading" aria-label="Loading dashboard">
        <span className="spinner" aria-hidden="true" />
        <span>Loading your career overview...</span>
      </section>
    );
  }

  if (error || !dashboard) {
    return (
      <section className="page-error" role="alert">
        <h2>We could not load your overview</h2>
        <p>{error || 'Dashboard data is unavailable.'}</p>
        <button type="button" className="button-primary" onClick={() => void load()}>Try again</button>
      </section>
    );
  }

  const metrics = [
    { label: 'Total applications', value: dashboard.totalApplications, icon: 'A', accent: 'green' },
    { label: 'Active applications', value: dashboard.activeApplications, icon: '↗', accent: 'blue' },
    { label: 'Interviews', value: dashboard.interviews, icon: '◷', accent: 'violet' },
    { label: 'Offers', value: dashboard.offers, icon: '✓', accent: 'amber' },
    { label: 'Rejections', value: dashboard.rejections, icon: '—', accent: 'rose' },
    { label: 'Response rate', value: `${dashboard.responseRate}%`, icon: '%', accent: 'teal' },
  ];

  return (
    <div className="overview-page">
      <section className="welcome-banner">
        <div>
          <p className="eyebrow">Career snapshot</p>
          <h2>Good to see you, {greetingName}.</h2>
          <p>Your career journey, organized in one place. Here's how things are moving.</p>
        </div>
        <button type="button" className="button-primary welcome-action" onClick={() => onNavigate('applications')}>
          View applications <span aria-hidden="true">-&gt;</span>
        </button>
        <div className="welcome-orbit orbit-one" aria-hidden="true" />
        <div className="welcome-orbit orbit-two" aria-hidden="true" />
      </section>

      <section className="metric-grid" aria-label="Application statistics">
        {metrics.map(metric => (
          <article className="metric-card" key={metric.label}>
            <span className={`metric-icon metric-${metric.accent}`} aria-hidden="true">{metric.icon}</span>
            <div>
              <p>{metric.label}</p>
              <strong>{metric.value}</strong>
            </div>
          </article>
        ))}
      </section>

      <div className="overview-grid">
        <div className="overview-main-column">
          <section className="panel activity-panel" aria-labelledby="activity-title">
            <div className="panel-heading">
              <div>
                <p className="panel-kicker">Your momentum</p>
                <h2 id="activity-title">Application activity</h2>
              </div>
              <span className="period-pill">Last 6 months</span>
            </div>
            {dashboard.totalApplications ? (
              <ActivityChart data={dashboard.applicationActivity} />
            ) : (
              <div className="chart-empty">
                <div className="chart-empty-bars" aria-hidden="true"><i /><i /><i /><i /><i /></div>
                <p>Add applications to start tracking your activity.</p>
              </div>
            )}
          </section>
          <RecentApplications
            applications={dashboard.recentApplications}
            onViewAll={() => onNavigate('applications')}
          />
        </div>
        <aside className="overview-side-column" aria-label="Career pipeline details">
          <StatusBreakdown data={dashboard.statusBreakdown} />
          <UpcomingInterviews applications={dashboard.upcomingInterviews} />
        </aside>
      </div>
    </div>
  );
}
