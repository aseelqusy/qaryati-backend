# Performance Report: Read and Write Scenarios

## 1. Test Environment

- Tool: Grafana k6 (Docker image `grafana/k6`)
- Target: application running in Docker Compose (PostgreSQL/PostGIS 16, Redis)
- Villages dataset: 5,035 villages (35 real + 5,000 generated for load testing)
- Population dataset: 10,000 initial synthetic population records and 100 initial sources.
- Rate limiting: The reported Villages and Economy read-heavy runs used a raised limit of
  25,000 requests/min. The default limit is 100 requests/min.
- After security hardening, `K6_TEST_MODE` is disabled by default
  and is effective only in development or test environments.
- Production retains the default limit of 100 requests/min,
  regardless of the `K6_TEST_MODE` value.
- The login endpoint remains limited to 5 requests/min.
- Scripts:
  - `test/k6/villages-load.js`
  - `test/k6/villages-stress.js`
  - `test/k6/economy-load.js`
  - `test/k6/auth-write.js`
  - `test/k6/population-write.js`

| Module   | Max VUs | Duration | Endpoints                       |
| -------- | ------: | -------: | ------------------------------- |
| Villages |      30 |     45 s | List, Details, Nearby, Search   |
| Economy  |      10 |     30 s | Economic Activities, Facilities |
| Villages Stress | 200 | Stress scenario | Village reads |
| Auth & Security | 5 | 20 iterations | User management |
| Population | 5 | 20 iterations | Create population record |

The Auth and Security write-oriented benchmark uses a separate
local test environment, described in Section 7.

The Population write benchmark was executed after security hardening using PostgreSQL 16 and Redis, as described in Section 8.

### Reproducing Performance Tests

Enable performance testing explicitly in an isolated
development environment.

```powershell
$env:NODE_ENV="development"
$env:K6_TEST_MODE="true"
docker compose up -d --build
```

With these settings, the default rate limit is increased
to 25,000 requests per minute for performance testing.

The login endpoint retains its limit of 5 requests per minute.

After performance testing, restore the secure defaults:

```powershell
$env:NODE_ENV="production"
$env:K6_TEST_MODE="false"
docker compose up -d
```

Remove the temporary environment variables from the current
PowerShell session:

```powershell
Remove-Item Env:K6_TEST_MODE -ErrorAction SilentlyContinue
Remove-Item Env:NODE_ENV -ErrorAction SilentlyContinue
```

Performance testing mode must not be enabled in production.

The read-heavy baseline results in Sections 2 and 3 were collected
before the security hardening changes. The load tests should be
repeated on the final merged code to verify performance under
the updated configuration.

## 2. Villages: Before / After Caching

The only difference between the two runs is Redis: stopped
(Before) vs. running with a warm cache (After).

| Metric                | Before (no cache) | After (cache) | Change |
| --------------------- | ----------------: | ------------: | ------ |
| Average response time |          98.93 ms |      48.50 ms | -51%   |
| P95 latency           |         254.79 ms |     105.82 ms | -58%   |
| Throughput            |      145.53 req/s |  237.21 req/s | +63%   |
| HTTP error rate       |             0.00% |         0.00% | -      |

| Endpoint P95    |    Before |     After |
| --------------- | --------: | --------: |
| Villages List   | 365.27 ms | 141.61 ms |
| Nearby Villages | 222.54 ms |  92.69 ms |
| Village Search  | 200.08 ms |  72.89 ms |
| Village Details | 186.37 ms |  83.21 ms |

All k6 thresholds failed in the Before run and passed in the After run.

![Villages Before](screenshots/villages-before-no-cache.png)

![Villages After](screenshots/villages-after-with-cache.png)

### High-Concurrency Stress Test (200 VUs, Redis Cached)

Under `test/k6/villages-stress.js` ramping up to **200 VUs**
against 5,035 villages with Redis caching enabled, the service
sustained **1,017.7 req/s** (`66,325` total requests) with
**0.00% error rate** and `p(95) = 250.01 ms`:

![Villages Stress Test — Summary Part 1](screenshots/k6-villages-stress1.png)

![Villages Stress Test — Summary Part 2](screenshots/k6-villages-stress2.png)

