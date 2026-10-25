# ERD: Economy Module

```mermaid
erDiagram
    villages ||--o{ economic_activities : has
    villages ||--o{ facilities : has

    villages {
        uuid id PK
        string name_ar
    }
    economic_activities {
        uuid id PK
        uuid village_id FK
        enum type "crop, craft, industry"
        string name
        text description
        timestamp created_at
        timestamp updated_at
        uuid created_by
        timestamp deleted_at
    }
    facilities {
        uuid id PK
        uuid village_id FK
        enum type "school, clinic, library, park, sports, community_center"
        string name
        timestamp created_at
        timestamp updated_at
        uuid created_by
        timestamp deleted_at
    }
```