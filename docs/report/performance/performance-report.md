# Performance Report: Read-heavy and Write-oriented Scenarios

## 1. Test Environment

- Tool: Grafana k6 (Docker image `grafana/k6`).
- Target: Application running in Docker Compose (PostgreSQL/PostGIS 16, Redis).
- Villages dataset: 5,035 villages (35 real + 5,000 generated for load testing).
- Population dataset: 10,000 initial synthetic population records and 100 initial sources.
- Rate limiting: The reported read-heavy runs used a raised limit of 25,000 requests/min. The default limit is 100 requests/min.
- After security hardening, `K6_TEST_MODE` is disabled by default and is effective only in development or test environments.
- Production retains the default limit of 100 requests/min, regardless of the `K6_TEST_MODE` value.
- The login endpoint remains limited to 5 requests/min.

### Performance Test Scripts

- `test/k6/villages-load.js`
- `test/k6/villages-stress.js`
- `test/k6/economy-load.js`
- `test/k6/population-write.js`

| Module | Max VUs | Duration / Iterations | Endpoints |
|---|---:|---|---|
| Villages | 30 | 45 s | List, Details, Nearby, Search |
| Villages Stress | 200 | Stress scenario | Village read endpoints |
| Economy | 10 | 30 s | Economic Activities, Facilities |
| Population | 5 | 20 iterations | Create Population Record |

### Reproducing Performance Tests

Enable performance testing explicitly in an isolated development environment.

```powershell
$env:NODE_ENV="development"
$env:K6_TEST_MODE="true"
docker compose up -d --build
```

With these settings, the default rate limit is increased to 25,000 requests per minute for performance testing.

The login endpoint retains its limit of 5 requests per minute.

After performance testing, restore the secure defaults:

```powershell
$env:NODE_ENV="production"
$env:K6_TEST_MODE="false"
docker compose up -d
```

Remove the temporary environment variables from the current PowerShell session:

```powershell
Remove-Item Env:K6_TEST_MODE -ErrorAction SilentlyContinue
Remove-Item Env:NODE_ENV -ErrorAction SilentlyContinue
```

Performance testing mode must not be enabled in production.

The Villages and Economy read-heavy results were collected before security hardening. The Population write benchmarks were executed on the merged application after security hardening.

The read-heavy tests should be repeated on the final merged code to verify performance under the updated configuration.

## 2. Villages: Before / After Caching

The only difference between the two runs is Redis: stopped (Before) vs. running with a warm cache (After).

| Metric | Before (no cache) | After (cache) | Change |
|---|---:|---:|---:|
| Average response time | 98.93 ms | 48.50 ms | -51% |
| P95 latency | 254.79 ms | 105.82 ms | -58% |
| Throughput | 145.53 req/s | 237.21 req/s | +63% |
| HTTP error rate | 0.00% | 0.00% | Unchanged |

| Endpoint P95 | Before | After |
|---|---:|---:|
| Villages List | 365.27 ms | 141.61 ms |
| Nearby Villages | 222.54 ms | 92.69 ms |
| Village Search | 200.08 ms | 72.89 ms |
| Village Details | 186.37 ms | 83.21 ms |

All k6 thresholds failed in the Before run and passed in the After run.

![Villages Before](screenshots/villages-before-no-cache.png)

![Villages After](screenshots/villages-after-with-cache.png)

### High-Concurrency Stress Test (200 VUs, Redis Cached)

Under `test/k6/villages-stress.js` ramping up to **200 VUs** against 5,035 villages with Redis caching enabled, the service achieved **1,017.7 req/s** (66,325 total requests), with a **0.00% error rate** and a P95 latency of 250.01 ms.

![Villages Stress Test — Summary Part 1](screenshots/k6-villages-stress1.png)

![Villages Stress Test — Summary Part 2](screenshots/k6-villages-stress2.png)

## 3. Economy: Baseline

Economy has no caching, so no before/after comparison is made.

| Metric | Value |
|---|---:|
| Average response time | 27.16 ms |
| P95 latency | 56.92 ms |
| Throughput | 48.73 req/s |
| HTTP error rate | 0.00% |

Endpoint P95:

- Economic Activities: 61.60 ms.
- Facilities: 37.41 ms.

![Economy baseline](screenshots/economy-baseline.png)

## 4. Bottleneck Analysis

### Uncached Database Profile (`pg_stat_statements`)

Profiling `villages-stress.js` with caching disabled confirmed that paginated listing and `COUNT(*)` accounted for **76.4%** of total PostgreSQL execution time (65.7% list query + 10.7% count query).

PostGIS `ST_DWithin` (11.7%) and `pg_trgm` search (11.6%) benefited from GiST and GIN indexes.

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

The following optimizations were implemented:

- Redis read-through caching for village endpoints.
- Batch source loading for population history retrieval.
- Batch adjacent-year lookup for population writes.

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

## 6. Final Summary

| Optimization | Main Result |
|---|---|
| Villages Redis caching | 51% lower average latency |
| Villages Redis caching | 63% higher throughput |
| Population batch source loading | 35.4% lower population read latency |
| Population batch adjacent-year lookup | 50% fewer adjacent-year queries |
| Population write optimization | 3.18% lower observed average write latency |

The performance evaluation identified database query overhead as an optimization opportunity and demonstrated measurable improvements through caching and batch loading.

All reported population write benchmark checks passed, with no failed HTTP requests.

The implemented optimizations preserve the system's validation, authorization, data integrity, and transactional audit requirements.

### Limitations

- Read-heavy benchmarks were collected before security hardening and require revalidation on the final merged code.
- Population write benchmarks cover creation operations only.
- Population write measurements represent short local benchmark runs.
- HTTP throughput includes authentication and source creation setup requests.
- Additional synthetic records accumulated between benchmark runs.
- The observed latency improvements require repeated measurements for stronger conclusions.
- Longer sustained-load testing is recommended before drawing production-level performance conclusions.