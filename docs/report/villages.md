# Villages, Lookups, Names & Relations Module Report

Owner: Member 2 · Branch: `feat/villages-core` · Target: `dev`

## 1. Scope

| Component                                                | Responsibility                                                                                                               |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `VillagesController` / `VillagesService`                 | Village CRUD operations, paginated listing, PostGIS radius search (`/nearby`), and `pg_trgm` Arabic fuzzy search (`/search`) |
| `GovernoratesController` / `MunicipalitiesController`    | Administrative hierarchy lookup and management (`LookupsService` + repository port/adapter)                                  |
| `VillageNamesController` / `VillageNamesService`         | Historical, former, transliterated, and alternative village names                                                            |
| `VillageRelationsController` / `VillageRelationsService` | Directed inter-village relationships (`neighbor`, `nearby_city`) and optional distances                                      |

Lookups, names, and relations follow the repository port/adapter pattern from [ADR 2](../adr/adr-002-modular-monolith.md): `controller → service → repository interface → TypeORM implementation`, with dedicated DTOs and mappers.

Data model: see [Villages ERD](../erd/villages.md).

## 2. Endpoints

All routes are versioned under `/api/v1`.

| Method | Path                                           | Roles             | Notes                                                                                               |
| ------ | ---------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------- |
| POST   | `/villages`                                    | `editor`, `admin` | Validates coordinates (`-90..90`, `-180..180`), stores PostGIS `Point`, normalizes Arabic           |
| GET    | `/villages`                                    | public            | Paginated village listing                                                                           |
| GET    | `/villages/nearby`                             | public            | `lat`, `lng`, `radiusKm` (`0.1..100`), `limit` (`1..100`, default `20`); sorted by `distanceKm ASC` |
| GET    | `/villages/search`                             | public            | `q` (non-empty), `limit` (`1..100`, default `20`); sorted by trigram `similarity DESC`              |
| GET    | `/villages/{id}`                               | public            | Retrieves village details by UUID                                                                   |
| PATCH  | `/villages/{id}`                               | `editor`, `admin` | Updates an existing village                                                                         |
| DELETE | `/villages/{id}`                               | `editor`, `admin` | Deletes an existing village                                                                         |
| GET    | `/governorates`                                | public            | Lists all active governorates                                                                       |
| GET    | `/governorates/{id}`                           | public            | `ParseUUIDPipe`; returns `404` if missing                                                           |
| POST   | `/governorates`                                | `editor`, `admin` | Rejects duplicate Arabic or English names with `409 Conflict`                                       |
| PATCH  | `/governorates/{id}`                           | `editor`, `admin` | Updates governorate fields; returns `409` on duplicate name                                         |
| GET    | `/municipalities`                              | public            | Optional `?governorateId=` filter                                                                   |
| GET    | `/municipalities/{id}`                         | public            | `ParseUUIDPipe`; returns `404` if missing                                                           |
| POST   | `/municipalities`                              | `editor`, `admin` | Validates parent governorate exists (`404` if missing)                                              |
| PATCH  | `/municipalities/{id}`                         | `editor`, `admin` | Updates municipality fields                                                                         |
| GET    | `/villages/{villageId}/names`                  | public            | Optional `?nameType=` filter (`alternative`, `transliteration`, `former`, `historical`)             |
| POST   | `/villages/{villageId}/names`                  | `editor`, `admin` | Rejects duplicate `(villageId, name, nameType)` with `409 Conflict`                                 |
| PATCH  | `/villages/{villageId}/names/{nameId}`         | `editor`, `admin` | Updates name record                                                                                 |
| DELETE | `/villages/{villageId}/names/{nameId}`         | `editor`, `admin` | Soft deletes name record; returns `204`                                                             |
| GET    | `/villages/{villageId}/relations`              | public            | Optional `?relationType=` filter (`neighbor`, `nearby_city`)                                        |
| POST   | `/villages/{villageId}/relations`              | `editor`, `admin` | Rejects self-relation (`400`) and duplicate relation (`409`)                                        |
| PATCH  | `/villages/{villageId}/relations/{relationId}` | `editor`, `admin` | Updates relation type or `distanceKm`                                                               |
| DELETE | `/villages/{villageId}/relations/{relationId}` | `editor`, `admin` | Soft deletes relation record; returns `204`                                                         |

## 3. Data Model & Key Decisions

- **Spatial storage (`geography(Point, 4326)`):** Chosen over separate numeric `latitude`/`longitude` columns so `ST_DWithin` and `ST_Distance` compute distances directly inside PostgreSQL using GiST indexing ([ADR 6](../adr/006-postgis-vs-lat-lng.md)). `VillagesService.findNearbyVillages` uses the spherical calculation (`use_spheroid = false`) with a raw projection (`ST_AsGeoJSON(village.location)::json`) to avoid ORM hydration overhead.
- **Arabic text normalization + `pg_trgm`:** Input queries and stored `normalized_name` values pass through `normalizeArabicText` (stripping diacritics/tatweel and normalizing alef, alef maqsura, and taa marbuta forms) before matching with the `%` trigram operator backed by `idx_villages_normalized_name_trgm`.
- **RBAC & Transactional Audit Logging:** Write endpoints are protected by `JwtAuthGuard` and `RolesGuard` (`@Roles('editor', 'admin')`). Service mutations use transactional repository writes and `AuditService.record(...)` inside a single `DataSource.transaction` using the transactional `EntityManager` ([ADR 5](../adr/adr-005-audit-transaction.md)).

