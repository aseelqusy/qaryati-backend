
# Authentication, Users & Audit Module Report

Owner: Member 1 · Branch: `feat/auth-security` · Target: `dev`

## 1. Scope

| Component | Responsibility |
| --- | --- |
| `AuthModule` | User authentication, JWT issuance, refresh token rotation and logout |
| `UsersModule` | Admin-only user creation, management, role assignment, activation and soft deletion |
| `AuditModule` | Transactional audit logging and authorized audit log retrieval |
| `LoggingModule` | Pino structured logging, sensitive data redaction and request correlation |
| `RateLimitingModule` | Global and authentication-specific request throttling |
| Security Configuration | Helmet, explicit CORS, DTO validation and password policy |

The module follows a modular monolith architecture and uses dependency injection, repository ports and infrastructure adapters to separate business logic from persistence and security implementations.

Related architecture: [ADR 2](../adr/adr-002-modular-monolith.md).

## 2. Endpoints

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/login` | Public | Authenticates active users and returns access and refresh tokens |
| POST | `/api/v1/auth/refresh` | Valid refresh token | Issues a new access token and rotates the refresh token |
| POST | `/api/v1/auth/logout` | Valid refresh token | Revokes the supplied refresh token |
| POST | `/api/v1/users` | admin | Creates a user and records an audit entry |
| GET | `/api/v1/users` | admin | Lists users without exposing password hashes |
| GET | `/api/v1/users/{id}` | admin | Retrieves a user by UUID |
| PATCH | `/api/v1/users/{id}` | admin | Updates the user's email |
| PATCH | `/api/v1/users/{id}/role` | admin | Changes the user's role |
| PATCH | `/api/v1/users/{id}/status` | admin | Activates or deactivates a user |
| DELETE | `/api/v1/users/{id}` | admin | Soft deletes a user |
| GET | `/api/v1/audit-logs` | admin, verifier | Retrieves recent audit records |

Public self-registration is not provided. User accounts are created by authorized administrators.

Supported roles:

- viewer
- editor
- verifier
- admin

## 3. Data Model

The security module uses three main PostgreSQL tables:

| Table | Responsibility |
| --- | --- |
| `users` | User identity, password hash, role, activation status and timestamps |
| `refresh_tokens` | Hashed refresh tokens, expiration and revocation information |
| `audit_logs` | Actor, action, entity, before/after values and request correlation |

Data model: see [Security ERD](../erd/security.md).

Database schema changes are managed using TypeORM migrations.

## 4. Architecture & Security Decisions

### 4.1 Password Security

Passwords are hashed using Argon2id before being stored in PostgreSQL.

The user creation password policy enforces:

- Minimum length: 8 characters.
- Maximum length: 128 characters.
- Rejection of passwords in a local common-password blocklist.
- Case-insensitive common-password comparison.
- Rejection of blocklisted passwords surrounded by whitespace.

Password validation is performed before hashing and database persistence.

Plaintext passwords and password hashes are excluded from user API responses and user-management audit records.

### 4.2 JWT Authentication

Access tokens use:

- HS256 signing algorithm.
- JWT secret supplied through environment configuration.
- Access token lifetime of 15 minutes.
- Bearer token authentication.
- Signature and expiration validation.

The JWT strategy retrieves the current user from the database and rejects missing or inactive accounts.

Authorization uses the current database role rather than relying exclusively on the role stored in the token.

### 4.3 Refresh Token Lifecycle

Refresh tokens have a lifetime of 7 days from issuance or rotation.

Security controls include:

- Hashed refresh token storage.
- Expiration validation.
- Atomic token rotation.
- Token revocation during logout.
- Rejection of revoked, expired or previously rotated tokens.
- Rejection of refresh requests for inactive accounts.

Atomic rotation prevents concurrent requests from successfully consuming the same refresh token more than once.

Logout revokes the refresh token. Previously issued access tokens may remain valid until expiration, subject to account status and authorization checks.

### 4.4 Role-Based Access Control

Authentication and authorization are implemented using:

- `JwtAuthGuard`.
- `RolesGuard`.
- `@Roles()` decorator.

Unauthenticated requests are rejected with HTTP 401.

Authenticated users without the required role receive HTTP 403.

### 4.5 Transactional Audit Logging

User-management mutations and their corresponding audit records are executed within the same database transaction.

Recorded actions include:

- CREATE_USER
- UPDATE_EMAIL
- UPDATE_ROLE
- UPDATE_STATUS
- SOFT_DELETE

Audit records include the acting user, affected entity, before/after values and correlation ID.

This approach ensures that successful user-management changes and their audit records remain consistent.

Related decision: [ADR 5](../adr/adr-005-audit-transaction.md).

### 4.6 Logging & Correlation ID

Pino provides structured JSON logging.

The configured logging controls include:

- Request and response metadata.
- HTTP status codes.
- Response duration.
- UUID-based request correlation IDs.
- Validation of incoming request IDs.
- Propagation of request IDs to audit records.
- Redaction of authorization headers, cookies, password fields and refresh token fields.

The `x-request-id` header allows HTTP requests and audit records to be correlated.

Redaction is configured for the specified log paths; additional manual logging must also avoid sensitive information.

### 4.7 Rate Limiting

Request throttling is implemented using `@nestjs/throttler`.

| Scope | Limit |
| --- | --- |
| Global | 100 requests per minute |
| Login | 5 requests per minute |

A manual verification confirmed that five invalid login attempts returned HTTP 401 and the sixth attempt returned HTTP 429.

| Request | HTTP Status |
| --- | --- |
| 1 | 401 Unauthorized |
| 2 | 401 Unauthorized |
| 3 | 401 Unauthorized |
| 4 | 401 Unauthorized |
| 5 | 401 Unauthorized |
| 6 | 429 Too Many Requests |

The configured login rate limit was successfully verified in the local development environment.

### 4.8 CORS, Helmet & Input Validation

Allowed frontend origins are configured explicitly through `CORS_ORIGINS`.

Local development example:

    CORS_ORIGINS=http://localhost:3001,http://localhost:5173

Wildcard origins are not used.

CORS verification confirmed that:

- `http://localhost:5173` receives the expected Access-Control-Allow-Origin header.
- An untrusted origin does not receive this header.

