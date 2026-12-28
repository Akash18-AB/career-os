# Phase 3 — Hybrid career dashboard

## Implemented

- Session-authenticated CareerOS workspace with a responsive sidebar, mobile navigation, profile/logout menu, and light/dark theme.
- Overview and Applications modules; future modules are visibly marked as not implemented.
- Database-derived application totals, active pipeline, interview/offer/rejection counts, response rate, six-month status activity, recent applications, status distribution, and upcoming interviews.
- User-owned application create/read/update/delete, status history, search, company/status filters, date sorting, Kanban drag-and-drop, and an accessible status selector alternative.
- An AI assistant landing area that clearly says no provider is configured and presents deterministic observations from saved application data instead of fabricated AI output.

## Architecture and data model

React + TypeScript calls the Spring Boot REST API using the existing same-origin session cookie and CSRF token flow. The backend derives the user from the authenticated session; the client cannot supply an owner ID. The service uses user-scoped repository queries for every application and history lookup. Applications not owned by the caller return 404. The composite `(application_id, user_id)` foreign key also prevents a status event from being associated with a different user's application.

Flyway migration `V3__create_job_applications.sql` adds:

- `job_applications`: UUID, owner, company, job title/description/URL, location, employment type, work arrangement, application/status dates, salary range/currency, visa-sponsorship status, notes, and timestamps. Database constraints restrict enumerations and salary/currency formats. Deleting a user cascades to their applications.
- `application_status_events`: owner-scoped status changes with previous/new status and timestamp. Creation records the initial status; updates record an event only when status changes. Application deletion cascades to its history.

Existing data and volumes are preserved; the migration is additive. Do not use `docker compose down -v` unless you explicitly intend to delete the local database volume.

## API

All routes below are under `/api/v1` and require the existing authenticated session. Mutating requests use the existing CSRF token/header.

| Method | Route | Purpose |
|---|---|---|
| `POST` | `/applications` | Create an application |
| `GET` | `/applications` | List applications; optional `status`, `company`, `search`, and `sort=newest|oldest` filters |
| `GET` | `/applications/{id}` | Retrieve an owned application |
| `PUT` | `/applications/{id}` | Replace an owned application's editable fields |
| `PATCH` | `/applications/{id}/status` | Change status and record history |
| `GET` | `/applications/{id}/status-history` | Read owned application's status history |
| `DELETE` | `/applications/{id}` | Delete an owned application and its history |
| `GET` | `/dashboard` | Retrieve the authenticated user's real dashboard statistics |

Application statuses are `WISHLIST`, `APPLIED`, `SCREENING`, `INTERVIEW`, `OFFER`, `REJECTED`, and `WITHDRAWN`. No extra transition graph is imposed; any valid status can be changed to any other valid status, and same-status updates do not add history.

## Metric definitions

- **Active applications:** Applied + Screening + Interview + Offer.
- **Response rate:** (Screening + Interview + Offer + Rejected) / (those statuses + Applied), expressed as a percentage to one decimal place; zero when the denominator is zero. Wishlist and Withdrawn are excluded.
- **Interviews, offers, rejections:** Counts currently in the corresponding status.
- **Application activity:** Number of status events per UTC calendar month for the current month and preceding five months. Initial application status is an event.
- **Upcoming interviews:** Up to five Interview-status applications with interview dates from today onward, ordered by interview date.
- **Recent applications:** Five most recently created records.

## Limitations and remaining milestones

- No AI provider is configured; the assistant area is a transparent unavailable state with data-based observations only.
- Find Jobs, Resumes, Interviews scheduling, Analytics, OPT Tracker, and Settings are placeholders, not functional features.
- Status changes accept any valid enum-to-enum transition; there is no business-specific transition policy.
- Local-development security and deployment posture are not production-ready. Production hosting, operational monitoring, backup/recovery, and a dedicated security review remain out of scope.

## Verification

The Phase 3 backend/frontend test and build results, isolated PostgreSQL API integration checks, and browser QA are tracked in [verification.md](./verification.md).

`JobApplicationListingPostgresTest` exercises the user-scoped application-listing service and an authenticated HTTP listing against PostgreSQL. It runs when `CAREEROS_TEST_DATABASE_URL` is set to a PostgreSQL JDBC URL and also requires `CAREEROS_TEST_DATABASE_USER` and `CAREEROS_TEST_DATABASE_PASSWORD`. Point these variables only at a disposable test database; the suite applies Flyway migrations and rolls test data back.
