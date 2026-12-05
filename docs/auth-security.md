
# Qaryati — Auth & Security Module

- Owner: Member 1
- Branch: `feat/auth-security`
- Target: `dev`

## 1. Overview

The Auth & Security module provides:

- Authentication and authorization.
- User management.
- JWT access tokens.
- Refresh token rotation and revocation.
- Role-based access control (RBAC).
- Transactional audit logging.
- Password policy and Argon2id hashing.
- Structured logging and correlation IDs.
- Rate limiting, CORS and Helmet protection.

### Technologies

- NestJS and TypeScript.
- PostgreSQL and TypeORM.
- Passport JWT.
- Argon2id.
- Pino.
- NestJS Throttler.
- Jest, Supertest and k6.
- Swagger and Apidog.

## 2. Environment Configuration

Configure the required database connection settings and JWT secret in the local `.env` file.

Additional CORS configuration:

```env
CORS_ORIGINS=http://localhost:3001,http://localhost:5173
```

These origins are examples for local development.

Production origins must be configured according to the deployed frontend.

Never commit `.env`, plaintext passwords, JWT secrets or authentication tokens to Git.

## 3. Authentication

### POST /api/v1/auth/login

Authenticates an active user using email and password.

Request:

```json
{
  "email": "admin@example.com",
  "password": "<your-password>"
}
```

Success: HTTP 200 OK.

Response:

```json
{
  "accessToken": "<access-token>",
  "refreshToken": "<refresh-token>"
}
```

Possible errors:

- 400 Bad Request: invalid request data.
- 401 Unauthorized: invalid credentials or inactive account.
- 429 Too Many Requests: login rate limit exceeded.

Access tokens expire after 15 minutes.

### POST /api/v1/auth/refresh

Issues a new access token and rotates the refresh token.

Request:

```json
{
  "refreshToken": "<refresh-token>"
}
```

Success: HTTP 200 OK.

Response:

```json
{
  "accessToken": "<new-access-token>",
  "refreshToken": "<new-refresh-token>"
}
```

Refresh tokens expire after 7 days from issuance or rotation.

Expired, revoked or previously consumed refresh tokens are rejected with HTTP 401.

Refresh tokens are stored as hashes in the database.

### POST /api/v1/auth/logout

Revokes the supplied refresh token.

Request:

```json
{
  "refreshToken": "<refresh-token>"
}
```

Success: HTTP 204 No Content.

Logout revokes the refresh token. An already-issued access token may remain valid until its expiration, subject to account status and authorization checks.

## 4. Authorization

The system uses JWT authentication and role-based access control.

Supported roles:

| Role | Description |
| --- | --- |
| viewer | Read access to permitted resources |
| editor | Editing access to permitted resources |
| verifier | Verification and authorized audit access |
| admin | Administrative access and user management |

Permissions are enforced according to each endpoint's role requirements.

Protected requests must include:

```http
Authorization: Bearer <access-token>
```

The JWT strategy retrieves the current user and role from the database.

Missing or inactive users are rejected.

- HTTP 401: authentication required or invalid.
- HTTP 403: insufficient permissions.

Public self-registration is not provided.

## 5. User Management

All user-management endpoints require the admin role.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/v1/users` | Create a user |
| GET | `/api/v1/users` | List users |
| GET | `/api/v1/users/:id` | Retrieve a user |
| PATCH | `/api/v1/users/:id` | Update email |
| PATCH | `/api/v1/users/:id/role` | Update role |
| PATCH | `/api/v1/users/:id/status` | Activate or deactivate |
| DELETE | `/api/v1/users/:id` | Soft-delete a user |

### Create User

Request:

```json
{
  "email": "editor@example.com",
  "password": "ExamplePassword123!",
  "role": "editor"
}
```

Success: HTTP 201 Created.

Duplicate email addresses return HTTP 409 Conflict.

### Password Policy

The user creation password policy requires:

- Minimum length: 8 characters.
- Maximum length: 128 characters.
- Passwords must not match the local common-password blocklist.

Common-password comparison is case-insensitive and ignores surrounding whitespace.

Invalid passwords return HTTP 400 Bad Request.

Password validation is performed before hashing and persistence.

Passwords are hashed using Argon2id.

Plaintext passwords and password hashes are excluded from API responses and user-management audit records.

### Update Role

```http
PATCH /api/v1/users/:id/role
```

Request:

```json
{
  "role": "verifier"
}
```

### Update Account Status

```http
PATCH /api/v1/users/:id/status
```

Request:

```json
{
  "isActive": false
}
```

Inactive accounts cannot authenticate or access JWT-protected endpoints.

## 6. Audit Logging

User-management changes are recorded in the `audit_logs` table.

Supported audit actions include:

- CREATE_USER
- UPDATE_EMAIL
- UPDATE_ROLE
- UPDATE_STATUS
- SOFT_DELETE

Audit records contain:

- User ID.
- Action.
- Entity.
- Entity ID.
- Before and after values.
- Request ID.
- Creation timestamp.

Database mutations and their corresponding audit records are executed within the same transaction.

### GET /api/v1/audit-logs

Retrieves recent audit records.

Allowed roles:

- admin
- verifier

A valid access token is required.

Related decision:

[ADR 5 — Audit Within Database Transaction](adr/adr-005-audit-transaction.md)

Related data model:

[Security ERD](erd/security.md)

## 7. Security & Observability

### Structured Logging

Pino provides structured JSON logging, including HTTP status codes and response duration.

Sensitive data redaction is configured for:

- Authorization headers.
- Cookies.
- Password fields.
- Refresh token fields.
- Set-Cookie response headers.

Additional manual logs must also avoid sensitive information.

### Correlation ID

Each request receives a valid UUID-based correlation ID.

The request ID is returned through the `x-request-id` response header and propagated to transactional audit records.

### Rate Limiting

| Scope | Limit |
| --- | --- |
| Global | 100 requests per minute |
| Login | 5 requests per minute |

Exceeding the configured limit returns HTTP 429 Too Many Requests.

The login limit was verified through a local test: five invalid attempts returned HTTP 401, and the sixth returned HTTP 429.

### CORS

Allowed origins are configured through `CORS_ORIGINS`.

Wildcard origins are not used.

Local preflight testing confirmed the expected CORS behavior for both allowed and untrusted origins.

### Helmet

Helmet enables security-related HTTP response headers.

### Input Validation

The application uses NestJS ValidationPipe with:

- `whitelist: true`
- `forbidNonWhitelisted: true`
- `transform: true`

## 8. Development Seeds

### User Seed

Script:

`src/database/seeds/users.seed.ts`

PowerShell:

```powershell
$secure = Read-Host "Enter seed password" -AsSecureString
$env:SEED_USER_PASSWORD = [System.Net.NetworkCredential]::new("", $secure).Password

