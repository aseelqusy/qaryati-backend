# ADR 6: Spatial Database Choice (PostGIS Geography vs Numeric Columns)

## Context
The "Qaryati" platform requires querying nearby villages and calculating geographical distances between locations.

## Decision
We decided to use PostGIS with the `geography(Point, 4326)` column type instead of plain numeric `latitude` and `longitude` columns.

## Alternatives Considered
- Storing `latitude` and `longitude` as simple float/decimal columns and computing distances in Node.js using the Haversine formula.

## Consequences & Trade-offs
- **Pros:** Substantially faster spatial queries (`ST_DWithin`) utilizing GIST spatial indexing. Computation is offloaded directly to the database layer.
- **Cons:** Requires enabling the `postgis` extension on PostgreSQL during initial environment setup.