Helmet provides security-related HTTP response headers.

Global DTO validation uses:

- `whitelist: true`
- `forbidNonWhitelisted: true`
- `transform: true`

## 5. Automated Testing

The module uses Jest, Supertest and a dedicated PostgreSQL test database.

### 5.1 Verified Security Module Test Results

| Test suite | Passed |
| --- | ---: |
| Auth & RBAC E2E | 6 |
| Users E2E | 26 |
| Refresh Token Integration | 3 |
| Auth Lifecycle E2E | 1 |
| Password Policy Unit Tests | 9 |
| Total selected tests | 45 |

These results represent successful runs of the listed security-related suites at different development stages.

### 5.2 Final Project-Wide Regression Results

Final integrated regression testing was completed successfully on December 2, 2026.

| Test Category | Suites Passed | Tests Passed | Execution Time |
| --- | ---: | ---: | ---: |
| Unit & Integration | 36/36 | 355/355 | 33.843 s |
| E2E | 5/5 | 52/52 | 18.192 s |
| Total | 41/41 | 407/407 | 52.035 s |

Final results:

- Total automated tests: 407.
- Passed tests: 407.
- Failed tests: 0.
- Passed test suites: 41.
- Test success rate: 100%.
- Combined test execution time: 52.035 seconds.
- Final NestJS build: successful.

### 5.3 Regression Testing Before and After Security Improvements

| Test Category | Before | After | Additional Tests |
| --- | ---: | ---: | ---: |
| Unit & Integration | 346 | 355 | 9 |
| E2E | 47 | 52 | 5 |
| Total | 393 | 407 | 14 |

Fourteen additional automated tests were introduced for the password policy.

All existing and newly added automated tests passed after the final security improvements.

The 407 tests represent the complete integrated Qaryati backend, including modules implemented by other team members. They are not exclusively Auth & Security tests.

The selected security-module test results are included within the relevant project-wide test suites and must not be added to the overall total.

### 5.4 Password Policy Verification

Password policy testing covers:

- Acceptance of valid passwords.
- Minimum and maximum length boundaries.
- Rejection of common passwords.
- Case-insensitive blocklist checking.
- Whitespace normalization during blocklist comparison.
- HTTP 400 responses for invalid passwords.
- Prevention of user persistence after rejected requests.
- Prevention of successful CREATE_USER audit entries for rejected passwords.

| Test Category | Result |
| --- | --- |
| Password Policy Unit Tests | 9/9 passed |
| New Password Policy E2E Tests | 5/5 passed |
| Complete Users E2E Suite | 26/26 passed |
| Password Policy Unit Test Execution Time | 0.922 s |
| Complete Users E2E Execution Time | 5.003 s |

### 5.5 Build Verification

