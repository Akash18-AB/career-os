import { useEffect, useMemo, useState } from 'react';
import {
  createApplication,
  deleteApplication,
  getApplication,
  getApplications,
  updateApplication,
  updateApplicationStatus,
  type ApplicationInput,
  type ApplicationStatus,
  type JobApplication,
} from '../applications';
import { ApplicationDetails } from '../components/ApplicationDetails';
import { ApplicationForm } from '../components/ApplicationForm';
import { ApplicationsBoard } from '../components/ApplicationsBoard';
import { ApplicationsList } from '../components/ApplicationsList';
import { Modal } from '../components/Modal';
import { applicationStatuses, statusLabels } from '../components/StatusBadge';

type DialogState =
  | { type: 'create' }
  | { type: 'edit'; application: JobApplication }
  | { type: 'details'; application: JobApplication };

function applicationDate(date: string): number {
  return new Date(`${date}T00:00:00Z`).getTime();
}

export function ApplicationsPage() {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [company, setCompany] = useState('');
  const [status, setStatus] = useState<ApplicationStatus | ''>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [view, setView] = useState<'board' | 'list'>('board');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [saving, setSaving] = useState(false);
  const [detailLoading, setDetailLoading] = useState('');
  const [updatingIds, setUpdatingIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getApplications()
      .then(records => {
        if (active) setApplications(records);
      })
      .catch(loadError => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load applications.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refresh]);

  const companies = useMemo(
    () => [...new Set(applications.map(application => application.companyName))].sort((a, b) => a.localeCompare(b)),
    [applications],
  );
  const filteredApplications = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return applications
      .filter(application => !status || application.status === status)
      .filter(application => !company || application.companyName === company)
      .filter(application => !needle || [
        application.companyName,
        application.jobTitle,
        application.location ?? '',
        application.jobDescription ?? '',
      ].some(value => value.toLocaleLowerCase().includes(needle)))
      .sort((left, right) => (sortOrder === 'newest' ? -1 : 1)
        * (applicationDate(left.applicationDate) - applicationDate(right.applicationDate)));
  }, [applications, company, search, sortOrder, status]);

  async function openDetails(application: JobApplication) {
    setDetailLoading(application.id);
    setError('');
    try {
      const current = await getApplication(application.id);
      setDialog({ type: 'details', application: current });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to open this application.');
    } finally {
      setDetailLoading('');
    }
  }

  async function save(input: ApplicationInput) {
    if (!dialog || dialog.type === 'details') return;
    setSaving(true);
    try {
      if (dialog.type === 'edit') {
        await updateApplication(dialog.application.id, input);
      } else {
        await createApplication(input);
      }
      setDialog(null);
      setRefresh(value => value + 1);
    } finally {
      setSaving(false);
    }
  }

  async function remove(application: JobApplication) {
    await deleteApplication(application.id);
    setDialog(null);
    setRefresh(value => value + 1);
  }

  async function changeStatus(id: string, nextStatus: ApplicationStatus) {
    if (updatingIds.includes(id)) return;
    setUpdatingIds(current => [...current, id]);
    setError('');
    try {
      const updated = await updateApplicationStatus(id, nextStatus);
      setApplications(current => current.map(application => (
        application.id === id ? updated : application
      )));
      if (dialog?.type === 'details' && dialog.application.id === id) {
        setDialog({ type: 'details', application: updated });
      }
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Unable to update application status.');
    } finally {
      setUpdatingIds(current => current.filter(applicationId => applicationId !== id));
    }
  }

  function clearFilters() {
    setSearch('');
    setCompany('');
    setStatus('');
  }

  return (
    <div className="applications-page">
      <section className="page-heading-row">
        <div>
          <p className="eyebrow">Your job search</p>
          <h2>Applications</h2>
          <p>Keep every opportunity moving, from first look to final decision.</p>
        </div>
        <button type="button" className="button-primary" onClick={() => setDialog({ type: 'create' })}>
          <span aria-hidden="true">+</span> Add application
        </button>
      </section>

      <section className="applications-toolbar" aria-label="Application filters and view options">
        <label className="search-control">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
          <span className="sr-only">Search applications</span>
          <input
            type="search"
            placeholder="Search role, company or location"
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </label>
        <label className="filter-control">
          <span className="sr-only">Filter by status</span>
          <select value={status} onChange={event => setStatus(event.target.value as ApplicationStatus | '')}>
            <option value="">All statuses</option>
            {applicationStatuses.map(option => <option value={option} key={option}>{statusLabels[option]}</option>)}
          </select>
        </label>
        <label className="filter-control company-filter">
          <span className="sr-only">Filter by company</span>
          <select value={company} onChange={event => setCompany(event.target.value)}>
            <option value="">All companies</option>
            {companies.map(option => <option value={option} key={option}>{option}</option>)}
          </select>
        </label>
        <label className="filter-control sort-control">
          <span className="sr-only">Sort by application date</span>
          <select value={sortOrder} onChange={event => setSortOrder(event.target.value as 'newest' | 'oldest')}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
        <div className="view-switch" role="group" aria-label="Application view">
          <button
            type="button"
            aria-pressed={view === 'board'}
            className={view === 'board' ? 'is-selected' : ''}
            onClick={() => setView('board')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v16H4zM14 4h6v10h-6zM14 17h6v3h-6z" /></svg>
            Board
          </button>
          <button
            type="button"
            aria-pressed={view === 'list'}
            className={view === 'list' ? 'is-selected' : ''}
            onClick={() => setView('list')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M3 6h.01M3 12h.01M3 18h.01" /></svg>
            List
          </button>
        </div>
      </section>

      {error && <p className="form-error page-form-error" role="alert">{error}</p>}
      {loading ? (
        <section className="page-loading" aria-label="Loading applications">
          <span className="spinner" aria-hidden="true" />
          <span>Loading your applications...</span>
        </section>
      ) : error && !applications.length ? (
        <section className="page-error">
          <h3>Applications could not be loaded</h3>
          <button type="button" className="button-primary" onClick={() => setRefresh(value => value + 1)}>Try again</button>
        </section>
      ) : !applications.length ? (
        <section className="applications-empty panel">
          <span className="empty-art large" aria-hidden="true">+</span>
          <p className="eyebrow">A fresh start</p>
          <h3>Your application workspace is ready.</h3>
          <p>Add your first opportunity to begin organizing your search. Your records are private to your account.</p>
          <button type="button" className="button-primary" onClick={() => setDialog({ type: 'create' })}>Add your first application</button>
        </section>
      ) : !filteredApplications.length ? (
        <section className="applications-empty panel">
          <span className="empty-art" aria-hidden="true">⌕</span>
          <h3>No matching applications</h3>
          <p>Try changing or clearing the current search and filters.</p>
          <button type="button" className="button-quiet" onClick={clearFilters}>Clear filters</button>
        </section>
      ) : (
        <section className="applications-results" aria-label={`${filteredApplications.length} applications`}>
          <div className="results-caption">
            <span>{filteredApplications.length} {filteredApplications.length === 1 ? 'application' : 'applications'}</span>
            {detailLoading && <span role="status">Opening application...</span>}
          </div>
          {view === 'board' ? (
            <ApplicationsBoard
              applications={filteredApplications}
              onOpen={openDetails}
              onStatusChange={changeStatus}
            />
          ) : (
            <ApplicationsList
              applications={filteredApplications}
              onOpen={openDetails}
              onStatusChange={changeStatus}
            />
          )}
        </section>
      )}

      {dialog?.type === 'create' && (
        <Modal title="Add an application" labelledBy="application-form-title" onClose={() => setDialog(null)}>
          <ApplicationForm busy={saving} onCancel={() => setDialog(null)} onSave={save} />
        </Modal>
      )}
      {dialog?.type === 'edit' && (
        <Modal title="Edit application" labelledBy="application-form-title" onClose={() => setDialog(null)}>
          <ApplicationForm
            application={dialog.application}
            busy={saving}
            onCancel={() => setDialog(null)}
            onSave={save}
          />
        </Modal>
      )}
      {dialog?.type === 'details' && (
        <ApplicationDetails
          application={dialog.application}
          onClose={() => setDialog(null)}
          onEdit={application => setDialog({ type: 'edit', application })}
          onDelete={remove}
        />
      )}
    </div>
  );
}
