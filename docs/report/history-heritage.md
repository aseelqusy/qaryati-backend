# History & Heritage Module Report

Owner: Member 4 · Branch: `feature/history-and-heritage` · Target: `dev`

## 1. Scope

| Module                 | Responsibility                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| `src/modules/history`  | Village history overview (read/update) and the historical-event timeline                             |
| `src/modules/heritage` | Landmarks (with PostGIS coordinates), review workflow, and heritage items (crafts, foods, practices) |

Both modules follow the _clean layered_ style from [ADR 2](../adr/adr-002-modular-monolith.md):
`controller → service → repository interface → TypeORM implementation`, with
separate create, update and response DTOs.

Data model: see [History & Heritage ERD](../erd/history-heritage.md).

## 2. Endpoints

All routes are under `/api/v1`.

| Method | Path                                      | Roles                   | Notes                                                                                                               |
| ------ | ----------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| GET    | `/villages/{villageId}/history/overview`  | public                  | Returns `villageId`, `historyOverview`, `sourceId`, `version`                                                       |
| PATCH  | `/villages/{villageId}/history/overview`  | editor, verifier, admin | Requires `expectedVersion`; optional `sourceId` (omit to keep, `null` to clear); editors only on their own villages |
| GET    | `/villages/{villageId}/historical-events` | public / staff          | Public sees verified only; editor+ also sees pending and rejected                                                   |
| POST   | `/villages/{villageId}/historical-events` | editor, verifier, admin | `sourceId` required                                                                                                 |
| PATCH  | `/historical-events/{id}`                 | editor, verifier, admin | Requires `expectedVersion`; resets status to `pending`                                                              |
| POST   | `/historical-events/{id}/verify`          | verifier, admin         | Body `{ expectedVersion }`                                                                                          |
| POST   | `/historical-events/{id}/reject`          | verifier, admin         | Body `{ expectedVersion, reason }`                                                                                  |
| DELETE | `/historical-events/{id}`                 | admin                   | `?expectedVersion=`; soft delete, returns 204                                                                       |
| GET    | `/villages/{villageId}/landmarks`         | public / staff          | Public sees verified only; includes `{ longitude, latitude }`                                                       |
| POST   | `/villages/{villageId}/landmarks`         | editor, verifier, admin | Optional `location`                                                                                                 |
| PATCH  | `/landmarks/{id}`                         | editor, verifier, admin | `location: null` clears coordinates                                                                                 |
| POST   | `/landmarks/{id}/verify` · `/reject`      | verifier, admin         | Review workflow                                                                                                     |
| DELETE | `/landmarks/{id}`                         | admin                   | Soft delete                                                                                                         |
| GET    | `/villages/{villageId}/heritage-items`    | public                  | No status column: always visible                                                                                    |
| POST   | `/villages/{villageId}/heritage-items`    | editor, verifier, admin | `type` ∈ craft / food / practice                                                                                    |
| PATCH  | `/heritage-items/{id}`                    | editor, verifier, admin | Requires `expectedVersion`                                                                                          |
| DELETE | `/heritage-items/{id}`                    | admin                   | Soft delete                                                                                                         |

The overview route was moved from `/villages/{villageId}/history/overview` to
`/api/v1/villages/{villageId}/history/overview` so it matches the PATCH route and
the API versioning convention.

## 3. Pagination contract

Every list endpoint accepts `page` (default `1`, minimum `1`) and `size`
(default `20`, minimum `1`, **maximum `100`**) and returns a plain array, matching
the existing response shape.

- The DTO (`src/common/dto/pagination-query.dto.ts`) validates the input; `size`
  above 100 returns `400`.
- Repositories apply **parameterized** `LIMIT $n OFFSET $n`, never string
  interpolation.
- Ordering is deterministic so page windows neither overlap nor skip rows:

| Resource          | Order                               |
| ----------------- | ----------------------------------- |
| historical events | `event_year ASC NULLS LAST, id ASC` |
| landmarks         | `name ASC, id ASC`                  |
| heritage items    | `type ASC, name ASC, id ASC`        |

## 4. Concurrency and deletion

- `historical_events`, `landmarks` and `heritage_items` gained a `version` column
  (migration `1795700000000-AddVersionToHistoryAndHeritage`).
- Updates, reviews and deletes compare the stored version with `expectedVersion`
  inside the same transaction. A mismatch returns **409 Conflict** and changes
  nothing.
