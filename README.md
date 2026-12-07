# Qaryati Backend

Qaryati is a Palestinian Villages Knowledge Platform that provides information about Palestinian villages.

This project was developed as part of the Advanced Software Engineering course.

## Features

- Village information, search, and nearby villages.
- Population records and data sources.
- History and cultural heritage.
- Economic activities and public facilities.
- Geocoding using OpenStreetMap Nominatim.
- Authentication and role-based access control.
- Data verification and audit logging.
- Redis caching and health checks.

## Technologies

| Technology             | Purpose                         |
| ---------------------- | ------------------------------- |
| NestJS                 | Backend framework               |
| TypeScript             | Programming language            |
| PostgreSQL and PostGIS | Database and geographic queries |
| TypeORM                | Database access and migrations  |
| Redis                  | Caching                         |
| Docker                 | Running application services    |
| Swagger / OpenAPI      | API documentation               |
| Jest and Supertest     | Automated testing               |
| Grafana k6             | Performance testing             |
| GitHub Actions         | Continuous integration          |

## Architecture

The project follows a modular monolith architecture. Each module is responsible for a specific part of the system.

Controllers handle HTTP requests, services contain application logic, and repositories handle database access.

## Project Structure

- `src/modules/` - Application modules.
- `src/database/` - Database configuration, migrations, and seeds.
- `docs/` - Project documentation.
- `test/` - Automated and performance tests.
- `scripts/` - Utility scripts.

## Getting Started

### Requirements

- Git
- Node.js and npm
- Docker and Docker Compose

### 1. Clone the repository

```bash
git clone https://github.com/aseelqusy/qaryati-backend.git
cd qaryati-backend
```

### 2. Configure the environment

Copy `.env.example` to `.env`.

Set `DB_PASSWORD` and a strong random `JWT_SECRET`.

Do not commit the `.env` file.

### 3. Start the application

```bash
docker compose up -d --build
```

Database migrations are applied automatically on startup.

### 4. Seed village data

```bash
docker compose run --rm seed
```

### 5. Check the services

```bash
docker compose ps
```

## Local API Access

| Resource  | URL                                |
| --------- | ---------------------------------- |
| Base API  | http://localhost:3000/api/v1       |
| Swagger   | http://localhost:3000/api/docs     |
| Liveness  | http://localhost:3000/health/live  |
| Readiness | http://localhost:3000/health/ready |

## Testing

```bash
npm ci
npm test
npm run test:e2e
npm run test:cov
```

Database and Redis services must be available for tests that require them.

Performance test scripts are available in [test/k6](test/k6/).

## Documentation

- [Module Reports](docs/report/README.md)
- [Architecture Decision Records](docs/adr/)
- [Database ERDs](docs/erd/)
- [OpenAPI Specification](docs/api/openapi.json)
- [Performance Report](docs/report/performance/performance-report.md)

## Continuous Integration

GitHub Actions is used to build the project, run migrations and automated tests, export the OpenAPI specification, and build the Docker image.

[GitHub Actions](https://github.com/aseelqusy/qaryati-backend/actions)

## External Services

The project uses OpenStreetMap Nominatim for geocoding.

Map data © OpenStreetMap contributors.
