# Qaryati Backend

Qaryati is a Palestinian Villages Knowledge Platform that provides information about Palestinian villages, their population, history, cultural heritage, and economic activities.

This project was developed as part of the Advanced Software Engineering course.

## Features

- Village information, administrative lookups, alternative names, and village relations.
- Arabic fuzzy search and nearby village search using PostGIS.
- Population records, data sources, and conflict resolution.
- History and cultural heritage.
- Economic activities and public facilities.
- Geocoding using OpenStreetMap Nominatim.
- Authentication and role-based access control.
- Data verification and transactional audit logging.
- Redis caching and health checks.
- Unified HTTP error responses based on RFC 9457.
- Automated testing and performance optimization.

## Technologies

| Technology                | Purpose                         |
| ------------------------- | ------------------------------- |
| NestJS                    | Backend framework               |
| TypeScript                | Programming language            |
| PostgreSQL and PostGIS    | Database and geographic queries |
| TypeORM                   | Database access and migrations  |
| Redis                     | Caching                         |
| Docker and Docker Compose | Running application services    |
| Swagger / OpenAPI         | API documentation               |
| Apidog                    | Public API documentation        |
| Passport JWT              | Authentication                  |
| Argon2id                  | Password hashing                |
| Pino                      | Structured logging              |
| Jest and Supertest        | Automated testing               |
| Grafana k6                | Performance testing             |
| GitHub Actions            | Continuous integration          |

## Architecture

The project follows a modular monolith architecture. Each module is responsible for a specific part of the system.

Controllers handle HTTP requests, services contain application logic, and repositories handle database access.

The architecture combines layered and selective hexagonal approaches according to module requirements.

Repository ports and adapters separate application logic from infrastructure where appropriate. External geocoding integration is isolated behind a provider abstraction.

PostgreSQL stores application data, PostGIS supports geographic queries, and Redis reduces repeated database queries through caching.

Architecture decisions and their justifications are documented in the [Architecture Decision Records](docs/adr/).

## Project Structure

- `src/modules/` - Application modules.
- `src/common/` - Shared application components.
- `src/database/` - Database configuration, migrations, and seeds.
- `docs/` - Project documentation.
- `test/` - Automated and performance tests.
- `scripts/` - Utility scripts.

## Getting Started

### Requirements

- Git
- Node.js 24 and npm
- Docker and Docker Compose

### 1. Clone the repository

```bash
git clone https://github.com/aseelqusy/qaryati-backend.git
cd qaryati-backend
```

### 2. Configure the environment

Copy `.env.example` to `.env`.

Set `DB_PASSWORD` and a strong random `JWT_SECRET` containing at least 32 bytes.

Configure the remaining environment variables according to `.env.example`.

Do not commit the `.env` file or expose credentials.

### 3. Start the application

```bash
docker compose up -d --build
```

Database migrations are applied automatically on startup.

### 4. Seed village data

```bash
docker compose --profile seed run --rm seed
```

### 5. Check the services

```bash
docker compose ps
```

The application, PostgreSQL, and Redis should be running.

### 6. Verify application health

```bash
curl http://localhost:3000/health/live
curl http://localhost:3000/health/ready
```

## API Access

### Public API Documentation

The published API documentation is available through Apidog:

[Qaryati Public API Documentation](https://yptb12daqs.apidog.io/)

The exported OpenAPI specification contains 47 paths and 76 API operations.

Business API endpoints are versioned under `/api/v1`.

### Local API Access

| Resource  | URL                                |
| --------- | ---------------------------------- |
| Base API  | http://localhost:3000/api/v1       |
| Swagger   | http://localhost:3000/api/docs     |
| Liveness  | http://localhost:3000/health/live  |
| Readiness | http://localhost:3000/health/ready |

These local addresses are available when the application is running on the local machine.

Protected endpoints require a valid JWT access token and the appropriate user role.

See the [Auth & Security Documentation](docs/auth-security.md) for authentication and authorization instructions.

## Testing

Install the project dependencies:

```bash
npm ci
```

Database and Redis services must be available for tests that require them.

Create the dedicated `qaryati_test_db` database and apply the required migrations before executing database-writing tests.

Configure the test environment variables:

| Variable     | Value                 |
| ------------ | --------------------- |
| DB_NAME      | qaryati_test_db       |
| NODE_ENV     | test                  |
| API_BASE_URL | http://localhost:3000 |

Run the automated tests:

```bash
npm test
npm run test:e2e
npm run test:cov
```

Database-writing tests must not use the main application database.

## Performance Testing

Performance tests were implemented using Grafana k6.

The evaluated scenarios include:

- Villages read-heavy workload.
- Villages high-concurrency stress testing.
- Economy read-heavy workload.
- Authenticated user-management writes.
- Population write operations.

Performance optimizations include Redis caching, database indexing, batch source loading, and batch adjacent-year lookup.

Test configurations, measured results, bottleneck analysis, before-and-after comparisons, and limitations are documented in the [Performance Report](docs/report/performance/performance-report.md).

Performance test scripts are available in [test/k6](test/k6/).

`K6_TEST_MODE` is disabled by default and must not be enabled in production.

## Documentation

| Document                      | Link                                                                 |
| ----------------------------- | -------------------------------------------------------------------- |
| Module Reports                | [Report Index](docs/report/README.md)                                |
| Architecture Decision Records | [ADRs](docs/adr/)                                                    |
| Database ERDs                 | [Database Diagrams](docs/erd/)                                       |
| Auth & Security               | [Security Documentation](docs/auth-security.md)                      |
| OpenAPI Specification         | [openapi.json](docs/api/openapi.json)                                |
| Public API Documentation      | [Apidog](https://yptb12daqs.apidog.io/)                              |
| Performance Report            | [Performance Results](docs/report/performance/performance-report.md) |

## Continuous Integration

GitHub Actions is used to:

- Install project dependencies.
- Build the application.
- Apply database migrations.
- Run automated unit, integration, and end-to-end tests.
- Export the OpenAPI specification.
- Build the Docker image.

[GitHub Actions](https://github.com/aseelqusy/qaryati-backend/actions)

## Security

The application implements JWT authentication, role-based access control, Argon2id password hashing, refresh token rotation, transactional audit logging, input validation, rate limiting, CORS, and Helmet protection.

Environment variables are used to manage sensitive configuration.

Development seed accounts must not be used in production.

Known security limitations and deployment recommendations are documented in the [Auth & Security Documentation](docs/auth-security.md).

## External Services

The project uses OpenStreetMap Nominatim for geocoding.

The integration uses a provider abstraction to isolate external API communication from application logic.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Academic Project

Developed as part of the Advanced Software Engineering course.

The project demonstrates modular architecture, relational database design, REST API development, external service integration, security, automated testing, performance optimization, and continuous integration.