## 4. Performance Verification (`EXPLAIN ANALYZE` on 5,037 Villages)

Measured via `src/database/scripts/explain-villages.ts` against **5,037** active villages in PostgreSQL + PostGIS:

| Query                                        | Index Used                                | Planning Time | Execution Time | Notes                                                                                                                |
| -------------------------------------------- | ----------------------------------------- | ------------- | -------------- | -------------------------------------------------------------------------------------------------------------------- |
| PostGIS `ST_DWithin` Nearby (`10 km` radius) | `idx_villages_location_gist` (GiST)       | `4.596 ms`    | `126.347 ms`   | GiST index scan narrowed 5,037 rows to 322 candidates (`1.57 ms`) before exact distance filter (`188` rows returned) |
| `pg_trgm` Arabic Fuzzy Search (`'بيرزيت'`)   | `idx_villages_normalized_name_trgm` (GIN) | `3.905 ms`    | `5.832 ms`     | GIN trigram scan narrowed candidates in `3.26 ms` before exact similarity recheck                                    |

### Query Plan Evidence (`EXPLAIN ANALYZE`)

![Villages EXPLAIN ANALYZE — Part 1](performance/screenshots/EXPLAIN-ANALYZE1.png)

![Villages EXPLAIN ANALYZE — Part 2](performance/screenshots/EXPLAIN-ANALYZE2.png)

## 5. Automated Testing

### Initial Module-Level Verification

| Suite / Command                                 | Result                                                                                                                      |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `npm run build`                                 | 0 errors                                                                                                                    |
| `npm run lint`                                  | 0 errors across 209 files; 0 warnings in `src/modules/villages/` and `test/villages.e2e-spec.ts`                            |
| `npm test -- src/modules/villages`              | 5 / 5 suites, 17 / 17 unit tests passing                                                                                    |
| `npm run test:e2e -- test/villages.e2e-spec.ts` | 1 / 1 suite, 12 / 12 E2E tests passing (401/403 RBAC, PostGIS, `pg_trgm`, audit log persistence, lookups, names, relations) |

### Subsequent Regression Verification

During subsequent project-wide regression testing, the Villages E2E suite passed all 18 tests.

Following the population optimization merge (commit `571e306`), the project build and GitHub Actions CI workflow completed successfully.

The initial module-level results are retained as historical verification evidence.

## 6. Seeds, Benchmarks & API Documentation

- **Seeds:** `npm run seed` (`src/database/seeds/villages.seed.ts`) and `npm run seed:bulk` (`src/database/seeds/villages-bulk.seed.ts`, +5,000 villages).
- **Query plan verification:** `npx ts-node -r tsconfig-paths/register src/database/scripts/explain-villages.ts`.
- **Load testing:** `test/k6/villages-load.js` was executed using Grafana k6 in Docker. The read-heavy scenario used 30 maximum VUs over 45 seconds, covering village listing, details, nearby search, and fuzzy search.
- **Performance optimization:** Redis caching was evaluated through before-and-after benchmarks using a dataset of 5,035 villages.
- **OpenAPI specification:** [`docs/api/openapi.json`](../api/openapi.json), exported via `npm run openapi:export`.

### Read-Heavy Performance Results

| Metric                    | Before Caching | After Caching |
| ------------------------- | -------------: | ------------: |
| Average response time     |       98.93 ms |      48.50 ms |
| P95 response time         |      254.79 ms |     105.82 ms |
| Throughput                |   145.53 req/s |  237.21 req/s |
| HTTP request failure rate |             0% |            0% |

Caching reduced average response time by approximately 51% and P95 latency by 58%, while increasing throughput by approximately 63%.

See the [Performance Report](performance/performance-report.md) for detailed benchmark configurations, bottleneck analysis, optimization results, and supporting screenshots.

The EXPLAIN ANALYZE and k6 benchmarks were separate executions using different dataset sizes.

## 7. Final Implementation Status

The previously identified gaps in village CRUD operations have been addressed.

The Villages module now exposes:

- Paginated village listing.
- Individual village retrieval.
- Village creation, updates, and deletion.
- PostGIS spatial search.
- Arabic fuzzy search.
- Governorate and municipality management.
- Alternative village names.
- Inter-village relationships.

The API operations are documented in the exported [OpenAPI specification](../api/openapi.json).

The database structure is documented in the [Villages ERD](../erd/villages.md).

Performance testing results and optimization evidence are available in the [Performance Report](performance/performance-report.md).