npm.cmd run seed:users

Remove-Item Env:SEED_USER_PASSWORD
Remove-Variable secure
```

The seed creates four development accounts:

| Email | Role |
| --- | --- |
| admin@example.com | admin |
| editor@example.com | editor |
| verifier@example.com | verifier |
| viewer@example.com | viewer |

The supplied seed password must contain between 12 and 128 characters.

Existing accounts are skipped and their passwords are not overwritten.

Development seed accounts must not be used in production.

### Bulk User Generator

Script:

`src/database/seeds/users-bulk.seed.ts`

PowerShell:

```powershell
$env:DB_NAME="qaryati_test_db"
$env:SEED_USER_COUNT="100"

$secure = Read-Host "Enter seed password" -AsSecureString
$env:SEED_USER_PASSWORD = [System.Net.NetworkCredential]::new("", $secure).Password

npm.cmd run seed:users:bulk

Remove-Item Env:SEED_USER_PASSWORD
Remove-Item Env:SEED_USER_COUNT
Remove-Item Env:DB_NAME
Remove-Variable secure
```

The generator supports configurable user counts and distributes accounts across the four supported roles.

Bulk generation is restricted to the dedicated test database.

## 9. Running & Testing

### Build

```powershell
npm.cmd run build
```

### Start Development Server

```powershell
npm.cmd run start:dev
```

Default local API address:

`http://localhost:3000`

### Password Policy Unit Tests

```powershell
npm.cmd test -- --runInBand password-policy.spec.ts
```

### Project Unit and Integration Tests

```powershell
$env:DB_NAME="qaryati_test_db"

npm.cmd test -- --runInBand

Remove-Item Env:DB_NAME
```

### E2E Tests

```powershell
$env:DB_NAME="qaryati_test_db"

npm.cmd run test:e2e -- --runInBand

Remove-Item Env:DB_NAME
```

Database-writing tests must use `qaryati_test_db` rather than the main application database.

### k6 Authentication Smoke Test

Start the local application before running the smoke test.

Provide the current password of the development admin and viewer accounts through the environment.

```powershell
$secure = Read-Host "Enter test account password" -AsSecureString
$env:SEED_USER_PASSWORD = [System.Net.NetworkCredential]::new("", $secure).Password

k6 run test/k6/auth-smoke.js

Remove-Item Env:SEED_USER_PASSWORD
Remove-Variable secure
```

The script verifies:

- Admin and viewer authentication.
- Rejection of invalid credentials.
- User-management authorization.
- Audit access.
- Refresh token rotation.
- Logout and refresh token revocation.

The smoke test is not a load or stress benchmark.

Detailed test and benchmark results are maintained in the [Security Report](report/security.md).

## 10. API Documentation

Swagger UI:

`http://localhost:3000/api/docs`

OpenAPI export:

```powershell
npm.cmd run openapi:export
```

OpenAPI specification:

[openapi.json](api/openapi.json)

Shared Apidog project:

