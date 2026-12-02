# ADR 6: Spatial Database Choice — PostGIS Geography vs. Numeric Lat/Lng + Haversine

- **Status:** Accepted
- **Owner:** Member 2 (Villages Core)
- **Applies To:** `villages` table (`location` column) and `GET /api/v1/villages/nearby`

## Context

The Qaryati platform serves geographic discovery for Palestinian villages, including radius queries (`GET /api/v1/villages/nearby?lat=&lng=&radiusKm=&limit=`) sorted by distance from an arbitrary coordinate pair. The dataset is benchmarked at +5,000 villages (`5,037` rows in the bulk seed) and must sustain high read concurrency with low p95 latency while returning accurate real-world distances in meters/kilometers.

Storing coordinates requires choosing between native spatial indexing in PostgreSQL/PostGIS or plain numeric latitude/longitude columns with application-level or ad-hoc SQL distance calculations.

## Decision

We chose **PostGIS** with the `geography(Point, 4326)` column type (`location`) indexed via a **GiST** spatial index (`idx_villages_location_gist`).

- **Radius filtering & sorting:** Executed directly in PostgreSQL using parameterized native SQL with `ST_DWithin(village.location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, $3, false)` and `ST_Distance(..., false)`.
- **Spherical calculation (`use_spheroid = false`):** Uses the fast spherical model (accuracy within ~0.5% over village-scale radii of 0.1–100 km) rather than full WGS84 spheroid math, cutting CPU cost per candidate row.
- **Projection:** Selected as raw GeoJSON (`ST_AsGeoJSON(village.location)::json`) alongside computed `distanceKm` to avoid TypeORM entity hydration overhead on spatial reads.

## Alternatives Considered

### 1. Plain `latitude` / `longitude` Numeric Columns + Haversine in Node.js
- **Approach:** Store `lat` and `lng` as `DOUBLE PRECISION` or `DECIMAL`, fetch candidate rows into Node.js, and compute great-circle distances using the Haversine formula.
- **Why rejected:** Cannot natively index spherical radius queries. Fetching all 5,000+ rows on every request wastes memory, network I/O, and Node.js event-loop CPU, degrading sharply under concurrent load.

### 2. Plain `latitude` / `longitude` + SQL Bounding Box + SQL Haversine
- **Approach:** Pre-filter with a latitude/longitude range (`BETWEEN`) using B-tree indexes, then apply a raw trigonometric Haversine formula in SQL.
- **Why rejected:** Requires manual degree-to-kilometer bounding-box math, introduces edge-case bugs near meridians/poles, produces brittle SQL, and does not extend cleanly to future spatial features (e.g., governorate polygons, containment checks, or spatial joins).

### 3. PostGIS `geometry(Point, 4326)` Instead of `geography(Point, 4326)`
- **Approach:** Use planar `geometry` coordinates in SRID 4326.
- **Why rejected:** `geometry(4326)` computes distances in degrees rather than meters, forcing manual projection conversions (e.g., EPSG:3857 or UTM) for accurate kilometer radii. `geography(4326)` handles meter-based distances natively.

## Consequences & Trade-offs

### Pros
- **Index-backed spatial pruning:** `EXPLAIN ANALYZE` on `5,037` villages confirms PostgreSQL uses `idx_villages_location_gist` (GiST) to narrow 5,037 rows to 322 spatial candidates in `~1.57 ms` before exact distance filtering and sorting.
- **Database-level offloading:** Keeps distance filtering, sorting, and `LIMIT` inside PostgreSQL, returning only the requested top-N rows to NestJS.
- **Extensibility:** Unlocks future geospatial queries (polygon containment, administrative boundaries, GeoJSON exports) without schema redesign.

### Cons & Mitigations
- **Infrastructure dependency:** Requires the `postgis/postgis` Docker image and `CREATE EXTENSION IF NOT EXISTS postgis;` in migrations. *Mitigation:* Standardized in `docker-compose.yml` and initial migration scripts so local and CI environments stay identical.
- **ORM friction:** TypeORM has limited query-builder ergonomics for PostGIS `geography` operations. *Mitigation:* Encapsulated all spatial queries inside parameterized native SQL in the Villages repository/service layer (`ST_DWithin`, `ST_Distance`, `ST_AsGeoJSON`), keeping controllers and domain logic clean.
- **CPU cost under extreme read concurrency:** Repeated identical `ST_DWithin` calls still execute spatial math on every request. *Mitigation:* Paired PostGIS with Redis cache-aside (`60s` TTL + namespace-version invalidation on writes), cutting PostgreSQL cumulative query time by 99.5% under k6 load and stress benchmarks.