## 3. Economy: Baseline

Economy has no caching, so no before/after comparison is made.

| Metric                |       Value |
| --------------------- | ----------: |
| Average response time |    27.16 ms |
| P95 latency           |    56.92 ms |
| Throughput            | 48.73 req/s |
| HTTP error rate       |       0.00% |

Endpoint P95: Economic Activities 61.60 ms, Facilities 37.41 ms.

![Economy baseline](screenshots/economy-baseline.png)

## 4. Bottleneck Analysis

### Uncached Database Profile (`pg_stat_statements`)

Profiling `villages-stress.js` with caching disabled confirmed
that paginated listing + `COUNT(*)` accounted for **76.4%**
of total PostgreSQL execution time (`65.7%` list query +
`10.7%` count query), while PostGIS `ST_DWithin` (`11.7%`)
and `pg_trgm` search (`11.6%`) remained fast due to GiST
and GIN indexes:

![pg_stat_statements Uncached Baseline](screenshots/pg-stat-statements-baseline.png)

### Index Verification (`EXPLAIN ANALYZE`)

![EXPLAIN ANALYZE — Part 1](screenshots/EXPLAIN-ANALYZE1.png)

![EXPLAIN ANALYZE — Part 2](screenshots/EXPLAIN-ANALYZE2.png)

### Population Write Path Analysis

PostgreSQL `pg_stat_statements` was used to analyze database operations during 20 authenticated population creation requests.

| Database Operation | Calls | Total Execution Time | Average Execution Time |
|---|---:|---:|---:|
| Population INSERT | 20 | 13.087 ms | 0.654 ms |
| Audit INSERT | 21 | 4.903 ms | 0.233 ms |
| Adjacent-year SELECT | 40 | 2.491 ms | 0.062 ms |
| Population SELECT by ID | 40 | 1.622 ms | 0.041 ms |
| Source lookup | 20 | 1.198 ms | 0.060 ms |
| Duplicate check | 20 | 0.490 ms | 0.025 ms |

The audit operations include population creation and benchmark source creation.

The profiling results identified repeated adjacent-year queries as an opportunity to reduce database round trips. Each population creation request retrieved the previous and following reference years separately.

Audit insertion showed relatively low SQL execution time. The measurements did not establish transactional audit logging as the primary write-path bottleneck.

## 5. Optimization Applied

Redis caching was used to improve village read operations
and reduce repeated database queries.

After enabling caching:

- Average response time decreased by 51%.
- P95 latency decreased by 58%.
- Throughput increased by 63%.
- The HTTP error rate remained at 0%.

PostGIS GiST indexes and pg_trgm GIN indexes also
support geographic queries and text search.

### Population Read Optimization

The initial implementation retrieved source reliability through individual database queries for distinct sources.

Batch loading reduced the number of database round trips while preserving the existing conflict resolution and verification visibility rules.

The following results were previously collected using 10,000 synthetic population records.

| Metric | Before | After |
|---|---:|---:|
| Population average latency | 804.21 ms | 519.17 ms |
| Population P95 latency | 937.59 ms | 673.60 ms |
| Overall average latency | 312.58 ms | 217.48 ms |
| Overall throughput | 10.01 req/s | 11.70 req/s |

Population average latency decreased by approximately **35.4%**, while overall throughput increased by approximately **16.9%**.

Additional details are available in the [Population and Sources Module Report](../population-sources.md).

Population writes were also optimized using batch adjacent-year lookup, as detailed in Section 8.

## 6. Read-heavy Performance Conclusion

Redis caching improved the performance of the Villages module.

The Economy module achieved good response times without
caching, with a P95 latency of 56.92 ms and no HTTP errors.

The main database bottleneck was the paginated village
listing and count queries.

These results were collected before the security hardening
changes. Repeating the tests on the final merged version
is recommended to confirm the results.

## 7. Auth & Security: Write-Oriented Performance Test

### 7.1 Test Objective

The objective of this benchmark is to evaluate the performance
of authenticated write operations in the Users module under
concurrent requests, while verifying successful user management
operations and audit record generation.

The benchmark measures response latency, throughput, error
rates, operation correctness, and audit logging completeness.

### 7.2 Test Environment

