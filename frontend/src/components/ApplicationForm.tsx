import { useState, type FormEvent } from 'react';
import type {
  ApplicationInput,
  ApplicationStatus,
  EmploymentType,
  JobApplication,
  VisaSponsorshipStatus,
  WorkArrangement,
} from '../applications';
import { applicationStatuses, statusLabels } from './StatusBadge';

interface ApplicationFormProps {
  application?: JobApplication;
  busy: boolean;
  onCancel(): void;
  onSave(input: ApplicationInput): Promise<void>;
}

function today(): string {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function initialValues(application?: JobApplication): ApplicationInput {
  return {
    companyName: application?.companyName ?? '',
    jobTitle: application?.jobTitle ?? '',
    jobDescription: application?.jobDescription ?? '',
    jobUrl: application?.jobUrl ?? '',
    location: application?.location ?? '',
    employmentType: application?.employmentType ?? null,
    workArrangement: application?.workArrangement ?? null,
    applicationDate: application?.applicationDate ?? today(),
    status: application?.status ?? 'APPLIED',
    salaryMin: application?.salaryMin ?? null,
    salaryMax: application?.salaryMax ?? null,
    salaryCurrency: application?.salaryCurrency ?? '',
    interviewDate: application?.interviewDate ?? null,
    followUpDate: application?.followUpDate ?? null,
    visaSponsorshipStatus: application?.visaSponsorshipStatus ?? 'UNKNOWN',
    notes: application?.notes ?? '',
  };
}

export function ApplicationForm({ application, busy, onCancel, onSave }: ApplicationFormProps) {
  const [values, setValues] = useState<ApplicationInput>(() => initialValues(application));
  const [error, setError] = useState('');

  function setValue<K extends keyof ApplicationInput>(key: K, value: ApplicationInput[K]) {
    setValues(current => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if ((values.salaryMin === null) !== (values.salaryMax === null)) {
      setError('Enter both the minimum and maximum salary, or leave both blank.');
      return;
    }
    if (values.salaryMin !== null && values.salaryMax !== null && values.salaryMin > values.salaryMax) {
      setError('Minimum salary cannot exceed maximum salary.');
      return;
    }

    try {
      await onSave({
        ...values,
        companyName: values.companyName.trim(),
        jobTitle: values.jobTitle.trim(),
        jobDescription: values.jobDescription?.trim() || null,
        jobUrl: values.jobUrl?.trim() || null,
        location: values.location?.trim() || null,
        salaryCurrency: values.salaryCurrency?.trim().toUpperCase() || null,
        notes: values.notes?.trim() || null,
      });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save this application.');
    }
  }

  return (
    <form className="application-form" onSubmit={submit}>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-grid">
        <label className="form-field">
          <span>Company name <i aria-hidden="true">*</i></span>
          <input required maxLength={160} value={values.companyName} onChange={event => setValue('companyName', event.target.value)} />
        </label>
        <label className="form-field">
          <span>Job title <i aria-hidden="true">*</i></span>
          <input required maxLength={200} value={values.jobTitle} onChange={event => setValue('jobTitle', event.target.value)} />
        </label>
        <label className="form-field form-span-two">
          <span>Job posting URL</span>
          <input
            type="url"
            inputMode="url"
            placeholder="https://..."
            value={values.jobUrl ?? ''}
            onChange={event => setValue('jobUrl', event.target.value || null)}
          />
        </label>
        <label className="form-field">
          <span>Location</span>
          <input maxLength={200} value={values.location ?? ''} onChange={event => setValue('location', event.target.value || null)} />
        </label>
        <label className="form-field">
          <span>Employment type</span>
          <select value={values.employmentType ?? ''} onChange={event => setValue('employmentType', (event.target.value || null) as EmploymentType | null)}>
            <option value="">Not specified</option>
            <option value="FULL_TIME">Full time</option>
            <option value="PART_TIME">Part time</option>
            <option value="CONTRACT">Contract</option>
            <option value="INTERNSHIP">Internship</option>
            <option value="TEMPORARY">Temporary</option>
            <option value="OTHER">Other</option>
          </select>
        </label>
        <label className="form-field">
          <span>Work arrangement</span>
          <select value={values.workArrangement ?? ''} onChange={event => setValue('workArrangement', (event.target.value || null) as WorkArrangement | null)}>
            <option value="">Not specified</option>
            <option value="ONSITE">On-site</option>
            <option value="HYBRID">Hybrid</option>
            <option value="REMOTE">Remote</option>
          </select>
        </label>
        <label className="form-field">
          <span>Application date <i aria-hidden="true">*</i></span>
          <input type="date" required value={values.applicationDate} onChange={event => setValue('applicationDate', event.target.value)} />
        </label>
        <label className="form-field">
          <span>Status <i aria-hidden="true">*</i></span>
          <select required value={values.status} onChange={event => setValue('status', event.target.value as ApplicationStatus)}>
            {applicationStatuses.map(status => <option value={status} key={status}>{statusLabels[status]}</option>)}
          </select>
        </label>
        <fieldset className="salary-fieldset form-span-two">
          <legend>Salary range <span>(optional)</span></legend>
          <div className="salary-fields">
            <label className="form-field">
              <span>Minimum</span>
              <input type="number" min="0" step="0.01" value={values.salaryMin ?? ''} onChange={event => setValue('salaryMin', event.target.value === '' ? null : Number(event.target.value))} />
            </label>
            <label className="form-field">
              <span>Maximum</span>
              <input type="number" min="0" step="0.01" value={values.salaryMax ?? ''} onChange={event => setValue('salaryMax', event.target.value === '' ? null : Number(event.target.value))} />
            </label>
            <label className="form-field currency-field">
              <span>Currency</span>
              <input maxLength={3} placeholder="USD" value={values.salaryCurrency ?? ''} onChange={event => setValue('salaryCurrency', event.target.value.toUpperCase())} />
            </label>
          </div>
        </fieldset>
        <label className="form-field">
          <span>Interview date</span>
          <input type="date" value={values.interviewDate ?? ''} onChange={event => setValue('interviewDate', event.target.value || null)} />
        </label>
        <label className="form-field">
          <span>Follow-up date</span>
          <input type="date" value={values.followUpDate ?? ''} onChange={event => setValue('followUpDate', event.target.value || null)} />
        </label>
        <label className="form-field">
          <span>Visa sponsorship</span>
          <select value={values.visaSponsorshipStatus} onChange={event => setValue('visaSponsorshipStatus', event.target.value as VisaSponsorshipStatus)}>
            <option value="UNKNOWN">Unknown</option>
            <option value="YES">Available</option>
            <option value="NO">Not available</option>
            <option value="NOT_APPLICABLE">Not applicable</option>
          </select>
        </label>
        <label className="form-field form-span-two">
          <span>Job description</span>
          <textarea rows={4} maxLength={20000} value={values.jobDescription ?? ''} onChange={event => setValue('jobDescription', event.target.value || null)} />
        </label>
        <label className="form-field form-span-two">
          <span>Notes</span>
          <textarea rows={3} maxLength={10000} value={values.notes ?? ''} onChange={event => setValue('notes', event.target.value || null)} />
        </label>
      </div>
      <div className="dialog-actions">
        <button type="button" className="button-quiet" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="submit" className="button-primary" disabled={busy}>
          {busy ? 'Saving...' : application ? 'Save changes' : 'Add application'}
        </button>
      </div>
    </form>
  );
}
