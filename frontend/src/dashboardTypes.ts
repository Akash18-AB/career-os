export type DashboardPage =
  | 'overview'
  | 'applications'
  | 'find-jobs'
  | 'resumes'
  | 'interviews'
  | 'analytics'
  | 'ai-assistant'
  | 'opt-tracker'
  | 'settings';

export const navigationItems: {
  id: DashboardPage;
  label: string;
  group: 'workspace' | 'career';
}[] = [
  { id: 'overview', label: 'Overview', group: 'workspace' },
  { id: 'applications', label: 'Applications', group: 'workspace' },
  { id: 'find-jobs', label: 'Find Jobs', group: 'workspace' },
  { id: 'resumes', label: 'Resumes', group: 'career' },
  { id: 'interviews', label: 'Interviews', group: 'career' },
  { id: 'analytics', label: 'Analytics', group: 'career' },
  { id: 'ai-assistant', label: 'AI Assistant', group: 'career' },
  { id: 'opt-tracker', label: 'OPT Tracker', group: 'career' },
  { id: 'settings', label: 'Settings', group: 'career' },
];