| Configuration             | Value                         |
| ------------------------- | ----------------------------- |
| Test Date                 | December 7, 2026              |
| Testing Tool              | Grafana k6 v2.4.0             |
| Test Script               | `test/k6/auth-write.js`       |
| Database                  | PostgreSQL 15 / PostGIS 3.3   |
| Database Name             | `qaryati_test_db`             |
| Application               | Local NestJS instance         |
| Base URL                  | `http://localhost:3000`       |
| NODE_ENV                  | test                          |
| K6_TEST_MODE              | true                          |
| Cache                     | Disabled                      |
| Virtual Users             | 5                             |
| Iterations                | 20                            |
| Executor                  | shared-iterations             |
| Maximum Scenario Duration | 60 seconds                    |
| Authentication            | Single admin login in setup() |

The benchmark was executed against a dedicated test database
to avoid modifying the primary application database.

Performance testing mode was enabled explicitly, increasing
the global rate limit to 25,000 requests per minute while
preserving the login-specific limit of 5 requests per minute.

### 7.3 Test Scenario

The administrator logs in once during `setup()`.

The same access token is reused throughout the benchmark
to avoid repeated login requests and isolate the performance
of authenticated write operations.

Each iteration performs five operations:

| Operation     | HTTP Method | Endpoint                    | Expected Status |
| ------------- | ----------- | --------------------------- | --------------: |
| Create User   | POST        | `/api/v1/users`             |             201 |
| Update Email  | PATCH       | `/api/v1/users/{id}`        |             200 |
| Update Role   | PATCH       | `/api/v1/users/{id}/role`   |             200 |
| Update Status | PATCH       | `/api/v1/users/{id}/status` |             200 |
| Soft Delete   | DELETE      | `/api/v1/users/{id}`        |             204 |

Each iteration uses a unique synthetic user to avoid
conflicts between concurrent requests.

The benchmark performs:

- 20 user creation operations.
- 20 email update operations.
- 20 role update operations.
- 20 status update operations.
- 20 soft deletion operations.

This results in 100 write requests and two additional
authentication requests for login and logout.

The refresh token obtained during setup is revoked
during teardown.

### 7.4 Overall Performance Results

| Metric                 |                    Result |
| ---------------------- | ------------------------: |
| Virtual Users          |                         5 |
| Completed Iterations   |                     20/20 |
| Interrupted Iterations |                         0 |
| Total Write Requests   |                       100 |
| Total HTTP Requests    |                       102 |
| Average Write Latency  |                  64.93 ms |
| Minimum Write Latency  |                   6.68 ms |
| Median Write Latency   |                  25.98 ms |
| Maximum Write Latency  |                 322.70 ms |
| Write P95              |                 237.35 ms |
| Write P99              |                 258.11 ms |
| Average HTTP Latency   |                  65.69 ms |
| HTTP P95               |                 236.91 ms |
| HTTP P99               |                 257.37 ms |
| Write Throughput       |               61.69 req/s |
| HTTP Throughput        |               62.93 req/s |
| Write Error Rate       |                     0.00% |
| HTTP Error Rate        |                     0.00% |
| Successful Checks      |                   243/243 |
| Failed Checks          |                         0 |
| Execution Time         | Approximately 1.6 seconds |

The benchmark successfully completed all scheduled
iterations without interrupted iterations or failed
HTTP requests.

### 7.5 Per-Endpoint Performance

| Operation     |   Average |       P95 |       P99 |
| ------------- | --------: | --------: | --------: |
| Create User   | 223.84 ms | 260.72 ms | 310.30 ms |
| Update Email  |  30.24 ms |  42.01 ms |  46.35 ms |
| Update Role   |  26.56 ms |  35.49 ms |  48.64 ms |
| Update Status |  23.66 ms |  31.25 ms |  42.03 ms |
| Soft Delete   |  20.34 ms |  44.69 ms |  45.36 ms |

User creation recorded the highest average response
time, while soft deletion recorded the lowest average
response time.

### 7.6 Threshold Verification

The following performance thresholds were configured
in the k6 test script:

