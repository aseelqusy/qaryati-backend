# ADR-004: Geocoding Provider Abstraction

## Context
Qaryati needs coordinates for villages that do not have location data. Using an external geocoding service directly would make the system harder to maintain and replace. External services may also experience network failures, timeouts, and rate limits.

## Decision
We chose Nominatim (OpenStreetMap) as the geocoding provider.

The integration uses Provider Abstraction:
- `GeocodingProvider` defines the application-facing interface.
- `NominatimProvider` handles external API communication.
- `GEOCODING_PROVIDER` is used for dependency injection.
- `GeoResult` provides an internal response model.

The integration includes:
- 5-second HTTP timeout.
- Up to two retries for eligible failures.
- Retry handling for network errors, timeouts, HTTP 5xx on GET, and HTTP 429.
- `Retry-After` support and exponential backoff.
- No retries for standard HTTP 4xx errors.
- One-second minimum interval between requests.
- Redis caching: 24 hours for successful results and 5 minutes for empty results.
- Existing village coordinates are preserved; new coordinates are saved only when location data is missing.

## Alternatives Considered
- Direct Nominatim integration: simpler but creates tight coupling.
- Multiple providers: adds unnecessary complexity.
- No retries or caching: increases failures and repeated external requests.

## Consequences and Trade-offs
This approach improves maintainability, testability, and provider flexibility. However, it adds caching, retry, and rate-limiting complexity and introduces a Redis dependency.

## Validation
Unit tests cover:
- Successful and missing results.
- Invalid coordinates and Arabic names.
- Network errors and timeout retries.
- HTTP 429, 500, and 400 responses.
- Caching and rate limiting.