[Qaryati API](https://app.apidog.com/project/1423043)

The Authentication, Users and Audit endpoints are documented in Swagger and Apidog.

## 11. Dependency Security & Known Limitations

Dependency auditing:

```powershell
npm.cmd audit --omit=dev
npm.cmd audit
```

Known dependency vulnerabilities remain unresolved.

Automatic dependency updates were deferred pending coordinated team review and regression testing.

The application should not be considered production-ready until the reported vulnerabilities have been addressed.

Authentication, Users and Audit routes currently retain their original unversioned paths for compatibility with integrated tests and existing clients.

Standardization under `/api/v1` is deferred to a coordinated team update.

Additional production-hardening recommendations are documented in the Security Report.

## 12. Related Documentation

- [Final Security Module Report](report/security.md)
- [Project Report Index](report/README.md)
- [Security ERD](erd/security.md)
- [ADR 5 — Transactional Audit Logging](adr/adr-005-audit-transaction.md)
- [OpenAPI Specification](api/openapi.json)

## Rate Limiting and Performance Testing

- Default rate limit: 100 requests per minute.
- Login rate limit: 5 requests per minute.
- K6_TEST_MODE is disabled by default.
- Enabling K6_TEST_MODE in development or test environments raises the default rate limit to 25,000 requests per minute.
- Production always retains the default limit of 100 requests per minute, regardless of K6_TEST_MODE.
- Login retains its limit of 5 requests per minute even when performance testing mode is enabled.

### Verification Results — December 5, 2026

| Test | Result |
|---|---|
| Rate Limiting Unit Tests | 8/8 passed |
| Login Rate Limit E2E | 1/1 passed |
| k6 Auth Smoke Checks | 18/18 passed |
| HTTP Requests | 11 |
| Failed Requests | 0% |
| Average Response Time | 27.77 ms |
| p95 Response Time | 97.69 ms |

The smoke test used one virtual user and one iteration. These results verify functional correctness and basic response times, not maximum system capacity.


## Unified Error Format (RFC 9457)

All application modules use a centralized exception filter
to return consistent HTTP error responses.

Content-Type: `application/problem+json`

### Example Error Response

```json
{
  "type": "about:blank",
  "title": "Unauthorized",
  "status": 401,
  "detail": "Invalid credentials",
  "instance": "/api/v1/auth/login",
  "requestId": "550e8400-e29b-41d4-a716-446655440000"
}
```

### Error Handling Rules

- Existing HTTP status codes are preserved.
- Validation errors are returned in an optional `errors` array.
- Internal server errors return a generic message.
- Stack traces and sensitive database details are not exposed
  in internal server error responses.
- Query parameters are excluded from the instance field.
- Request IDs support log correlation when available.
- Swagger and OpenAPI use a shared ProblemDetailsDto schema
  for documented HTTP error responses.

### Verification Results

| Test | Result |
|---|---|
| Problem Details Unit Tests | 10/10 passed |
| Problem Details E2E Tests | 5/5 passed |
| Existing Project E2E Tests | 53/53 passed |
| Build | Passed |
| OpenAPI Export | Passed |
| OpenAPI Schema Verification | Passed |

Reference: https://www.rfc-editor.org/rfc/rfc9457.html


## Secrets and Configuration Security

### Security Measures

- Database credentials are loaded from environment variables.
- Hardcoded database passwords have been removed.
- Docker Compose requires DB_PASSWORD and JWT_SECRET.
- JWT_SECRET must contain at least 32 bytes.
- Centralized environment validation runs during application startup.
- Invalid or missing required configuration prevents startup.
- Application and database ports are validated.
- NODE_ENV and K6_TEST_MODE values are validated.
- Configuration errors do not expose secret values.
- Environment files are excluded from Git tracking.
- The .env.example template contains no actual secrets.

### Verification Results

| Check | Result |
|---|---|
| Environment Validation Unit Tests | 26/26 passed |
| Application Build | Passed |
| OpenAPI Export | Passed |
| Database Migrations | 18/18 applied |
| Docker Compose Configuration | Passed |
| Git Ignore Verification | Passed |
| Environment File Tracking | Passed |

### Deployment Requirements

- Generate a strong random JWT secret.
- Configure database credentials through environment variables.
- Never commit actual environment files.
- Rotate any previously exposed credentials.
- Review Git history for previously committed secrets.
- Disable K6_TEST_MODE in production.

## Final Regression Testing

| Test Category | Passed | Failed | Total |
|---|---:|---:|---:|
| Unit & Integration | 427 | 4 | 431 |
| End-to-End | 58 | 0 | 58 |
| Total | 485 | 4 | 489 |

Overall success rate: 99.18%

All Auth and Security tests passed.

Known outstanding issue:
Four existing VillagesService unit tests fail because
villageMapper is undefined in the test execution.

Affected tests:
- findAll
- findById
- create
- update

All seven E2E test suites passed.
Application build completed successfully.

## Docker and CI Verification

- Docker image built successfully using Node.js 24.
- Production dependencies installed successfully.
- Environment files excluded from Docker build context.
- Application started successfully in production mode.
- Health endpoints returned successful responses.
- Database connectivity verified.
- GitHub Actions CI workflow added.

| Verification | Result |
|---|---|
| Docker Build | Passed |
| Container Startup | Passed |
| Health Live | Passed |
| Health Ready | Passed |
| Docker Compose Configuration | Passed |
| GitHub Actions Execution | Pending push |
| Full PostgreSQL 16 Compose Deployment | Pending |

Known CI blocker:
Four existing VillagesService unit tests require correction.