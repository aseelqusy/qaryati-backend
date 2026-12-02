
# Qaryati Project Report

Combined report. Each member writes their own module section; this page is the
index the team merges into during the week 6 session.

## Module sections

| Section                               | Owner        | File                                       | Status      |
| ------------------------------------- | ------------ | ------------------------------------------ | ----------- |
| Authentication, users and audit       | Member 1     | `security.md`                              | pending     |
| **Villages, names, relations and search** | **Member 2** | [villages.md](villages.md)                 | **written** |
| Population records and sources        | Member 3     | `population.md`                            | pending     |
| **History and Heritage**              | **Member 4** | [history-heritage.md](history-heritage.md) | **written** |
| Geocoding, economy and health         | Member 5     | `integration.md`                           | pending     |

## Cross-cutting sections

| Section                                                             | Owner                   | Status                                                                                                                             |
| ------------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Architecture diagram and module map                                 | Team                    | pending                                                                                                                            |
| ERD collection                                                      | Each member             | partially written (`docs/erd/`)                                                                                                    |
| API conventions and error format                                    | Team                    | pending                                                                                                                            |
| Performance report (baseline, bottleneck, optimisation, re-measure) | Members 2, 3 and 5 lead | Member 2 section written in [villages.md](villages.md#4-read-path-performance-report) |
| ADR index | Each member | 6 ADRs (`adr-001`, `adr-002`, `adr-005`, [`006-postgis-vs-lat-lng.md`](../adr/006-postgis-vs-lat-lng.md)) |                                                                                                                            |
| Security decisions                                                  | Member 1                | pending                                                                                                                            |
| ADR index                                                           | Each member             | 6 ADRs, 2 written for this delivery (`adr-001`, `adr-002`)                                                                         |
| Running instructions                                                | Member 5                | pending                                                                                                                            |
| Apidog project link                                                 | Member 4                | OpenAPI imported into [Qaryati API](https://app.apidog.com/project/1423043). History & Heritage endpoints verified in the project. |

## Notes for the merge

- Each module section should follow the same shape: scope, endpoints, data model,
  decisions, tests, known gaps.
- Keep the performance numbers in one place. The k6 file in this repository is a
  smoke scenario (1 VU); load and stress results have to come from the team run
  on the +5,000-village seed.
- Link, do not duplicate: the ERDs live in `docs/erd/`, the ADRs in `docs/adr/`
  and the OpenAPI document in `docs/api/openapi.json`.
