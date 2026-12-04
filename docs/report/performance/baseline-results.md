# Baseline Results

Clean baseline (no cache, rate limit raised via `K6_TEST_MODE`, 5,035 villages):

| Module | Avg | P95 | Throughput | Error rate |
|---|---:|---:|---:|---:|
| Villages (30 VUs, 45 s) | 98.93 ms | 254.79 ms | 145.53 req/s | 0.00% |
| Economy (10 VUs, 30 s) | 27.16 ms | 56.92 ms | 48.73 req/s | 0.00% |

Full analysis: [performance-report.md](performance-report.md).