import { useEffect, useState } from 'react';
import {
  getApplicationStatusHistory,
  type JobApplication,
  type StatusHistoryEntry,
} from '../applications';
import { statusLabels, StatusBadge } from './StatusBadge';
import { Modal } from './Modal';

interface ApplicationDetailsProps {
  application: JobApplication;
  onClose(): void;
  onEdit(application: JobApplication): void;
  onDelete(application: JobApplication): Promise<void>;
}

function displayDate(value: string | null): string {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));
}

function displayEnum(value: string | null): string {
  if (!value) return 'Not specified';
  return value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());
}

function salaryRange(application: JobApplication): string {
  if (application.salaryMin === null || application.salaryMax === null) return 'Not specified';
  const amounts = [application.salaryMin, application.salaryMax]
    .map(amount => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(amount))
    .join(' - ');
  return application.salaryCurrency ? `${application.salaryCurrency} ${amounts}` : amounts;
}

export function ApplicationDetails({
  application,
  onClose,
  onEdit,
  onDelete,
}: ApplicationDetailsProps) {
  const [history, setHistory] = useState<StatusHistoryEntry[]>([]);
  const [historyError, setHistoryError] = useState('');
  const [historyLoading, setHistoryLoading] = useState(true);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    getApplicationStatusHistory(application.id)
      .then(entries => {
        if (active) setHistory(entries);
      })
      .catch(error => {
        if (active) setHistoryError(error instanceof Error ? error.message : 'Unable to load status history.');
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [application.id]);

  async function remove() {
    if (!window.confirm(`Delete the ${application.jobTitle} application at ${application.companyName}?`)) {
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      await onDelete(application);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Unable to delete this application.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal title={application.jobTitle} labelledBy="application-details-title" onClose={onClose}>
      <div className="application-details">
        <div className="detail-company-row">
          <div>
            <p className="detail-company">{application.companyName}</p>
            <p className="detail-location">{application.location || 'Location not specified'}</p>
          </div>
          <StatusBadge status={application.status} />
        </div>
        <dl className="detail-grid">
          <div><dt>Application date</dt><dd>{displayDate(application.applicationDate)}</dd></div>
          <div><dt>Interview date</dt><dd>{displayDate(application.interviewDate)}</dd></div>
          <div><dt>Follow-up date</dt><dd>{displayDate(application.followUpDate)}</dd></div>
          <div><dt>Employment</dt><dd>{displayEnum(application.employmentType)}</dd></div>
          <div><dt>Work arrangement</dt><dd>{displayEnum(application.workArrangement)}</dd></div>
          <div><dt>Visa sponsorship</dt><dd>{displayEnum(application.visaSponsorshipStatus)}</dd></div>
          <div><dt>Salary range</dt><dd>{salaryRange(application)}</dd></div>
          {application.jobUrl && (
            <div className="detail-span-two">
              <dt>Job posting</dt>
              <dd><a href={application.jobUrl} target="_blank" rel="noreferrer">{application.jobUrl}</a></dd>
            </div>
          )}
          {application.jobDescription && (
            <div className="detail-span-two"><dt>Job description</dt><dd className="pre-wrap">{application.jobDescription}</dd></div>
          )}
          {application.notes && (
            <div className="detail-span-two"><dt>Notes</dt><dd className="pre-wrap">{application.notes}</dd></div>
          )}
        </dl>

        <section className="status-history" aria-labelledby="status-history-title">
          <h3 id="status-history-title">Status history</h3>
          {historyLoading ? (
            <p className="muted-copy" role="status">Loading status history...</p>
          ) : historyError ? (
            <p className="inline-error" role="alert">{historyError}</p>
          ) : history.length ? (
            <ol>
              {history.map(entry => (
                <li key={entry.id}>
                  <span className="history-dot" aria-hidden="true" />
                  <span>
                    <strong>{entry.previousStatus ? statusLabels[entry.previousStatus] : 'Application created'}</strong>
                    {entry.previousStatus && <> to <strong>{statusLabels[entry.newStatus]}</strong></>}
                    {!entry.previousStatus && <> as <strong>{statusLabels[entry.newStatus]}</strong></>}
                    <small>{new Intl.DateTimeFormat(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(new Date(entry.changedAt))}</small>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="muted-copy">No status changes have been recorded.</p>
          )}
        </section>
        {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
        <div className="dialog-actions">
          <button type="button" className="button-danger-quiet" onClick={remove} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
          <button type="button" className="button-quiet" onClick={onClose}>Close</button>
          <button type="button" className="button-primary" onClick={() => onEdit(application)}>Edit application</button>
        </div>
      </div>
    </Modal>
  );
}
