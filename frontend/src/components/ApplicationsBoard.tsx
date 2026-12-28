import type { ApplicationStatus, JobApplication } from '../applications';
import { applicationStatuses, statusLabels, StatusBadge } from './StatusBadge';

interface ApplicationsBoardProps {
  applications: JobApplication[];
  onOpen(application: JobApplication): void;
  onStatusChange(id: string, status: ApplicationStatus): void;
}

export function ApplicationsBoard({
  applications,
  onOpen,
  onStatusChange,
}: ApplicationsBoardProps) {
  function drop(event: React.DragEvent<HTMLElement>, status: ApplicationStatus) {
    event.preventDefault();
    const applicationId = event.dataTransfer.getData('text/careeros-application');
    if (applicationId) onStatusChange(applicationId, status);
  }

  return (
    <div className="kanban-scroll" aria-label="Application Kanban board">
      <div className="kanban-board">
        {applicationStatuses.map(status => {
          const columnApplications = applications.filter(application => application.status === status);
          return (
            <section
              className="kanban-column"
              key={status}
              aria-label={`${statusLabels[status]} applications`}
              onDragOver={event => event.preventDefault()}
              onDrop={event => drop(event, status)}
            >
              <div className="kanban-column-heading">
                <span className={`column-dot dot-${status.toLowerCase()}`} aria-hidden="true" />
                <h3>{statusLabels[status]}</h3>
                <span className="column-count">{columnApplications.length}</span>
              </div>
              <div className="kanban-cards">
                {columnApplications.map(application => (
                  <article
                    className="kanban-card"
                    key={application.id}
                    draggable
                    onDragStart={event => {
                      event.dataTransfer.setData('text/careeros-application', application.id);
                      event.dataTransfer.effectAllowed = 'move';
                    }}
                  >
                    <button className="kanban-card-open" type="button" onClick={() => onOpen(application)}>
                      <span className="company-monogram" aria-hidden="true">
                        {application.companyName.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="kanban-card-copy">
                        <strong>{application.jobTitle}</strong>
                        <span>{application.companyName}</span>
                      </span>
                    </button>
                    <p className="kanban-card-meta">
                      {application.location || 'Location not set'}
                      <span aria-hidden="true">·</span>
                      {new Intl.DateTimeFormat(undefined, {
                        month: 'short',
                        day: 'numeric',
                        timeZone: 'UTC',
                      }).format(new Date(`${application.applicationDate}T00:00:00Z`))}
                    </p>
                    <label className="sr-only" htmlFor={`board-status-${application.id}`}>
                      Change status for {application.jobTitle} at {application.companyName}
                    </label>
                    <select
                      id={`board-status-${application.id}`}
                      className="card-status-select"
                      aria-label={`Change status for ${application.jobTitle} at ${application.companyName}`}
                      value={application.status}
                      onChange={event => onStatusChange(
                        application.id,
                        event.target.value as ApplicationStatus,
                      )}
                    >
                      {applicationStatuses.map(option => (
                        <option value={option} key={option}>{statusLabels[option]}</option>
                      ))}
                    </select>
                  </article>
                ))}
                {!columnApplications.length && <p className="column-empty">Drop an application here</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
