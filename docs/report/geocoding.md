Geocoding Module
Overview
The Geocoding module converts a place name into geographic coordinates
and can save coordinates for a village. It uses Nominatim as its
external provider, with provider-specific communication handled behind
the geocoding service/provider boundary.
API Endpoints
Base path: /api/v1
  Method            Endpoint                               Access            Purpose
  GET               /geocoding/search?query={location}   Public            Searches for a
location by name.
POST              /geocoding/villages/{villageId}      Editor, Verifier, Geocodes a
Admin             village and saves
its coordinates.
The POST endpoint requires a valid JWT, an authorized role, and a UUID
village ID. Coordinates are saved only when the village does not already
have a location.
Provider and Reliability
- Nominatim is the external geocoding provider.
- Provider requests are retried for transient failures.
- The service caches lookup results to reduce repeated external
  requests.
- If a lookup using the village's English name returns no result, the
  service can retry using its Arabic name.
- Provider failures and missing results are logged.
A successful search response includes the query, latitude, longitude,
display name, result type, category, and OpenStreetMap attribution.
Verification
- Geocoding tests: 3 suites passed, 31 tests passed.
- Tests cover the provider, controller, and service, including
  retry/error scenarios and cache behavior.
- A Docker-based search for نابلس returned HTTP 200 with
  coordinates and OpenStreetMap attribution.
- The generated OpenAPI documentation includes the Geocoding routes.
Attribution
Geocoding results are provided by Nominatim and include attribution to
© OpenStreetMap contributors.