| Threshold                  | Actual Result | Status |
| -------------------------- | ------------: | ------ |
| Write P95 below 1000 ms    |     237.35 ms | Passed |
| Write Error Rate = 0%      |         0.00% | Passed |
| HTTP Error Rate = 0%       |         0.00% | Passed |
| Write Request Count = 100  |           100 | Passed |
| Checks Success Rate = 100% |          100% | Passed |

All five configured performance thresholds passed
successfully.

The test also verified:

- Successful administrator authentication.
- Successful user creation.
- Correct user email and role after creation.
- No exposure of passwords or password hashes
  in user creation responses.
- Successful email updates.
- Successful role updates.
- Successful account deactivation.
- Successful soft deletion.
- Successful administrator logout.

#### Threshold Verification Evidence

![Auth Write Threshold Verification](screenshots/auth-write-results1.jpeg)

#### Detailed Performance Results

![Auth Write Detailed Performance Results](screenshots/auth-write-results2.jpeg)

### 7.7 Audit Log Verification

After completing the benchmark, database queries were
executed to verify that the write operations generated
corresponding audit records for the 20 synthetic
benchmark users.

The following query was used to verify the audit records:

```sql
SELECT
    a.action,
    COUNT(*)
FROM audit_logs a
JOIN users u ON a.entity_id = u.id
WHERE a.entity = 'users'
  AND u.email LIKE 'auth-write-%@example.test'
GROUP BY a.action
ORDER BY a.action;
```

#### Audit Verification Results

| Audit Action  | Expected |  Actual | Status     |
| ------------- | -------: | ------: | ---------- |
| CREATE_USER   |       20 |      20 | Passed     |
| UPDATE_EMAIL  |       20 |      20 | Passed     |
| UPDATE_ROLE   |       20 |      20 | Passed     |
| UPDATE_STATUS |       20 |      20 | Passed     |
| SOFT_DELETE   |       20 |      20 | Passed     |
| **Total**     |  **100** | **100** | **Passed** |

The database verification confirmed that all 100
benchmark write operations generated corresponding
audit records.

No missing audit records were observed for the
benchmark users.

#### Audit Verification Evidence

![Auth Write Audit Verification](screenshots/auth-write-audit.jpeg)

### 7.8 Performance and Bottleneck Analysis

User creation was the most expensive write operation,
with an average response time of 223.84 ms and a P95
latency of 260.72 ms.

Argon2id password hashing is a likely contributor
to this latency because password hashing is intentionally
computationally expensive. Database insertion and audit
record generation may also contribute to the operation's
execution time.

Additional profiling is required to confirm the exact
contribution of each component.

The remaining write operations achieved average
response times below 31 ms.

The overall write P95 latency was 237.35 ms, which
is approximately 76.27% below the configured
1000 ms threshold.

The benchmark demonstrated successful concurrent
user management operations while preserving
authenticated access and audit logging.

### 7.9 Security and Performance Considerations

The following measures were maintained during
performance testing:

- Password hashing remained enabled.
- JWT authentication remained enabled.
- Role-based access control remained enabled.
- Audit logging remained enabled.
- Login-specific rate limiting remained enabled.
- Synthetic users were isolated in a test database.
- The administrator logged in once during setup.
- The benchmark refresh token was revoked during
  teardown.

Security mechanisms were not removed to achieve
better performance results.

The increased global rate limit was enabled only
through K6_TEST_MODE in the test environment.

### 7.10 Conclusion

The Auth and Security write-oriented benchmark
successfully completed all 20 iterations and
100 write operations.

Key findings:

- 100 successful write requests.
- 102 successful HTTP requests.
- 243 out of 243 successful checks.
- 0.00% HTTP error rate.
- 0.00% write error rate.
- 64.93 ms average write latency.
- 237.35 ms write P95 latency.
- 258.11 ms write P99 latency.
- 61.69 write requests per second.
- 100 out of 100 corresponding audit records.
- All five performance thresholds passed.

The results demonstrate successful authenticated
write operations under the tested concurrent workload,
with complete observed audit record coverage.

This benchmark represents a short write-oriented
workload using five concurrent virtual users.
It does not establish sustained production capacity
or maximum system throughput.

## 8. Population: Write-Oriented Performance Test

### Population Write Scenario

