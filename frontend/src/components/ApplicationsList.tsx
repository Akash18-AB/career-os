import type { ApplicationStatus, JobApplication } from '../applications';
import { applicationStatuses, statusLabels, StatusBadge } from './StatusBadge';

interface ApplicationsListProps {
  applications: JobApplication[];
  onOpen(application: JobApplication): void;
  onStatusChange(id: string, status: ApplicationStatus): void;
}

function applicationDate(date: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

function StatusSelect({
  application,
  onStatusChange,
}: {
  application: JobApplication;
  onStatusChange(id: string, status: ApplicationStatus): void;
}) {
  return (
    <>
      <label className="sr-only" htmlFor={`list-status-${application.id}`}>
        Change status for {application.jobTitle} at {application.companyName}
      </label>
      <select
        id={`list-status-${application.id}`}
        className="status-select"
        value={application.status}
        onChange={event => onStatusChange(application.id, event.target.value as ApplicationStatus)}
      >
        {applicationStatuses.map(status => (
          <option value={status} key={status}>{statusLabels[status]}</option>
        ))}
      </select>
    </>
  );
}

export function ApplicationsList({
  applications,
  onOpen,
  onStatusChange,
}: ApplicationsListProps) {
  return (
    <>
      <div className="table-scroll">
        <table className="applications-table">
          <thead>
            <tr>
              <th scope="col">Role</th>
              <th scope="col">Company</th>
              <th scope="col">Applied</th>
              <th scope="col">Status</th>
              <th scope="col"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {applications.map(application => (
              <tr key={application.id}>
                <td>
                  <button className="table-link" type="button" onClick={() => onOpen(application)}>
                    {application.jobTitle}
                  </button>
                  <span className="table-subtext">{application.location || 'Location not set'}</span>
                </td>
                <td>{application.companyName}</td>
                <td>{applicationDate(application.applicationDate)}</td>
                <td>
                  <StatusBadge status={application.status} />
                  <StatusSelect application={application} onStatusChange={onStatusChange} />
                </td>
                <td>
                  <button type="button" className="text-button" onClick={() => onOpen(application)}>View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mobile-application-list">
        {applications.map(application => (
          <li key={application.id} className="mobile-application-card">
            <button type="button" className="mobile-application-open" onClick={() => onOpen(application)}>
              <strong>{application.jobTitle}</strong>
              <span>{application.companyName}</span>
            </button>
            <div className="mobile-card-meta">
              <span>{applicationDate(application.applicationDate)}</span>
              <StatusBadge status={application.status} />
            </div>
            <StatusSelect application={application} onStatusChange={onStatusChange} />
          </li>
        ))}
      </ul>
    </>
  );
}
