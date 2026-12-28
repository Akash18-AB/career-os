# CareerOS
## Phase 1 — Product Requirements & System Design

- **Status:** Proposed v0.1 · 2026-12-27
- **Repository:** `career-os` (working name)
- **Owner:** Akash Bhandari
- **Purpose:** A self-hostable, open-source career management application and a demonstrable software engineering portfolio project.

> This is a design specification, not a claim that any functionality has already been implemented. All performance and quality targets require validation.

## 1. Problem and goals

Job seekers often track applications, resume versions, interviews and follow-ups using disconnected spreadsheets, documents and calendars. CareerOS provides one private workspace for managing the job search, understanding resume alignment and preparing for interviews.

Primary personas:
- Student or new graduate applying to multiple companies.
- Experienced professional managing a career transition.
- Developer who wants to self-host, audit or extend the application.

Success means that a new user can install the application using a documented local setup, create an account, organize applications, analyze a resume against a job description, export their records, and delete their account.

## 2. Scope

### v0.1 — Minimum viable product (MVP)

| ID | Feature | Priority | Acceptance criterion |
|---|---|---|---|
| F01 | Local accounts | P0 | A user can register, sign in and sign out; invalid credentials are rejected safely. |
| F02 | Application tracker | P0 | Create, read, edit and delete an application; each user sees only their own records. |
| F03 | Pipeline | P0 | Record Applied, Screening, Interview, Offer, Rejected or Withdrawn; record each status change and its timestamp. |
| F04 | Job search and filters | P0 | Filter and search by company, role, status and date; paginate results. |
| F05 | Resume text and job description analysis | P0 | Compare user-provided text with a job description and show transparent skill matches, missing terms and evidence; no external AI key is needed. |
| F06 | Dashboard | P0 | Display totals by status, application trends and upcoming follow-ups, with empty states. |
| F07 | Reminders | P1 | Create, complete and reschedule reminders; see due/overdue items inside the app. |
| F08 | Data portability and deletion | P0 | Export personal workspace data and delete the account and associated records. |
| F09 | Documentation and installability | P0 | A clean installation runs from documented setup using Docker Compose and a sample environment file. |

### Later releases (not promised in MVP)

- PDF/DOCX upload and text extraction with file-type checks, limits and privacy protections.
- Optional AI-generated interview practice and resume suggestions, only when enabled by the user.
- Optional email/calendar reminders, recruiter contacts and multiple resume versions.
- Redis-backed jobs or caching when profiling reveals a need.
- Cloud deployment, optional object storage, distributed workers and observability improvements.
- Optional consent-based job data integrations with approved APIs.

### Explicitly out of scope

Automatic mass applications, scraping restricted sites, collecting employer credentials, guaranteed ATS scores, inferred visa sponsorship eligibility, storing passwords in plaintext, sending personal resume text to an AI provider by default, and automated decisions about a person's employability.

## 3. User stories

- As a job seeker, I can add an application with company, role, posting URL, description, dates and notes so I have one record.
- As a job seeker, I can update status and view history so I understand the timeline.
- As a job seeker, I can search and filter records to prioritize follow-ups.
- As a job seeker, I can compare my resume text with a job description and see which terms match.
- As a job seeker, I can distinguish application outcomes and follow-up dates in a dashboard.
- As a privacy-conscious user, I can export or delete my data.
- As an open-source contributor, I can run, test and extend the product without a paid external account.

Example user journey: Register → add application → update status → paste resume and job description → inspect matching skills → set reminder → export records.

## 4. Architecture

Start with a modular monolith and add separate services only when justified. This reduces deployment and debugging effort while retaining clean module boundaries.

```mermaid
flowchart TD
    U[Browser] --> F[React and TypeScript]
    F -->|JSON over HTTPS in production; same origin| A[Spring Boot REST API]
    A --> S[Account and authorization]
    A --> T[Application tracker]
    A --> M[Resume analysis]
    A --> D[Dashboard and reminders]
    S --> DB[(PostgreSQL)]
    T --> DB
    D --> DB
    M --> T
```

MVP technologies:
- Java 21, Spring Boot, Spring Security, Maven.
- React, TypeScript, Vite; Tailwind CSS optional.
- PostgreSQL and Flyway schema migrations.
- JUnit, Mockito, integration tests against PostgreSQL (Testcontainers where supported), frontend component tests.
- Docker Compose, GitHub Actions, API documentation with OpenAPI.

