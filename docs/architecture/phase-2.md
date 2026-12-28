# Phase 2 — Development foundation

## What exists
- Spring Boot service metadata endpoint and Actuator health endpoint (includes database connectivity).
- React/TypeScript foundation screen with live health check.
- PostgreSQL connection and Flyway baseline; domain migrations start in phase 3.
- Docker Compose development environment; CI workflow and smoke script.
- API controller and frontend health client tests.

## Decision record
- ADR-006: Single repository with separate backend/frontend builds. Easier coordinated milestones and local setup.
- ADR-007: Use plain CSS for the initial screen; Tailwind can be added when shared UI components justify it.
- ADR-008: Local-only port bindings and generated development DB password. No internet-facing deployment yet.
- ADR-009: A health check reports connectivity; it does not prove authorization, application features or production readiness.
- ADR-010: Spring Security and domain entities belong to Phase 3. No private user data is processed by this foundation.
- ADR-011: Use Node 22, Java 21 and PostgreSQL 17; pin direct npm dependencies and use the npm lockfile.

## Request path
Browser -> Nginx (or Vite development proxy) -> Spring Boot -> PostgreSQL health check.

## API
GET /api/v1/system
Example: {"service":"CareerOS","phase":"foundation"}

GET /actuator/health
Returns {"status":"UP"} if the configured dependencies are healthy, 503 on a reported DOWN state. Details are hidden.