The final NestJS build completed successfully without compilation errors.

Command:

    npm run build

Result:

    Successful — no compilation errors.

### 5.6 Test Database Isolation

Database-writing E2E tests must use `qaryati_test_db`, not the main application database.

The dedicated test database prevents automated test operations from modifying regular application data.

Final test commands:

    npm test -- --runInBand

    npm run test:e2e -- --runInBand

The final regression tests were executed with `DB_NAME` configured as `qaryati_test_db`.

## 6. Seeds, Benchmarks & API Documentation

### 6.1 User Seed

Script: `src/database/seeds/users.seed.ts`

Command:

    npm run seed:users

The seed creates development accounts for all four supported roles.

| Email | Role |
| --- | --- |
| admin@example.com | admin |
| editor@example.com | editor |
| verifier@example.com | verifier |
| viewer@example.com | viewer |

The seed password is supplied through `SEED_USER_PASSWORD` and is hashed before persistence.

Existing accounts are skipped rather than overwritten.

Verification:

- Initial execution: 4 accounts created.
- Repeated execution: 4 existing accounts skipped.

Development seed accounts must not be used in production environments.

### 6.2 Bulk User Generator

Script: `src/database/seeds/users-bulk.seed.ts`

Command:

    npm run seed:users:bulk

The generator supports configurable test-user counts and distributes roles in round-robin order.

Verification against the dedicated test database:

| Role | Generated accounts |
| --- | ---: |
| viewer | 25 |
| editor | 25 |
| verifier | 25 |
| admin | 25 |
| Total | 100 |

Repeated execution skipped the existing 100 generated accounts.

Bulk user generation is restricted to the dedicated test database.

### 6.3 k6 Authentication Smoke Test

Script: `test/k6/auth-smoke.js`

Command:

    k6 run test/k6/auth-smoke.js

The test covers authentication, authorization, user access, audit access, refresh token rotation and logout.

| Metric | Measured result |
| --- | ---: |
| Virtual users | 1 |
| Iterations | 1 |
| HTTP requests | 11 |
| Successful checks | 18/18 |
| Check success rate | 100% |
| Unexpected HTTP failures | 0% |
| Average HTTP duration | 25.09 ms |
| HTTP duration p95 | 81.45 ms |
| Configured p95 threshold | 1000 ms |

All configured thresholds passed.

| Threshold | Expected | Actual | Result |
| --- | --- | --- | --- |
| Checks | 100% | 100% | Passed |
| HTTP request failure rate | 0% | 0% | Passed |
| HTTP duration p95 | < 1000 ms | 81.45 ms | Passed |

Operation-level measurements:

| Operation | Average duration |
| --- | ---: |
| Login | 81.45 ms |
| Refresh | 17.80 ms |
| Audit retrieval | 8.51 ms |
| Users retrieval | 7.88 ms |

Verified smoke test scenarios:

- Successful admin login.
- Successful viewer login.
- Access and refresh token issuance.
- Rejection of invalid credentials.
- Authorized admin access to users.
- Prevention of password hash exposure.
- Rejection of unauthorized viewer access.
- Rejection of requests without authentication.
- Authorized access to audit logs.
- Refresh token issuance and rotation.
- Successful logout.
- Rejection of revoked refresh tokens.

These measurements represent a local single-user smoke test, not a load, stress or scalability benchmark.

The k6 checks are separate from the Jest and Supertest automated test totals.

### 6.4 API Documentation

Authentication, Users and Audit endpoints are documented using Swagger decorators.

OpenAPI specification: [openapi.json](../api/openapi.json).

Export command:

    npm run openapi:export

Swagger UI:

    http://localhost:3000/api/docs

Apidog project:

