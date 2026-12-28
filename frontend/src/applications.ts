import { getCsrfHeaders } from './auth';

export type ApplicationStatus =
  | 'WISHLIST'
  | 'APPLIED'
  | 'SCREENING'
  | 'INTERVIEW'
  | 'OFFER'
  | 'REJECTED'
  | 'WITHDRAWN';

export type EmploymentType =
  | 'FULL_TIME'
  | 'PART_TIME'
  | 'CONTRACT'
  | 'INTERNSHIP'
  | 'TEMPORARY'
  | 'OTHER';

export type WorkArrangement = 'ONSITE' | 'HYBRID' | 'REMOTE';
export type VisaSponsorshipStatus = 'UNKNOWN' | 'YES' | 'NO' | 'NOT_APPLICABLE';

export interface JobApplication {
  id: string;
  companyName: string;
  jobTitle: string;
  jobDescription: string | null;
  jobUrl: string | null;
  location: string | null;
  employmentType: EmploymentType | null;
  workArrangement: WorkArrangement | null;
  applicationDate: string;
  status: ApplicationStatus;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  interviewDate: string | null;
  followUpDate: string | null;
  visaSponsorshipStatus: VisaSponsorshipStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ApplicationInput = Omit<JobApplication, 'id' | 'createdAt' | 'updatedAt'>;

export interface StatusHistoryEntry {
  id: string;
  previousStatus: ApplicationStatus | null;
  newStatus: ApplicationStatus;
  changedAt: string;
}

export interface DashboardData {
  totalApplications: number;
  activeApplications: number;
  interviews: number;
  offers: number;
  rejections: number;
  responseRate: number;
  statusBreakdown: { status: ApplicationStatus; count: number }[];
  applicationActivity: { month: string; count: number }[];
  recentApplications: JobApplication[];
  upcomingInterviews: JobApplication[];
}

interface ApiError {
  message?: unknown;
  detail?: unknown;
  title?: unknown;
  fieldErrors?: unknown;
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');
  if (method !== 'GET' && method !== 'HEAD') {
    const csrfHeaders = await getCsrfHeaders();
    Object.entries(csrfHeaders).forEach(([name, value]) => headers.set(name, value));
  }

  const response = await fetch(`/api/v1${path}`, {
    ...init,
    method,
    headers,
    credentials: 'same-origin',
  });
  if (!response.ok) {
    let message: string | undefined;
    if (response.headers.get('content-type')?.includes('json')) {
      const payload: unknown = await response.json();
      if (payload && typeof payload === 'object') {
        const error = payload as ApiError;
        const candidate = error.message ?? error.detail ?? error.title;
        if (typeof candidate === 'string') message = candidate;
        if (error.fieldErrors && typeof error.fieldErrors === 'object') {
          const firstFieldError = Object.values(error.fieldErrors)
            .find(value => typeof value === 'string');
          if (typeof firstFieldError === 'string') {
            message = message ? `${message} ${firstFieldError}` : firstFieldError;
          }
        }
      }
    } else {
      const body = await response.text();
      if (body.trim()) message = body;
    }
    throw new Error(message ?? `Request failed (${response.status}).`);
  }
  return response;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await request(path, init);
  return response.json() as Promise<T>;
}

export function getDashboard(): Promise<DashboardData> {
  return requestJson('/dashboard');
}

export function getApplications(filters: {
  status?: ApplicationStatus | '';
  company?: string;
  search?: string;
  sort?: 'newest' | 'oldest';
} = {}): Promise<JobApplication[]> {
  const query = new URLSearchParams();
  if (filters.status) query.set('status', filters.status);
  if (filters.company) query.set('company', filters.company);
  if (filters.search) query.set('search', filters.search);
  if (filters.sort) query.set('sort', filters.sort);
  const suffix = query.size ? `?${query.toString()}` : '';
  return requestJson(`/applications${suffix}`);
}

export function getApplication(id: string): Promise<JobApplication> {
  return requestJson(`/applications/${encodeURIComponent(id)}`);
}

export function getApplicationStatusHistory(id: string): Promise<StatusHistoryEntry[]> {
  return requestJson(`/applications/${encodeURIComponent(id)}/status-history`);
}

export function createApplication(input: ApplicationInput): Promise<JobApplication> {
  return requestJson('/applications', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateApplication(
  id: string,
  input: ApplicationInput,
): Promise<JobApplication> {
  return requestJson(`/applications/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function updateApplicationStatus(
  id: string,
  status: ApplicationStatus,
): Promise<JobApplication> {
  return requestJson(`/applications/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function deleteApplication(id: string): Promise<void> {
  await request(`/applications/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
