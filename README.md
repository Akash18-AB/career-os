# CareerOS

A self-hostable career management platform for job seekers, built as an engineering portfolio project.

**Status: Phase 3 — hybrid career dashboard.** CareerOS includes session-based registration/login, a protected dashboard with real application statistics, and private job-application management with a Kanban board and list view. Resume tools, job discovery, interview scheduling, analytics, OPT tracking and AI assistance are future milestones; no AI provider is configured. This remains a local-development prototype, not a production service.

## Architecture
React + TypeScript -> Spring Boot REST API -> PostgreSQL. Flyway manages schema changes. Docker Compose runs the local services together.

Read [Phase 1 requirements](docs/product/phase-1.md), [Phase 2 engineering decisions](docs/architecture/phase-2.md), [Phase 3 architecture and API](docs/architecture/phase-3.md), and [verification results](docs/architecture/verification.md).

## Quick start (Mac, Linux or compatible shell)

Prerequisites: Docker Desktop or Docker Engine with Compose v2, Git, and OpenSSL.

```sh
./scripts/setup-local.sh
docker compose up -d --build --wait --wait-timeout 180
./scripts/smoke-test.sh
```

Visit http://localhost:3000. The page should report **Backend online**. The REST API is accessible at http://localhost:8080/api/v1/system and health at http://localhost:8080/actuator/health. Ports are bound to localhost intentionally. Ensure 3000, 5432, and 8080 are available.

Stop: `docker compose down`. The database volume survives this command. **Only if you want to delete the local database**, use `docker compose down -v`.

If setup fails, run `docker compose ps` and `docker compose logs backend database frontend`. If a previous database volume exists, changing the password in .env will not update its original credentials.

## Native development

Install Java 21, Maven 3.9+, Node 22 and Docker Compose. On macOS with Homebrew:

```sh
brew install openjdk@21 maven node@22
brew install --cask docker
```

Open Docker Desktop first. If necessary add the Homebrew JDK/Node paths to your shell:
```sh
export JAVA_HOME="$(brew --prefix openjdk@21)/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$(brew --prefix node@22)/bin:$PATH"
java -version
mvn -version
node -v
```

From the repository root:
```sh
./scripts/setup-local.sh
docker compose up -d --wait database
set -a; . ./.env; set +a
export DATABASE_USER="$POSTGRES_USER"
export DATABASE_PASSWORD="$POSTGRES_PASSWORD"
export DATABASE_URL="jdbc:postgresql://localhost:5432/$POSTGRES_DB"
cd backend
mvn spring-boot:run
```

In a second terminal at the repository root:
```sh
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Quality checks

```sh
(cd backend && mvn -B verify)
(cd frontend && npm ci && npm test && npm run build)
```

CI also includes a Docker Compose smoke test. A workflow definition is not a passing CI run until a repository actually executes it.

## Security and publishing
Keep .env, credentials, and personal data out of source control. This prototype is restricted to local development and is not ready for public hosting. See [SECURITY.md](SECURITY.md). A license has not yet been adopted; owner approval is needed before public open-source release.
