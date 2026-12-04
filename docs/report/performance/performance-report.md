# Performance Report: Read-heavy Scenario

## 1. Test Environment

- Tool: Grafana k6 (Docker image `grafana/k6`)
- Target: application running in Docker Compose (PostgreSQL/PostGIS 16, Redis)
- Data: 5,035 villages (35 real + 5,000 generated for load testing)
- Rate limiting: `K6_TEST_MODE=true` raises the limit to 25,000 requests/min
  (default is 100/min). The same setting is used in every run reported below.
- Scripts: `test/k6/villages-load.js`, `test/k6/economy-load.js`

| Module | Max VUs | Duration | Endpoints |
|---|---:|---:|---|
| Villages | 30 | 45 s | List, Details, Nearby, Search |
| Economy | 10 | 30 s | Economic Activities, Facilities |

## 2. Villages: Before / After Caching

The only difference between the two runs is Redis: stopped (Before) vs. running
with a warm cache (After).

| Metric | Before (no cache) | After (cache) | Change |
|---|---:|---:|---:|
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

**TODO (team):**

## 5. Optimization Applied
**TODO (team):**

## 6. Findings During Testing

The first runs showed a 95.45% (Villages) and 84.30% (Economy) error rate
because the default limit of 100 requests/min returned HTTP 429. This led to the
`K6_TEST_MODE` configuration. Those runs are kept in
`screenshots/initial-run/` and are not used for comparison.

k6 reports negative `min` values on Windows/Docker because of clock skew;
averages and percentiles are unaffected.

## 7. Remaining Work
**TODO (team):**
- [ ] Write-oriented scenario (login in `setup()`, then create/update with the same token)
- [ ] Bottleneck evidence (section 4 TODO)
- [ ] Re-run Before/After on the final merged code
- [ ] Final summary combining all modules