# Qaryati Backend

Qaryati is a NestJS API for Palestinian village data, including geography,
population sources, history, heritage, economy, authentication, and audit
records.

## Architecture

```mermaid
flowchart LR
  Client -->|"/api/v1"| API[NestJS API]
  API --> Modules[Domain modules]
  Modules --> DB[(PostgreSQL + PostGIS)]
  Modules --> Redis[(Redis cache)]
  Modules --> Nominatim[Nominatim geocoding]
```

## Modules and owners

| Module folders | Owner |
| --- | --- |
| `auth`, `users`, `audit`, `security` | Member 1 |
| `villages` | Member 2 |
| `population`, `sources` | Member 3 |
| `history`, `heritage` | Member 4 |
| `geocoding`, `economy`, `health` | Member 5 |
| `logging`, `rate-limiting` | Team |

## Run

### Docker

Copy `.env.example` to `.env`, set `JWT_SECRET` to a random value at least 16
characters long, then start the services:

```sh
docker compose up --build
```

The API listens on port 3000 by default. To run the village seed:

```sh
docker compose --profile seed run --rm seed
```

### Locally

Use Node.js 24 and a running PostgreSQL/PostGIS and Redis instance. Copy
`.env.example` to `.env`, configure `DB_PASSWORD` and `JWT_SECRET`, install
dependencies, run migrations, and start the API:

```sh
npm ci
npm run migration:run
npm run start:dev
```

Run `npm run seed` to create the development seed data.

## Environment

Required values:

| Variable | Requirement |
| --- | --- |
| `DB_PASSWORD` | Non-empty PostgreSQL password |
| `JWT_SECRET` | At least 16 characters |

`.env.example` contains local development defaults and placeholders for other
configuration such as database, Redis, API URL, and CORS origins.

## Tests

```sh
npm run lint
npm run build
npm run test -- --runInBand --testPathIgnorePatterns='(integration|e2e)'
npm run test:e2e
```

## API conventions

- API routes are versioned under `/api/v1`.
- Protected routes use JWT bearer authentication and role checks. Roles are
  `viewer`, `editor`, `verifier`, and `admin`.
- Versioned updates use optimistic locking with `expectedVersion`; stale
  versions return `409 Conflict`.
- Deletions use soft delete where supported.
- Mutations and their audit records are written in the same database
  transaction.
- Errors use RFC 9457 problem details. Example:

```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "The supplied version is stale.",
  "instance": "/api/v1/villages/example",
  "code": "HTTP_409",
  "traceId": "request-id"
}
```

## Documentation

- [Project documentation](docs/)
- [Architecture decision records](docs/adr/): [ADR-001](docs/adr/adr-001-nestjs-and-typescript.md), [ADR-002](docs/adr/adr-002-modular-monolith.md), [ADR-003](docs/adr/adr-003-population-sources-conflicts.md), [ADR-004](docs/adr/adr-004-geocoding-adapter.md), [ADR-005](docs/adr/adr-005-audit-transaction.md), [ADR-006](docs/adr/adr-006-postgis-vs-lat-lng.md)
- [Report index](docs/report/README.md)
