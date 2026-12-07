# k6 Smoke Testing Report

## Economy Module

**Tested endpoints:**

- GET Economic Activities
- GET Facilities

**Configuration:**

- VUs: 1
- Iterations: 5

**Results:**

- Checks: 20/20 passed
- HTTP failures: 0%
- P95 response time: 46.05 ms
- Status: PASS

![Economy Smoke Test](performance/screenshots/economy-k6.png)

## Geocoding Module

**Tested endpoint:**

- GET `/api/v1/geocoding/search`

**Configuration:**

- VUs: 1
- Iterations: 5

**Results:**

- Checks: 25/25 passed
- HTTP failures: 0%
- P95 response time: 45.71 ms
- Status: PASS

![Geocoding Smoke Test](performance/screenshots/geocoding-smoke-test.png)

---
