# Population & Sources Module Report

Owner: Member 3  
Branch: `feat/population-sources`  
Target: `dev` (subject to team confirmation)

## 1. Scope and Architecture

| Module | Responsibility |
|---|---|
| Population | Historical population records, validation, verification, conflict resolution and growth reports |
| Sources | Shared source references, metadata and reliability |

The Population module follows Hexagonal Architecture:

- Domain: entities, business rules, ports and conflict resolution.
- Application: use cases and application services.
- Infrastructure: TypeORM repositories, adapters and transactional persistence.
- Presentation: REST controllers and DTOs.

The Sources module follows a layered architecture with controllers, services, repository interfaces and TypeORM implementations.

Data model: [Population & Sources ERD](../erd/population-sources.md).

Engineering decision: [ADR-003](../adr/adr-003-population-sources-conflicts.md).

## 2. API Endpoints

All routes below are relative to `/api/v1`.

| Method | Path | Authorization |
|---|---|---|
| GET | `/villages/{villageId}/population-records` | Public / staff |
| GET | `/villages/{villageId}/population-records/growth` | Public |
| POST | `/villages/{villageId}/population-records` | Editor+ |
| PATCH | `/population-records/{id}` | Editor+ |
| POST | `/population-records/{id}/verify` | Verifier, admin |
| POST | `/population-records/{id}/reject` | Verifier, admin |
| DELETE | `/population-records/{id}` | Admin |
| GET | `/sources` | Public |
| GET | `/sources/{id}` | Public |
| POST | `/sources` | Editor+ |
| PATCH | `/sources/{id}` | Editor+ |

Editors may update only their own records. Public population reads expose verified records only.

## 3. Business Rules and Data Quality

- Population values must be positive integers.
- Reference years range from 1800 to the current year.
- Every population record requires an existing source.
- Duplicate active records for the same village, year and source are prohibited.
- Conflicting records are preserved rather than overwritten.
- Verified records are prioritized according to source reliability, update timestamp and record identifier.
- Verified records return to pending status after modification.
- Rejected records require a rejection reason.
- Implausible population changes produce non-blocking warnings.
- Population growth is calculated using native SQL and window functions.

## 4. Concurrency and Audit

Optimistic locking prevents stale updates using `expectedVersion`. Conflicts return HTTP 409.

Population deletion is restricted to administrators and implemented as soft deletion.

Population mutations and source creation/update operations use database transactions to ensure consistency between data changes and audit entries.

Three database rollback scenarios were successfully tested by injecting an intentional audit failure.

## 5. Verification Results

| Test | Result |
|---|---|
| Unit test suites | 7/7 passed |
| Unit tests | 116/116 passed |
| HTTP API smoke testing | Passed |
| Database rollback scenarios | 3/3 passed |
| Role-based population reads | 4/4 roles passed |
| Batch loading test | Passed |
| Audit entries in functional testing | 10/10 |
| Population write benchmark audit entries | 20/20 |

### Population Domain and Application Coverage

| Metric | Coverage |
|---|---:|
| Statements | 88.70% |
| Branches | 76.87% |
| Functions | 100% |
| Lines | 88.17% |

Statement and line coverage exceed the planned 80% target. Branch coverage remains below 80%.

## 6. Seed Data

- `scripts/seed/population-sources-real.sql`: ten population projections for Battir and Sabastiya from the Palestinian Central Bureau of Statistics, covering 2017–2021.
- `scripts/seed/generate-population.sql`: repeatable synthetic data generator for population records and sources.

The generator was successfully executed with 21,000 synthetic population records.

Real and synthetic datasets are separated by village and source identifiers. Synthetic data is intended for local testing only.

## 7. Performance Testing

Tool: Grafana k6 v2.4.0, executed through Docker against a local NestJS and PostgreSQL environment.

### Read Scenario

Five virtual users, 20-second configured duration, three GET requests per iteration.

| Dataset | Optimization | Overall Avg (ms) | Overall P95 (ms) | Requests/sec | Error Rate |
|---|---|---:|---:|---:|---:|
| 1,000 | Before | 56.07 | 190.13 | 22.25 | 0% |
| 10,000 | Before | 312.58 | 891.88 | 10.01 | 0% |
| 10,000 | After | 217.48 | 643.73 | 11.70 | 0% |
| 21,000 | After | 327.21 | 927.15 | 9.93 | 0% |

### Identified Bottleneck

The initial population read implementation retrieved source reliability through individual database queries for each distinct source.

Although a request-local cache prevented duplicate lookups, the number of database round trips still increased with the number of distinct sources.

### Optimization

Batch loading was introduced through the SourceLookupPort and its TypeORM adapter.

All distinct source identifiers are retrieved using a single batch query.

