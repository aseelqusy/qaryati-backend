# ERD: Villages, Lookups, Names & Relations Module

```mermaid
erDiagram
    governorates ||--o{ municipalities : "has (RESTRICT)"
    governorates ||--o{ villages : "contains (SET NULL)"
    municipalities ||--o{ villages : "contains (SET NULL)"
    villages ||--o{ village_names : "has (CASCADE)"
    villages ||--o{ village_relations : "source_of (CASCADE)"
    villages ||--o{ village_relations : "target_of (CASCADE)"

    governorates {
        uuid id PK
        varchar name_ar UK
        varchar name_en UK
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at "nullable, soft delete"
        uuid created_by "nullable"
    }

    municipalities {
        uuid id PK
        uuid governorate_id FK
        varchar name_ar
        varchar name_en
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at "nullable, soft delete"
        uuid created_by "nullable"
    }

    villages {
        uuid id PK
        varchar name_ar
        varchar name_en
        varchar normalized_name "Arabic-normalized for pg_trgm"
        uuid governorate_id FK "nullable"
        uuid municipality_id FK "nullable"
        geography location "Point, SRID 4326, nullable"
        int elevation_m "nullable"
        decimal area_km2 "10,2, nullable"
        text history_overview "nullable"
        uuid history_overview_source_id "nullable"
        int version "optimistic lock, default 1"
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at "nullable, soft delete"
        uuid created_by "nullable"
    }

    village_names {
        uuid id PK
        uuid village_id FK
        varchar name "max 255"
        enum name_type "alternative, transliteration, former, historical"
        varchar language "max 10, nullable"
        text notes "nullable"
        uuid source_id "nullable"
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at "nullable, soft delete"
        uuid created_by "nullable"
    }

    village_relations {
        uuid id PK
        uuid village_id FK
        uuid related_village_id FK
        enum relation_type "neighbor, nearby_city"
        double_precision distance_km "nullable"
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at "nullable, soft delete"
        uuid created_by "nullable"
    }