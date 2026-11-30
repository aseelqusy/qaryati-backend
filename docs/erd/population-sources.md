# Population & Sources ERD

Owner: Member 3

## Entity Relationship Diagram

```mermaid
erDiagram
    VILLAGES ||--o{ POPULATION_RECORDS : has
    SOURCES ||--o{ POPULATION_RECORDS : provides

    VILLAGES {
        uuid id PK
        varchar name_ar
        varchar name_en
    }

    SOURCES {
        uuid id PK
        varchar title
        varchar author
        varchar publisher
        integer year
        text url
        varchar source_type
        integer reliability
        uuid created_by
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    POPULATION_RECORDS {
        uuid id PK
        uuid village_id FK
        uuid source_id FK
        integer value
        integer reference_year
        varchar status
        text rejection_reason
        integer version
        uuid verified_by
        uuid created_by
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }
```

## Relationships

- A village can have multiple historical population records.
- A source can support multiple population records.
- Each population record requires one village and one source.
- Sources are shared with other modules.
- Physical deletion of referenced villages and sources is restricted.

## Constraints

- Population value must be greater than zero.
- Reference year must be at least 1800.
- Application validation prevents future reference years.
- Source reliability must be between 1 and 5.
- Status must be pending, verified, or rejected.
- Rejected records require a non-empty rejection reason.
- Active records must have a unique combination of
  village_id, reference_year and source_id.

## Indexes

- idx_population_village_year:
  (village_id, reference_year).
- uq_population_village_year_source:
  Partial unique index on
  (village_id, reference_year, source_id)
  where deleted_at IS NULL.

## Consistency

- Optimistic locking uses the version column.
- Population deletion is logical using deleted_at.
- Successful API mutations are recorded in audit_logs
  within the same database transaction.
- Source deletion is not exposed through the API,
  pending agreement on shared-source lifecycle rules.