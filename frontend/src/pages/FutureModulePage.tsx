import type { DashboardPage } from '../dashboardTypes';

const moduleDescriptions: Partial<Record<DashboardPage, { eyebrow: string; title: string; description: string }>> = {
  'find-jobs': {
    eyebrow: 'Opportunity discovery',
    title: 'Find jobs',
    description: 'Job search sources and saved searches are planned for a future milestone.',
  },
  resumes: {
    eyebrow: 'Career documents',
    title: 'Resumes',
    description: 'Resume storage and analysis are not available in this milestone.',
  },
  interviews: {
    eyebrow: 'Interview preparation',
    title: 'Interviews',
    description: 'Interview scheduling and preparation tools are planned for a future milestone. Your application interview dates remain available in Applications and Overview.',
  },
  analytics: {
    eyebrow: 'Career insights',
    title: 'Analytics',
    description: 'This milestone includes the application metrics on Overview. Deeper reporting is not available yet.',
  },
  'opt-tracker': {
    eyebrow: 'Work authorization',
    title: 'OPT Tracker',
    description: 'OPT date tracking is not available yet. CareerOS does not provide immigration or legal advice.',
  },
  settings: {
    eyebrow: 'Workspace preferences',
    title: 'Settings',
    description: 'Profile and notification settings are not available yet. Use the appearance control in the top bar to switch themes.',
  },
};

export function FutureModulePage({ page }: { page: DashboardPage }) {
  const module = moduleDescriptions[page] ?? {
    eyebrow: 'CareerOS',
    title: 'Coming soon',
    description: 'This module is planned for a future milestone.',
  };

  return (
    <section className="placeholder-page">
      <div className="placeholder-art" aria-hidden="true">
        <span className="placeholder-orbit orbit-a" />
        <span className="placeholder-orbit orbit-b" />
        <span className="placeholder-card-icon">{module.title.slice(0, 1)}</span>
      </div>
      <p className="eyebrow">{module.eyebrow}</p>
      <h2>{module.title}</h2>
      <p>{module.description}</p>
      <span className="coming-soon-pill">Planned - not implemented</span>
    </section>
  );
}