[Qaryati API](https://app.apidog.com/project/1423043)

The module documents 11 API endpoints covering authentication, user administration and audit retrieval.

The `CreateUserDto` schema was updated in Apidog to reflect the final password policy without overwriting other team modules.

The documented password constraints include:

- Minimum length: 8.
- Maximum length: 128.
- Password format.
- Write-only password property.
- Description of common-password restrictions.

The final schema import updated one schema without updating other endpoints or components.

## 7. Dependency Security Review

A dependency security audit was performed using:

    npm audit --omit=dev

The complete dependency audit and proposed remediation were also reviewed using:

    npm audit fix --dry-run

### 7.1 Production Dependencies

| Severity | Findings |
| --- | ---: |
| Critical | 1 |
| High | 3 |
| Moderate | 1 |
| Total | 5 |

Affected production dependencies reported by npm:

| Package | Severity | Reported Risk |
| --- | --- | --- |
| cross-spawn | Critical | Command injection on Windows |
| body-parser | High | Denial of service |
| multer | High | Denial of service |
| @nestjs/platform-express | High | Dependency on a vulnerable version of multer |
| qs | Moderate | Denial of service |

These findings concern project dependencies. Their exploitability within the application's specific usage has not been independently established.

### 7.2 Full Dependency Audit

| Severity | Findings |
| --- | ---: |
| Critical | 2 |
| High | 5 |
| Moderate | 23 |
| Low | 2 |
| Total | 32 |

Remediation options were evaluated using:

    npm audit fix --omit=dev --dry-run

    npm audit fix --dry-run

The proposed updates included changes to shared NestJS, Express and Jest dependencies.

The complete remediation preview proposed:

- 206 package additions.
- 14 package removals.
- 85 package changes.

Forced remediation also indicated a potentially breaking change to a NestJS tooling dependency.

No automatic dependency fixes were applied.

Dependency remediation is deferred to a dedicated team-reviewed update to avoid introducing untested changes into the integrated project.

The reported vulnerabilities remain unresolved and must be addressed before public production deployment.

Successful functional testing does not establish that dependency vulnerabilities have been resolved.

## 8. Known Gaps & Future Improvements

- Standardize Authentication, Users and Audit routes under `/api/v1` in coordination with the team.
- Resolve reported dependency vulnerabilities and repeat regression testing.
- Extend the local common-password blocklist to a comprehensive compromised-password checking mechanism.
- Review password length requirements before production deployment.
- Perform authentication load and stress testing with realistic concurrent traffic.
- Configure production-specific CORS origins and secrets.
- Evaluate shared rate-limit storage for multi-instance deployment.

The existing authentication routes are retained to preserve compatibility with integrated module tests and current API documentation.

Dependency updates and API versioning changes require coordination with the team because they affect shared project components and existing integrations.

## 9. Final Deliverables

| Deliverable | Status |
| --- | --- |
| Authentication Module | Implemented |
| User Management Module | Implemented |
| JWT Access Tokens | Implemented |
| Refresh Token Rotation & Revocation | Implemented |
| Role-Based Access Control | Implemented |
| Transactional Audit Logging | Implemented |
| Argon2id Password Hashing | Implemented |
| Password Policy | Implemented and tested |
| Structured Logging | Implemented |
| Correlation ID | Implemented and tested |
| Rate Limiting | Implemented and verified |
| CORS | Configured and verified locally |
| Helmet | Configured |
| DTO Validation | Implemented |
| User Seed | Implemented and verified |
| Bulk User Generator | Implemented and verified |
| Security ERD | Documented |
| Architecture Decision Record | Documented |
| Swagger Documentation | Updated |
| Apidog Documentation | Updated |
| k6 Smoke Test | 18/18 checks passed |
| Final Build | Passed |
| Unit & Integration Tests | 355/355 passed |
| E2E Tests | 52/52 passed |
| Project-Wide Regression Tests | 407/407 passed |
| Dependency Security Review | Completed |
| Dependency Vulnerability Remediation | Deferred |
| API Versioning Standardization | Deferred |

## 10. Related Documentation

- [Auth & Security Documentation](../auth-security.md)
- [Security ERD](../erd/security.md)
- [ADR 2 — Modular Monolith](../adr/adr-002-modular-monolith.md)
- [ADR 5 — Transactional Audit Logging](../adr/adr-005-audit-transaction.md)
- [OpenAPI Specification](../api/openapi.json)
- [Combined Project Report](README.md)
- [Qaryati API — Apidog](https://app.apidog.com/project/1423043)

## 11. Conclusion

The Authentication, Users and Audit module implements the core authentication, authorization, user administration, transactional audit logging and security controls for the Qaryati backend.

Functional verification includes:

- Successful final NestJS build.
- 355 passing unit and integration tests.
- 52 passing E2E tests.
- 407 passing automated tests across 41 test suites in the integrated backend.
- 100% automated test success rate.
- 18 passing k6 authentication smoke checks.
- Successful password policy verification.
- Successful login rate-limit verification.
- Successful local CORS verification.
- Updated Swagger and Apidog documentation.

The final regression results confirm that the implemented security improvements did not introduce failures into the existing automated test suites.

The module is functionally verified for the current academic project delivery.

Remaining integration and production-hardening items are documented explicitly and require coordinated team review before public deployment.
