# Performance Report: Read-heavy Scenario

## 1. Test Environment

- Tool: Grafana k6 (Docker image `grafana/k6`)
- Target: application running in Docker Compose (PostgreSQL/PostGIS 16, Redis)
- Data: 5,035 villages (35 real + 5,000 generated for load testing)
- Rate limiting: The reported runs used a raised limit of
  25,000 requests/min. The default limit is 100 requests/min.
- After security hardening, `K6_TEST_MODE` is disabled by default
  and is effective only in development or test environments.
- Production retains the default limit of 100 requests/min,
  regardless of the `K6_TEST_MODE` value.
- The login endpoint remains limited to 5 requests/min.
- Scripts: `test/k6/villages-load.js`, `test/k6/economy-load.js`

| Module | Max VUs | Duration | Endpoints |
|---|---:|---:|---|
| Villages | 30 | 45 s | List, Details, Nearby, Search |
| Economy | 10 | 30 s | Economic Activities, Facilities |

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

The results below were collected before the security hardening
changes. The load tests should be repeated on the final merged
code to verify performance under the updated configuration.

## 2. Villages: Before / After Caching

The only difference between the two runs is Redis: stopped (Before) vs. running
with a warm cache (After).

| Metric | Before (no cache) | After (cache) | Change |
|---|---:|---:|---|
| Average response time | 98.93 ms | 48.50 ms | -51% |
| P95 latency | 254.79 ms | 105.82 ms | -58% |
| Throughput | 145.53 req/s | 237.21 req/s | +63% |
| HTTP error rate | 0.00% | 0.00% | - |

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
Under `test/k6/villages-stress.js` ramping up to **200 VUs** against 5,035 villages with Redis caching enabled, the service sustained **1,017.7 req/s** (`66,325` total requests) with **0.00% error rate** and `p(95) = 250.01 ms`:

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

Endpoint P95: Economic Activities 61.60 ms, Facilities 37.41 ms.

![Economy baseline](screenshots/economy-baseline.png)

## 4. Bottleneck Analysis

### Uncached Database Profile (`pg_stat_statements`)
Profiling `villages-stress.js` with caching disabled confirmed that paginated listing + `COUNT(*)` accounted for **76.4%** of total PostgreSQL execution time (`65.7%` list query + `10.7%` count query), while PostGIS `ST_DWithin` (`11.7%`) and `pg_trgm` search (`11.6%`) remained fast due to GiST and GIN indexes:

![pg_stat_statements Uncached Baseline](screenshots/pg-stat-statements-baseline.png)

### Index Verification (`EXPLAIN ANALYZE`)
![EXPLAIN ANALYZE — Part 1](screenshots/EXPLAIN-ANALYZE1.png)

![EXPLAIN ANALYZE — Part 2](screenshots/EXPLAIN-ANALYZE2.png)


## 5. Optimization Applied

Redis caching was used to improve the performance of village read operations and reduce repeated database queries.

After enabling caching:

- Average response time decreased by 51%.
- P95 latency decreased by 58%.
- Throughput increased by 63%.
- The HTTP error rate remained at 0%.

PostGIS GiST indexes and pg_trgm GIN indexes also support geographic queries and text search.

## 6. Conclusion

The results show that Redis caching improved the performance of the Villages module.

The Economy module also achieved good response times without caching, with a P95 latency of 56.92 ms and no HTTP errors.

The main database bottleneck was the paginated village listing and count queries.

These results were collected before the security hardening changes. Repeating the tests on the final merged version is recommended to confirm the results.
