import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createApplication,
  getApplications,
  updateApplicationStatus,
  type ApplicationInput,
} from './applications';

const response = (body: unknown, status = 200) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const csrfResponse = () =>
  response({ headerName: 'X-CSRF-TOKEN', token: 'csrf-token' });

const application: ApplicationInput = {
  companyName: 'Northstar',
  jobTitle: 'Product Designer',
  jobDescription: null,
  jobUrl: null,
  location: 'Remote',
  employmentType: 'FULL_TIME',
  workArrangement: 'REMOTE',
  applicationDate: '2026-12-20',
  status: 'APPLIED',
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: null,
  interviewDate: null,
  followUpDate: null,
  visaSponsorshipStatus: 'UNKNOWN',
  notes: null,
};

afterEach(() => vi.unstubAllGlobals());

describe('application API', () => {
  it('sends authenticated list filters to the backend', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response([]));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getApplications({
      status: 'INTERVIEW',
      company: 'North star',
      search: 'designer',
      sort: 'oldest',
    })).resolves.toEqual([]);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/applications?status=INTERVIEW&company=North+star&search=designer&sort=oldest',
      expect.objectContaining({ credentials: 'same-origin' }),
    );
  });

  it('creates an application with a CSRF token', async () => {
    const created = { ...application, id: 'app-1', createdAt: '', updatedAt: '' };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(csrfResponse())
      .mockResolvedValueOnce(response(created, 201));
    vi.stubGlobal('fetch', fetchMock);

    await expect(createApplication(application)).resolves.toEqual(created);
    const init = fetchMock.mock.calls[1][1] as RequestInit;
    const headers = new Headers(init.headers);
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('same-origin');
    expect(headers.get('X-CSRF-TOKEN')).toBe('csrf-token');
    expect(JSON.parse(String(init.body))).toEqual(application);
  });

  it('persists status changes through the dedicated endpoint', async () => {
    const updated = {
      ...application,
      id: 'app-1',
      status: 'INTERVIEW',
      createdAt: '',
      updatedAt: '',
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(csrfResponse())
      .mockResolvedValueOnce(response(updated));
    vi.stubGlobal('fetch', fetchMock);

    await expect(updateApplicationStatus('app-1', 'INTERVIEW'))
      .resolves.toEqual(updated);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/v1/applications/app-1/status',
      expect.objectContaining({
        method: 'PATCH',
        credentials: 'same-origin',
        body: JSON.stringify({ status: 'INTERVIEW' }),
      }),
    );
  });
});