Production deployment target (later): managed PostgreSQL, container hosting, TLS, managed secrets, backups and monitoring. AWS is an option, not an MVP dependency.

Architecture decisions:
- ADR-001: Modular monolith instead of microservices at the start. Lower operational complexity; extract modules when independent scaling or release cadence becomes necessary.
- ADR-002: PostgreSQL for relational integrity, transactions and query support.
- ADR-003: Spring Security server-side sessions with HttpOnly, Secure (in production), SameSite cookies and CSRF protection for browser actions; avoid storing long-lived bearer tokens in browser storage.
- ADR-004: Deterministic, transparent resume matching first. No paid AI key, no fabricated ATS score, no external data transfer. Optional Python/FastAPI AI service later if AI processing actually needs a separate runtime.
- ADR-005: Docker Compose local development; Kubernetes, Kafka, Redis and pgvector are deferred until engineering requirements justify them.

## 5. Data model

```mermaid
erDiagram
    USERS ||--o{ APPLICATIONS : owns
    APPLICATIONS ||--o{ STATUS_EVENTS : tracks
    APPLICATIONS ||--o{ REMINDERS : schedules
    USERS ||--o{ REMINDERS : owns
    USERS {
      uuid id PK
      string email UK
      string password_hash
      timestamptz created_at
    }
    APPLICATIONS {
      uuid id PK
      uuid user_id FK
      string company
      string role
      string posting_url
      text job_description
      string status
      date applied_on
      text notes
      timestamptz created_at
      timestamptz updated_at
    }
    STATUS_EVENTS {
      uuid id PK
      uuid application_id FK
      string previous_status
      string new_status
      timestamptz changed_at
    }
    REMINDERS {
      uuid id PK
      uuid user_id FK
      uuid application_id FK
      string title
      timestamptz due_at
      timestamptz completed_at
    }
```

Constraints:
- Normalize email consistently before uniqueness checks; use adaptive password hashing via Spring Security.
- Use a status constraint and an explicit status-transition operation. Creation/history and status updates are transactional.
- Index applications by (user_id, status), (user_id, created_at); reminders by (user_id, due_at). Revisit using EXPLAIN and measured workload.
- Enforce ownership on all queries. For reminders linked to applications, enforce same-user ownership via a composite foreign key or equivalent transactionally enforced design.
- Use UTC timestamps, converting to the user's local timezone in the interface.
- Cascading deletion or an explicit transactional purge removes related personal records.
- Resume analysis runs on submitted text in memory in MVP; no persistent resume text or raw analysis log required.

## 6. API proposal

Base path: /api/v1. JSON request/response, validation, pagination and consistent error responses. All endpoints except registration and login require authentication; appropriate CSRF protection is required for state-changing requests.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register | Create account |
| POST | /auth/login | Establish session |
| POST | /auth/logout | Invalidate session |
| GET | /auth/me | Current account |
| GET | /applications | List owned applications, with filters and pagination |
| POST | /applications | Create application |
| GET | /applications/{id} | Read owned record |
| PATCH | /applications/{id} | Update editable application fields |
| DELETE | /applications/{id} | Delete owned record |
| POST | /applications/{id}/status-events | Update status and audit history transactionally |
| GET | /applications/{id}/status-events | View history |
| POST | /resume/analysis | Analyze submitted resume and job description text |
| GET | /dashboard | Owned aggregate metrics |
| GET | /reminders | List owned reminders |
| POST | /reminders | Add reminder |
| PATCH | /reminders/{id} | Update or complete reminder |
| DELETE | /reminders/{id} | Remove reminder |
| GET | /account/export | Download own data as JSON |
| DELETE | /account | Delete account and associated data |

Example analysis response (illustrative):

```json
{
  "method": "skill-term-coverage-v1",
  "matchedSkills": ["Java", "SQL"],
  "missingSkills": ["Docker"],
  "coveragePercent": 67,
  "note": "Term coverage is not a hiring probability or an ATS score."
}
```

Method: normalize text, detect terms from a versioned skill vocabulary (include multiword terms and aliases using token boundaries), compare required detected job terms against resume terms, return matches and missing terms. Coverage = 100 × matched unique job skill terms / detected unique job skill terms, rounded; return null if no terms are detected. Do not encourage users to claim skills they lack.

