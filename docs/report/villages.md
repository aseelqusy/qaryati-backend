---

## Item 11: Updated Module & Read-Path Performance Report (`docs/report/villages.md`)

Replace `docs/report/villages.md` with this updated report (fixes all stale sections, broken links, encoding artifacts, test counts, and adds the full 4-part Read-Path Performance Report):

```markdown
# Villages, Lookups, Names & Relations Module Report

Owner: Member 2 | Module: `src/modules/villages`

## 1. Scope

| Component | Responsibility |
| --- | --- |
| `VillagesController` / `VillagesService` | Full village CRUD (`GET` list/detail, `POST`, `PATCH` with optimistic locking, `DELETE` admin soft delete), PostGIS radius search (`/nearby`), `pg_trgm` Arabic fuzzy search (`/search`), and Redis read-path caching with namespace-version invalidation |
| `GovernoratesController` / `MunicipalitiesController` | Administrative hierarchy lookup and management (`LookupsService` + repository port/adapter) |
| `VillageNamesController` / `VillageNamesService` | Historical, former, transliterated, and alternative village names |
| `VillageRelationsController` / `VillageRelationsService` | Directed inter-village relationships (`neighbor`, `nearby_city`) and optional distances |

All five domain tables (`villages`, `governorates`, `municipalities`, `village_names`, `village_relations`) follow the Clean Layered / repository port-and-adapter architecture from [ADR 2](../adr/adr-002-modular-monolith.md): `controller -> service -> repository interface -> TypeORM implementation`, with dedicated DTOs, Swagger metadata, and mappers.

Data model and indexes: see [Villages ERD](../erd/villages.md).

## 2. Endpoints

All routes are versioned under `/api/v1`.

| Method | Path | Roles | Notes |
| --- | --- | --- | --- |
| GET | `/villages` | public | Paginated list (`page`, `limit`, optional `governorateId`, `municipalityId`); Redis-cached (`60s` TTL) |
| GET | `/villages/{id}` | public | `ParseUUIDPipe`; returns `404` if missing; Redis-cached (`300s` TTL) |
| POST | `/villages` | `editor`, `admin` | Validates coordinates (`-90..90`, `-180..180`), stores PostGIS `Point`, normalizes Arabic, bumps cache version |
| PATCH | `/villages/{id}` | `editor`, `admin` | Optimistic locking via `version` field (`409 Conflict` on stale version); bumps cache version |
| DELETE | `/villages/{id}` | `admin` | Soft deletes village (`deleted_at`); returns `204`; bumps cache version |
| GET | `/villages/nearby` | public | `lat`, `lng`, `radiusKm` (`0.1..100`), `limit` (`1..100`, default `20`); sorted by `distanceKm ASC`; Redis-cached (`60s` TTL) |
| GET | `/villages/search` | public | `q` (non-empty), `limit` (`1..100`, default `20`); sorted by trigram `similarity DESC`; Redis-cached (`60s` TTL) |
| GET | `/governorates` | public | Lists all active governorates |
| GET | `/governorates/{id}` | public | `ParseUUIDPipe`; returns `404` if missing |
| POST | `/governorates` | `editor`, `admin` | Rejects duplicate Arabic or English names with `409 Conflict` |
| PATCH | `/governorates/{id}` | `editor`, `admin` | Updates governorate fields; returns `409` on duplicate name |
| GET | `/municipalities` | public | Optional `?governorateId=` filter |
| GET | `/municipalities/{id}` | public | `ParseUUIDPipe`; returns `404` if missing |
| POST | `/municipalities` | `editor`, `admin` | Validates parent governorate exists (`404` if missing) |
| PATCH | `/municipalities/{id}` | `editor`, `admin` | Updates municipality fields |
| GET | `/villages/{villageId}/names` | public | Optional `?nameType=` filter (`alternative`, `transliteration`, `former`, `historical`) |
| POST | `/villages/{villageId}/names` | `editor`, `admin` | Rejects duplicate `(villageId, name, nameType)` with `409 Conflict` |
| PATCH | `/villages/{villageId}/names/{nameId}` | `editor`, `admin` | Updates name record |
| DELETE | `/villages/{villageId}/names/{nameId}` | `editor`, `admin` | Soft deletes name record; returns `204` |
| GET | `/villages/{villageId}/relations` | public | Optional `?relationType=` filter (`neighbor`, `nearby_city`) |
| POST | `/villages/{villageId}/relations` | `editor`, `admin` | Rejects self-relation (`400`) and duplicate relation (`409`) |
| PATCH | `/villages/{villageId}/relations/{relationId}` | `editor`, `admin` | Updates relation type or `distanceKm` |
| DELETE | `/villages/{villageId}/relations/{relationId}` | `editor`, `admin` | Soft deletes relation record; returns `204` |

## 3. Data Model & Key Decisions

- **Spatial storage (`geography(Point, 4326)`):** Chosen over separate numeric `latitude`/`longitude` columns so `ST_DWithin` and `ST_Distance` execute inside PostgreSQL using the GiST spatial index `idx_villages_location_gist` ([ADR 6](../adr/006-postgis-vs-lat-lng.md)). `findNearbyVillages` uses spherical distance (`use_spheroid = false`) with raw `ST_AsGeoJSON(village.location)::json` projection.
- **Arabic normalization + `pg_trgm`:** Input queries and stored `normalized_name` values pass through `normalizeArabicText` (removing diacritics/tatweel and normalizing alef, alef maqsura, and taa marbuta variants) before matching with parameterized `pg_trgm` `similarity()` backed by `idx_villages_normalized_name_gin`.
- **Optimistic locking:** `villages.version` (`@VersionColumn`) prevents lost updates on concurrent `PATCH /api/v1/villages/:id` edits, rejecting stale versions with `409 Conflict`.
- **RBAC & Transactional Audit Logging:** Public reads require no token; mutations require `JwtAuthGuard` + `RolesGuard` (`editor`/`admin` for writes, `admin` only for village soft delete). Every write wraps persistence and `AuditService.record(...)` inside a single `DataSource.transaction` ([ADR 5](../adr/adr-005-audit-transaction.md)).
- **Read-path Redis caching:** Cache-aside keys are scoped by a Redis namespace version counter (`villages:v{n}:...`). Writes increment the namespace version atomically, invalidating stale list/search/nearby/detail responses in `O(1)` without blocking `KEYS`/`SCAN` purges.

## 4. Read-Path Performance Report

### 4.1 Test Environment & Workload

- **Dataset:** `5,037` active villages seeded via `npm run seed` + `npm run seed:bulk` in PostgreSQL + PostGIS, with Redis enabled.
- **k6 Suites (`test/k6/`):**
  - `villages-smoke.js`: 1 VU, 5 iterations across list, detail, nearby, and search (`p95 < 250 ms`, 0% error threshold).
  - `villages-load.js`: ramps to 30 VUs (10s -> 15 VUs, 25s -> 30 VUs, 10s -> 0 VUs) across paginated list, detail, PostGIS nearby, and Arabic fuzzy search.
  - `villages-stress.js`: ramps to 200 VUs (25 -> 60 -> 120 -> 200 VUs) across the same mixed read workload.

### 4.2 Observed Baseline Limit

Before caching, all read traffic hit PostgreSQL directly:
- **Load test (30 VUs):** HTTP `p95 = 93.82 ms`.
- **Stress test (200 VUs):** HTTP `p95 = 286.58 ms`, with PostgreSQL accumulating **321 s** of total query execution time across the benchmark run.

### 4.3 Probable Cause (`EXPLAIN ANALYZE` & `pg_stat_statements`)

First, `EXPLAIN ANALYZE` (`src/database/scripts/explain-villages.ts`) confirmed that PostgreSQL was already using the spatial and trigram indexes properly:

| Query | Index Used | Planning Time | Execution Time | Notes |
| --- | --- | --- | --- | --- |
| PostGIS `ST_DWithin` Nearby (`10 km` radius) | `idx_villages_location_gist` (GiST) | `4.596 ms` | `126.347 ms` | GiST scan narrowed 5,037 rows to 322 candidates (`1.57 ms`) before exact distance filter (`188` rows returned) |
| `pg_trgm` Arabic Fuzzy Search (`بيرزيت`) | `idx_villages_normalized_name_gin` (GIN) | `3.905 ms` | `5.832 ms` | GIN trigram scan narrowed candidates in `3.26 ms` before exact similarity recheck |

Next, `pg_stat_statements` isolated the dominant database bottleneck under concurrent load:
- **Paginated list + `COUNT(*)` queries accounted for `73.2%` of total PostgreSQL execution time (`235 s` out of `321 s`).**
- Every concurrent `GET /api/v1/villages`, `/nearby`, `/search`, and `/:id` request repeatedly re-executed full count/pagination, PostGIS distance math, and trigram similarity scans against mostly static reference data.

### 4.4 Optimization Applied

Implemented Redis cache-aside across all Villages read paths in `VillagesService`:
- **Village detail (`GET /villages/:id`):** `300s` TTL.
- **List, search, and nearby (`GET /villages`, `/search`, `/nearby`):** `60s` TTL keyed by normalized query parameters.
- **Invalidation:** Atomic namespace-version increment on every create, update, and soft-delete mutation so writes become immediately visible on subsequent reads.

### 4.5 Before vs. After Re-Measurement

| Metric | Baseline (No Cache) | Optimized (Redis Cache-Aside) | Delta |
| --- | --- | --- | --- |
| k6 Load `http_req_duration` p95 (30 VUs) | `93.82 ms` | `50.64 ms` | **-46.0%** |
| k6 Stress `http_req_duration` p95 (200 VUs) | `286.58 ms` | `191.29 ms` | **-33.3%** |
| k6 Stress Throughput / Error Rate | Baseline saturated PG | `1,017 req/s`, `0%` errors | Stable at 200 VUs |
| PostgreSQL Total Query Time (`pg_stat_statements`) | `321.00 s` | `1.53 s` | **-99.5%** |
| Redis Data Cache Hit Rate | `N/A` | `99.88%` | Offloaded DB reads |

## 5. Automated Testing

| Suite / Command | Result |
| --- | --- |
| `npx tsc --noEmit` / `npm run build` | 0 errors |
| `npm test -- src/modules/villages` | 5 / 5 suites, **31 / 31** unit tests passing |
| `npm run test:e2e -- test/villages.e2e-spec.ts` | 1 / 1 suite, **18 / 18** E2E tests passing (`0` open handles) against live PostGIS & Redis (RBAC `401`/`403`, CRUD, optimistic locking `409`, PostGIS `/nearby`, `pg_trgm` `/search`, transactional audit logs, lookups, names, relations) |

## 6. Seeds, Benchmarks, OpenAPI & Apidog

- **Seeds:** `npm run seed` (`src/database/seeds/villages.seed.ts`) and `npm run seed:bulk` (`src/database/seeds/villages-bulk.seed.ts`, +5,000 villages).
- **Query plan verification:** `npx ts-node -r tsconfig-paths/register src/database/scripts/explain-villages.ts`.
- **k6 scripts:** `test/k6/villages-smoke.js`, `test/k6/villages-load.js`, `test/k6/villages-stress.js`.
- **OpenAPI & Apidog:** Exported via `npm run openapi:export` to [`docs/api/openapi.json`](../api/openapi.json) with full `@nestjs/swagger` DTO/query decorators and imported into the team Apidog project ([Qaryati API](https://app.apidog.com/project/1423043)).

## 7. Known Gaps & Future Improvements

- **Keyset pagination:** For deep-page uncached list queries beyond +50k villages, cursor/keyset pagination can eliminate `OFFSET` scan cost and avoid `COUNT(*)` on every page.
- **Cross-module cache invalidation:** If another module updates a referenced village attribute directly, emitting a domain event to bump the Villages cache namespace would keep cached projections strictly synchronized.