- Deletion is a soft delete (`deleted_at`, version bump) restricted to `admin`,
  and every deletion writes an audit row.
- The overview update locks the village row (`SELECT ... FOR UPDATE`) and checks
  `villages.version` before writing.

## 5. Provenance and audit

- Historical events require an active `sources` row.
- Landmarks and heritage items may reference a source; a supplied id must exist
  and not be soft-deleted.
- Create, update, verify, reject and delete operations write to `audit_logs`
  **inside the same transaction**, so a record change can never exist without its
  audit entry. The landmark audit path is covered by an integration test.
- The village history overview can reference an optional source
  (`villages.history_overview_source_id`, migration `1795800000000`). An unknown
  source returns 400, and clearing the overview also clears its source.

## 6. Verification performed

Total automated tests: **112 passing**, including **9 PostgreSQL integration tests**.

| Check                                                                                | Result                                      |
| ------------------------------------------------------------------------------------ | ------------------------------------------- |
| `npm run build`                                                                      | passes                                      |
| `npm run lint`                                                                       | no findings in History/Heritage code        |
| Unit + validation tests (History, Heritage, pagination, DTOs)                        | 103 passing                                 |
| PostgreSQL integration tests (repositories, versioning, soft delete, landmark audit) | 9 passing on PostgreSQL 16.10 + PostGIS 3.7 |
| End-to-end API checks (RBAC, pagination, 409s, soft delete)                          | 28 / 28                                     |
| k6 smoke test after demo seed + 100 generated rows per table                         | 11 / 11 checks, 0 % failed requests         |

Observed end-to-end behaviour:

- `401` for anonymous writes, `403` for a viewer write and for editor verify/delete.
- `400` for `size=101`, `page=0`, `size=abc`, and for out-of-range coordinates.
- Pending records hidden from public reads and visible to editor+.
- Stale `expectedVersion` → `409`; correct version bumps to `version + 1`.
- Soft-deleted rows disappear from every list.

## 7. Seeds and load-test data

| File                                         | Purpose                                                                                                                                    |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `scripts/seed/history-heritage.sql`          | Repeatable demo village, source, event, landmark and heritage item (fixed UUIDs)                                                           |
| `scripts/seed/history-heritage-real.sql`     | Small **real, sourced** dataset: Battir (UNESCO World Heritage 2014) and Sabastiya (UNESCO), plus Palestinian embroidery (UNESCO ICH 2021) |
| `scripts/seed/generate-history-heritage.sql` | Generator; `-v rows_per_table=N` inserts N rows per table for pagination and load tests                                                    |
| `test/k6/history-heritage-smoke.js`          | Smoke test; walks pages with `size=100` so seed rows are found even after the generator pushes them off page 1                             |

```bash
psql "$DATABASE_URL" -f scripts/seed/history-heritage.sql
psql "$DATABASE_URL" -f scripts/seed/history-heritage-real.sql
psql "$DATABASE_URL" -v rows_per_table=100 -f scripts/seed/generate-history-heritage.sql
```

## 8. Running locally

```bash
cp .env.example .env        # set DB_PASSWORD, then add JWT_SECRET (required by auth)
npm install
npm run migration:run
npm run start:dev           # http://localhost:3000
```

Infrastructure: `docker compose up -d postgres redis` (the compose file already
uses the PostGIS image).

Tests:

```bash
npm test                                                             # unit + integration (needs the database)
npm test -- src/modules/history src/modules/heritage src/common/dto                  # module scope
k6 run test/k6/history-heritage-smoke.js -e BASE_URL=http://localhost:3000
```

## 9. API documentation

- Interactive Swagger UI: `http://localhost:3000/api/docs` (wired in `src/main.ts`).
- Machine-readable OpenAPI: [`docs/api/openapi.json`](../api/openapi.json),
  regenerated with `npm run openapi:export` while the database is reachable.
- **Apidog:** in the shared Apidog project use _Import → OpenAPI/Swagger_ and
  upload `docs/api/openapi.json`, or point Apidog at
  `http://localhost:3000/api/docs-json` while the API runs. Re-import after
  endpoint changes; the file is the source of truth for this module's endpoints.

## 10. Known gaps

- `heritage_items` has no review workflow by design (supporting content); it is
  covered by the audit log.
- The global validation pipe is configured with `transform: true` only. The plan
  calls for `whitelist: true` and `forbidNonWhitelisted: true`; that is an
  application-wide change owned by the common module and is not applied here.