## 7. Security, privacy and nonfunctional targets

These are design targets, not verified properties.

| Area | Target and validation |
|---|---|
| Authorization | Ownership-scoped queries; integration tests attempt cross-account access to every private resource. |
| Authentication | Adaptive password hashing, session invalidation, CSRF, authentication throttling; test unauthorized/invalid requests. |
| Privacy | Resume analysis local by default; no sensitive payloads in logs; account export/deletion verified by integration tests. |
| Input safety | Server-side validation, bounded request sizes, parameterized queries, safe frontend rendering and safe URL handling. |
| Reliability | Transactional state updates and migrations; exercise errors and database rollback. |
| Performance | Initial goal: p95 below 300 ms for application list under a documented local workload of 20 concurrent clients and 10,000 synthetic applications across accounts; measure environment and report actual results. |
| Accessibility | Keyboard navigation, explicit input labels, readable contrast, responsive layouts; test core flows manually. |
| Maintainability | Modular package boundaries, code review checklist, automated tests and reproducible builds. |
| Installability | No paid service required for MVP; follow README on a clean installation and record results. |
| Operations | Document backup, restore, secrets and upgrade procedures before recommending internet-facing self-hosting. |

Never upload real resumes, immigration documents, credentials or user datasets into GitHub. Demo and load-test data must be synthetic. A public deployment will require a separate readiness/security review.

## 8. MVP screen inventory

1. Registration and login.
2. Dashboard with status counts, trends and follow-ups.
3. Applications list with search/filter and create/edit form.
4. Application detail and status history.
5. Resume comparison with clearly labeled term coverage and evidence.
6. Reminders.
7. Account settings and export/delete actions.

Use a responsive, accessible interface with a consistent navigation sidebar on desktop and compact navigation on mobile. Avoid copying a proprietary interface exactly.

## 9. Proposed repository layout

```text
career-os/
├── backend/
│   ├── pom.xml
│   └── src/{main,test}/
├── frontend/
├── docs/
│   ├── architecture/
│   └── product/
├── scripts/
├── .github/workflows/
├── compose.yaml
├── .env.example
├── .gitignore
├── README.md
├── CONTRIBUTING.md
├── SECURITY.md
└── LICENSE
```

Suggested license: MIT, pending owner approval. No publication or licensing has occurred in Phase 1.

## 10. Implementation sequence

| Milestone | Deliverable | Completion gate |
|---|---|---|
| M1 | Requirements and design (this document) | Owner reviews scope and approves key assumptions. |
| M2 | Repository scaffold and local setup | Backend and frontend start; database health; first CI checks. |
| M3 | Accounts and data model | Registration/login/logout; migrations; isolation tests. |
| M4 | Application tracker and history | CRUD/filter/API tests and tracker interface work end to end. |
| M5 | Matching and dashboard | Deterministic analysis and accurate metrics against test data. |
| M6 | Reminders and privacy | Reminders, export, account deletion tested. |
| M7 | Release hardening | Security, accessibility, benchmarking, clean installation, documentation. |
| M8 | Portfolio release | Reproducible v0.1 tag, screenshots, demo, measured results; publish only with owner consent. |

## 11. Resume and interview outcomes

Describe only implemented and tested work. Potential bullet format after realization:
- Built an open-source career management application with Java/Spring Boot, React/TypeScript and PostgreSQL, supporting secure account-scoped application tracking and job-search analytics.
- Implemented a transparent skill matching pipeline with reproducible test cases and documented limitations.
- Automated build and test workflows using GitHub Actions and provided a reproducible Docker Compose installation.

Attach measured results only after tests are run and evidence recorded. Be ready to explain relational keys and indices, authorization, transactions, API contracts, choice of modular monolith over microservices, and matching algorithm trade-offs.

## 12. Decisions to review before development

1. Begin with a modular monolith, not microservices.
2. Keep the first release fully usable without paid APIs.
3. Use session-based browser authentication; consider OAuth later.
4. Use synthetic public demo data.
5. Publish the source under MIT if approved.
6. Verify name availability and select a final repository name prior to public release.

Phase 1 is ready for review. No code implementation, GitHub repository creation, deployment or measured benchmark is claimed by this document.