The write-oriented scenario was executed on the merged application using Docker Compose, PostgreSQL 16, Redis, and Grafana k6.

- Dataset: 10,000 initial synthetic population records and 100 initial sources.
- Virtual users: 5.
- Iterations: 20 population creation requests.
- Authentication: Single editor login in `setup()`, with token reuse.
- Profiling tool: PostgreSQL `pg_stat_statements`.
- Test script: `test/k6/population-write.js`.

The benchmark creates a dedicated synthetic source during setup and reuses the authenticated editor token for all population creation requests.

### Write Optimization

The repository was extended with a batch lookup method that retrieves both adjacent years using a single SQL `IN` query.

Before optimization, each creation request required two separate adjacent-year queries.

After optimization, both years are retrieved through a single database query.

The optimization preserves:

- Population validation rules.
- Population jump warning logic.
- Source reliability and conflict resolution.
- Soft-delete filtering.
- Hexagonal architecture boundaries.
- Transactional audit logging.
- Optimistic locking behavior.

### Write Before and After Results

| Metric | Before | After | Change |
|---|---:|---:|---:|
| Adjacent-year queries | 40 | 20 | -50% |
| Average write latency | 79.32 ms | 76.80 ms | -3.18% |
| P95 write latency | 118.83 ms | 116.62 ms | -1.86% |
| HTTP throughput | 45.18 req/s | 47.12 req/s | +4.29% |
| Successful writes | 20/20 | 20/20 | Unchanged |
| Successful checks | 62/62 | 62/62 | Unchanged |
| HTTP error rate | 0% | 0% | Unchanged |

The number of adjacent-year queries was reduced by **50%**, as verified using `pg_stat_statements`.

The observed improvements in latency and throughput were modest. Given the short benchmark duration, the reduction in database query count provides stronger evidence of the optimization.

### Reproducing the Population Write Benchmark

Generate the synthetic population dataset and create the local development seed users before executing the benchmark.

Supply `TEST_PASSWORD` securely through the environment.

```bash
docker run --rm --network host \
  -e TEST_PASSWORD \
  -e TEST_EMAIL=editor@example.com \
  -v "$PWD/test/k6:/scripts:ro" \
  grafana/k6 run /scripts/population-write.js
```

The benchmark must only be executed against an isolated development or test database.

### Verification

| Verification | Result |
|---|---|
| Population and Sources test suites | 8/8 passed |
| Population and Sources unit tests | 118/118 passed |
| Batch lookup unit tests | Passed |
| Application build | Passed |
| Docker clean build and startup | Passed |
| Health liveness endpoint | HTTP 200 |
| Health readiness endpoint | HTTP 200 |
| Population write benchmark | 20/20 successful |
| k6 checks | 62/62 passed |

Transactional audit logging was verified on the merged application, with 20 audit entries for 20 population creation requests and one audit entry for benchmark source creation.

The optimized application was successfully rebuilt and deployed locally using Docker.

## 9. Final Summary

| Optimization | Main Result |
|---|---|
| Villages Redis caching | 51% lower average latency |
| Villages Redis caching | 63% higher throughput |
| Population batch source loading | 35.4% lower population read latency |
| Population batch adjacent-year lookup | 50% fewer adjacent-year queries |
| Population write optimization | 3.18% lower observed average write latency |
| Auth & Security write benchmark | 100/100 successful writes |
| Auth & Security audit verification | 100/100 audit records |

The performance evaluation identified database query overhead as an optimization opportunity and demonstrated measurable improvements through caching and batch loading.

All reported Population and Auth write benchmark checks passed, with no failed HTTP requests.

The implemented optimizations preserve the system's validation, authorization, data integrity, and transactional audit requirements.

### Limitations

- Read-heavy benchmarks were collected before security hardening and require revalidation on the final merged code.
- Population write benchmarks cover creation operations only.
- Auth and Population benchmarks used separate test environments.
- Auth write measurements do not establish sustained production capacity.
- Population write measurements represent short local benchmark runs.
- HTTP throughput includes authentication and source creation setup requests.
- Additional synthetic records accumulated between benchmark runs.
- The observed latency improvements require repeated measurements for stronger conclusions.
- Longer sustained-load testing is recommended before drawing production-level performance conclusions.
