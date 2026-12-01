# ERD: History & Heritage Modules

Owner: Member 4 (`src/modules/history`, `src/modules/heritage`).

```mermaid
erDiagram
    villages ||--o{ historical_events : has
    villages ||--o{ landmarks : has
    villages ||--o{ heritage_items : has

    sources ||--o{ historical_events : documents
    sources ||--o{ landmarks : documents
    sources ||--o{ heritage_items : documents
    sources ||--o{ villages : "documents overview"

    villages {
        uuid id PK
        text history_overview
        integer version
        timestamptz deleted_at
        uuid history_overview_source_id FK "nullable"
    }

    sources {
        uuid id PK
        varchar title
        integer reliability "1..5"
        timestamptz deleted_at
    }

    historical_events {
        uuid id PK
        uuid village_id FK
        varchar title
        text description
        integer event_year "negative = BCE"
        uuid source_id FK "NOT NULL"
        varchar status "pending|verified|rejected"
        integer version
        uuid created_by
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    landmarks {
        uuid id PK
        uuid village_id FK
        varchar name
        varchar category
        text description
        geography location "Point, 4326"
        uuid source_id FK "nullable"
        varchar status "pending|verified|rejected"
        integer version
        uuid created_by
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    heritage_items {
        uuid id PK
        uuid village_id FK
        varchar type "craft|food|practice"
        varchar name
        text description
        uuid source_id FK "nullable"
        integer version
        uuid created_by
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }
```

## Notes

- `villages.history_overview` is owned by the History module: the overview is a
  text field on the village aggregate, with an optional source reference in
  `villages.history_overview_source_id`, not a separate table. It is read and
  written through `HistoryService`.
- `sources` is a standalone provenance table. Every historical event must
  reference one; landmarks, heritage items and the village history overview may
  omit it.
- `heritage_items` deliberately has **no** `status` column: crafts, foods and
  practices are supporting content and are covered by the audit log instead of a
  review workflow.
- `location` uses `geography(Point, 4326)` so coordinates are written with
  `ST_MakePoint` and read back as `{ longitude, latitude }`.
- `version` on all three tables backs optimistic locking (see the migration
  `1795700000000-AddVersionToHistoryAndHeritage`). `villages.version` is reused
  for the overview update.

## Indexes

| Index                                                                | Purpose                              |
| -------------------------------------------------------------------- | ------------------------------------ |
| `idx_historical_events_village_year` on (`village_id`, `event_year`) | Paginated event timeline per village |
| `idx_landmarks_village_id` on (`village_id`)                         | Landmark lists per village           |
| `idx_heritage_items_village_id` on (`village_id`)                    | Heritage item lists per village      |
| `idx_villages_location_gist` (villages)                              | Shared spatial queries               |

## Ordering used by paginated reads

Each list query ends with a deterministic tiebreaker so `page`/`size` windows do
not overlap or skip rows:

| Resource          | `ORDER BY`                          |
| ----------------- | ----------------------------------- |
| historical events | `event_year ASC NULLS LAST, id ASC` |
| landmarks         | `name ASC, id ASC`                  |
| heritage items    | `type ASC, name ASC, id ASC`        |
