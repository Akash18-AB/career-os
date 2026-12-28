# Phase 2 — Development foundation

## What exists
- Spring Boot service metadata endpoint and Actuator health endpoint (includes database connectivity).
- Responsive React/TypeScript registration and login forms with client validation and loading/error feedback.
- Spring Security session-cookie authentication with CSRF protection, account registration, current-user and logout endpoints.
- Authenticated starter dashboard that restores an existing session on refresh; live API health check remains available.
- PostgreSQL connection and Flyway baseline; domain migrations start in phase 3.
- Docker Compose development environment; CI workflow and smoke script.
- Backend auth/security and system controller tests; frontend auth and health client tests.

## Decision record
- ADR-006: Single repository with separate backend/frontend builds. Easier coordinated milestones and local setup.
- ADR-007: Use plain CSS for the initial screen; Tailwind can be added when shared UI components justify it.
- ADR-008: Local-only port bindings and generated development DB password. No internet-facing deployment yet.
- ADR-009: A health check reports connectivity; it does not prove authorization, application features or production readiness.
- ADR-010: Phase 2 provides session-based account access and a minimal protected workspace; career-domain entities and features remain in Phase 3.
- ADR-011: Use Node 22, Java 21 and PostgreSQL 17; pin direct npm dependencies and use the npm lockfile.

## Request path
Browser -> Nginx (or Vite development proxy) -> Spring Boot -> PostgreSQL health check.

## API
GET /api/v1/system
Example: {"service":"CareerOS","phase":"foundation"}

GET /actuator/health
Returns {"status":"UP"} if the configured dependencies are healthy, 503 on a reported DOWN state. Details are hidden.

POST /api/v1/auth/register and POST /api/v1/auth/login
Create an account or establish a server-side session. State-changing requests require the CSRF token from GET /api/v1/auth/csrf.

GET /api/v1/auth/me
Returns the current account for an authenticated session; otherwise returns 401.

POST /api/v1/auth/logout
Invalidates the authenticated session and requires a CSRF token.
