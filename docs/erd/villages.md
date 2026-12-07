# Villages Module — Entity Relationship Diagram

## Overview

The Villages module manages Palestinian villages, governorates,
municipalities, alternative village names, and relationships between villages.

The database uses PostgreSQL with PostGIS for geographic data
and spatial queries.

## Entity Relationship Diagram

```mermaid
erDiagram
    GOVERNORATES ||--o{ MUNICIPALITIES : contains
    GOVERNORATES o|--o{ VILLAGES : includes
    MUNICIPALITIES o|--o{ VILLAGES : includes
    VILLAGES ||--o{ VILLAGE_NAMES : has
    VILLAGES ||--o{ VILLAGE_RELATIONS : originates
    VILLAGES ||--o{ VILLAGE_RELATIONS : references

    GOVERNORATES {
        uuid id PK
        varchar name_ar UK
        varchar name_en UK
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
        uuid created_by
    }

    MUNICIPALITIES {
        uuid id PK
        uuid governorate_id FK
        varchar name_ar
        varchar name_en
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
        uuid created_by
    }

    VILLAGES {
        uuid id PK
        varchar name_ar
        varchar name_en
        varchar normalized_name
        uuid governorate_id FK
        uuid municipality_id FK
        geography location "Point, SRID 4326"
        int elevation_m
        decimal area_km2 "Precision 10, Scale 2"
        text history_overview
        uuid history_overview_source_id
        int version
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
        uuid created_by
    }

    VILLAGE_NAMES {
        uuid id PK
        uuid village_id FK
        varchar name
        enum name_type
        varchar language
        text notes
        uuid source_id
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
        uuid created_by
    }

    VILLAGE_RELATIONS {
        uuid id PK
        uuid village_id FK
        uuid related_village_id FK
        enum relation_type
        double_precision distance_km
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
        uuid created_by
    }
```

## Relationships

| Parent       | Child                     | Relationship         | On Delete |
| ------------ | ------------------------- | -------------------- | --------- |
| Governorate  | Municipality              | One-to-many          | RESTRICT  |
| Governorate  | Village                   | Optional one-to-many | SET NULL  |
| Municipality | Village                   | Optional one-to-many | SET NULL  |
| Village      | Village Name              | One-to-many          | CASCADE   |
| Village      | Village Relation (origin) | One-to-many          | CASCADE   |
| Village      | Village Relation (target) | One-to-many          | CASCADE   |

A village may exist without an assigned governorate or municipality.

Village relations represent a self-referencing association between
villages through the `village_relations` table.

## Enumerations

### Village Name Type

- `alternative`
- `transliteration`
- `former`
- `historical`

### Village Relation Type

- `neighbor`
- `nearby_city`

## Database Design Features

- UUID primary keys for all entities.
- Shared creation, update, deletion, and creator metadata through `BaseEntity`.
- Soft deletion using `deleted_at`.
- PostGIS geography Point with SRID 4326 for village locations.
- Spatial indexing for geographic queries.
- Indexes on normalized village names and governorate IDs.
- Optimistic concurrency support through the village version column.
- Optional source identifiers for alternative names and historical overviews.

## Indexes

| Index                          | Column          | Purpose               |
| ------------------------------ | --------------- | --------------------- |
| `idx_villages_normalized_name` | normalized_name | Name lookup           |
| `idx_villages_governorate_id`  | governorate_id  | Governorate filtering |
| `idx_villages_location_gist`   | location        | Spatial queries       |

## Related Documentation

- [Villages Module Report](../report/villages.md)
- [Population and Sources ERD](population-sources.md)
- [Economy ERD](economy.md)
- [History and Heritage ERD](history-heritage.md)
- [ADR-006: PostGIS vs Latitude and Longitude](../adr/006-postgis-vs-lat-lng.md)