The optimization preserves architectural boundaries, verification visibility rules and conflict resolution behavior.

### Before and After Comparison

Measured with 10,000 synthetic records:

| Metric | Before | After |
|---|---:|---:|
| Population average latency | 804.21 ms | 519.17 ms |
| Population P95 | 937.59 ms | 673.60 ms |
| Overall average latency | 312.58 ms | 217.48 ms |
| Throughput | 10.01 req/s | 11.70 req/s |

Population average latency decreased by approximately 35.4%, while overall throughput increased by approximately 16.9%.

### Write Scenario

Five virtual users executed 20 authenticated population creation operations using a shared editor access token. Authentication and source creation were performed during setup.

| Metric | Result |
|---|---:|
| Successful population creations | 20/20 |
| Successful checks | 62/62 |
| Population write average | 68.25 ms |
| Population write P95 | 90.02 ms |
| HTTP throughput, including setup requests | 41.24 req/s |
| Failed HTTP requests | 0% |
| Population audit creation entries | 20/20 |

The measured write latency includes the transactional audit operation. 

### Audit Query Analysis

EXPLAIN ANALYZE confirmed that PostgreSQL uses
IDX_audit_entity_entity_id when retrieving the audit
history of a population record.

- Retrieved rows: 5
- Planning time: 0.694 ms
- Execution time: 0.176 ms
- Sorting memory: 29 kB

The population and audit indexes were verified in
PostgreSQL. No additional index was introduced.

This measurement represents audit retrieval performance,
not isolated audit insertion latency. The write benchmark
includes both population creation and transactional audit
logging.

### Write Path and Audit Performance Diagnosis

Database-level insertion performance was examined using PostgreSQL EXPLAIN (ANALYZE, BUFFERS) inside a transaction that was rolled back after measurement.

| Operation | Execution Time |
|---|---:|
| Population record insertion | 9.502 ms |
| Audit log insertion | 1.271 ms |
| Village foreign key validation | 5.631 ms |
| Source foreign key validation | 0.598 ms |

The village foreign key validation accounted for the largest measured portion of the population insertion time. Audit insertion showed a relatively low execution time in this experiment.

The results do not establish audit logging as the primary write-path bottleneck. Therefore, transactional audit logging was preserved without unnecessary optimization.

Rollback verification confirmed that no experimental population records or audit entries remained in the database.

These measurements represent individual database operations in a local environment and do not include application processing, network latency or transaction commit time. Repeated measurements under sustained load would be required for stronger conclusions.

## 8. Reproduction

Read benchmark:

`docker run --rm --network host -v "$PWD/test/k6:/scripts:ro" grafana/k6 run /scripts/population-sources-smoke.js`

Write benchmark:

`docker run --rm --network host -e TEST_PASSWORD -v "$PWD/test/k6:/scripts:ro" grafana/k6 run /scripts/population-write.js`

The write benchmark requires a local editor test account and a password supplied through the environment.

Rollback tests:

`npx ts-node -r tsconfig-paths/register scripts/local-audit-rollback.ts`

## 9. API Documentation

Swagger provides interactive API documentation and machine-readable OpenAPI definitions.

The shared OpenAPI document can be regenerated using:

`npm run openapi:export`

All 11 Population and Sources endpoints were successfully
imported into the shared Apidog project. Seven endpoints
were created and four existing endpoints were updated.
The existing shared security scheme was preserved.

The expectedVersion field is currently documented as
number rather than integer and requires a documentation
consistency review.

All 11 Population and Sources endpoints were exported
successfully with request schemas, successful response
schemas, applicable HTTP error status codes, pagination
parameters and write-operation authentication requirements.

After the documentation changes, all 116 module tests
passed and the application build completed successfully.

The earlier full-project test run passed 305 out of 307
tests. Two Village module tests failed due to missing
dependency injection providers in their test setup.

## 10. Limitations and Future Improvements

- Population reading still retrieves all relevant records before application-level pagination.
- Alternative records increase response payload sizes for highly conflicting datasets.
- Population growth latency did not improve consistently after batch loading.
- Performance measurements represent short local benchmark runs, not production capacity.
- Source deletion requires a coordinated policy across dependent modules.
- Additional branch coverage and long-duration load testing would improve confidence.
- Repeated audit performance profiling under sustained
   load remains a potential improvement.
- Synthetic seed scripts bypass normal API verification and audit workflows and must remain restricted to test environments.

## 11. Conclusion

The Population and Sources modules provide historical demographic data management with source provenance, conflict resolution, verification, concurrency protection and transactional audit logging.

Testing demonstrated correct behavior across authorization, validation, record lifecycle management and rollback scenarios. Evidence-based batch loading reduced population retrieval latency while preserving the existing business rules.