
# Qaryati — Auth & Security Module

## 1. Overview

The Auth & Security module provides authentication,
authorization, user management, audit logging, and
security controls for the Qaryati backend.

Technologies:
- NestJS and TypeScript
- PostgreSQL and TypeORM
- JWT authentication
- Argon2 password hashing
- Pino structured logging

## 2. Authentication

### POST /auth/login
Authenticates an active user using email and password.

Request:
{
  "email": "user@example.com",
  "password": "ExamplePassword123!"
}

Success: 200 OK

Response:
{
  "accessToken": "<access-token>",
  "refreshToken": "<refresh-token>"
}

Invalid credentials: 401 Unauthorized.

### POST /auth/refresh
Issues a new access token and rotates the refresh token.

Request:
{
  "refreshToken": "<refresh-token>"
}

Success: 200 OK.

An expired, revoked, or previously rotated refresh token
is rejected with 401 Unauthorized.

### POST /auth/logout
Revokes the supplied refresh token.

Request:
{
  "refreshToken": "<refresh-token>"
}

Success: 204 No Content.

## 3. Authorization

The system uses JWT authentication and role-based
access control (RBAC).

Supported roles:
- viewer
- editor
- verifier
- admin

User administration is restricted to the admin role.

Public self-registration is not provided.
Administrators create accounts through POST /users.

## 4. User Management

The following endpoints require an authenticated
admin account:

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | /users | Create a user |
| GET | /users | List users |
| GET | /users/:id | Get user by ID |
| PATCH | /users/:id | Update user details |
| PATCH | /users/:id/role | Update user role |
| PATCH | /users/:id/status | Activate or deactivate |
| DELETE | /users/:id | Soft-delete a user |

Passwords are hashed with Argon2 and password hashes
are excluded from API responses.

## 5. Refresh Token Security

Refresh tokens are stored as hashes rather than
plaintext values.

The refresh-token lifecycle supports:
- Token issuance during login
- Token rotation during refresh
- Revocation during logout
- Expiration checks
- Rejection of revoked or reused tokens
- Rejection when the related account is inactive

## 6. Audit Logging

Important user-management changes are recorded in
the audit_logs table.

Audit records include:
- user_id
- action
- entity
- entity_id
- before
- after
- request_id
- created_at

The audit implementation uses database transactions
to keep changes and audit records consistent.

Related ADR:
docs/adr/adr-005-audit-transaction.md

Related ERD:
docs/erd/security.md

## 7. Security and Observability

### Pino Logging
Structured JSON logs include a request correlation ID.

### Correlation ID
Requests use an x-request-id header.
The request ID is propagated to audit records.

### Rate Limiting
The application uses @nestjs/throttler.
The configured global limit is 100 requests per minute.
The login endpoint is limited to 5 attempts per minute.

### CORS
Allowed origins are configured explicitly.
Wildcard origins are not used.

### Helmet
Security-related HTTP response headers are enabled.

### Input Validation
NestJS ValidationPipe uses:
- whitelist: true
- forbidNonWhitelisted: true
- transform: true

## 8. Testing

The module has been tested using Jest, Supertest,
and a dedicated PostgreSQL test database.

Verified E2E and integration results:

| Test suite | Passed |
| --- | ---: |
| Auth & RBAC E2E | 6 |
| Users E2E | 21 |
| Refresh Token Integration | 3 |
| Auth Lifecycle E2E | 1 |
| Total | 31 |

Tests that write database records must use
qaryati_test_db, not the main qaryati_db database.

The module also passed TypeScript checking and
the NestJS build command.

## 9. Security Review

Dependency auditing identified known vulnerabilities,
including high-severity issues in some production
dependencies.

Dependency updates were deferred to avoid unreviewed
changes to packages shared by the team.

These vulnerabilities should be reviewed and addressed
before public deployment.

## 10. Project Documentation

API documentation: Qaryati API project in Apidog.

Architecture decision:
docs/adr/adr-005-audit-transaction.md

Security ERD:
docs/erd/security.md

Note: The API paths above represent the controller routes.
The project-wide /api/v1 versioning requirement must be
verified during final integration.
