# ADR-004: Geocoding Provider Abstraction

## Status

Accepted

## Context

Qaryati needs coordinates for Palestinian villages. Some villages do not have coordinates stored in the database. In cases, the system must use an external geocoding service to get the location data.

If the application were to connect to the external service, it would become harder to maintain and replace the geocoding provider later. External services can also fail due to network problems, timeouts, rate limits or being down.

The integration must hide the details of the provider, handle failures, follow rate limits and avoid sending too many requests.

## Decision

We choose Nominatim (OpenStreetMap) as the geocoding provider.

The integration uses a Provider Abstraction pattern:

- Define a `GeocodingProvider` interface that the application uses.

- Implement `NominatimProvider` to handle communication with Nominatim.

- Use the `GEOCODING_PROVIDER` injection token to inject the provider.

- Return a custom `GeoResult` model of exposing raw response data.

- Keep all HTTP settings and response parsing inside the `NominatimProvider` class.

The integration follows these rules:

- Set an HTTP timeout of 5 seconds.

- Allow up to two retries.

- Retry on network errors and timeouts.

- Retry HTTP 5xx errors for GET requests.

- Retry HTTP 429 ( Many Requests) responses.

- Respect the `Retry-After` header when provided.

- Use exponential backoff between retries.

- Do not retry standard HTTP 4xx errors.

- Serialize requests so there is at least one second between consecutive calls.

- Cache successful results in Redis for 24 hours.

- Cache empty results (no match) for 5 minutes.

When searching for a village, the system first tries its name. If that fails, it uses the name.

Existing coordinates are kept as they are. New coordinates are saved only if the village currently has no location data.

## Alternatives Considered

### Direct Provider Integration

Calling Nominatim directly from application services would be simpler at first.. It would tie the application logic to Nominatim’s details, making future changes harder.

### Multiple Geocoding Providers

Adding support for than one provider would increase complexity in configuration and integration.

### No Retry Strategy

Not retrying on failures would make the system less reliable and more prone to errors.

### No Caching

Sending every request to Nominatim without caching would increase the number of calls and slow down the system.

## Consequences and Trade-offs

The chosen approach improves separation of concerns, makes the code easier to maintain and supports testing.

Using Redis caching reduces the number of requests. The logic and rate limiting help the system work better under service restrictions or temporary issues.

The provider can be replaced with effect on the application because the service depends on an abstraction, not on Nominatim directly.

However, this approach adds configuration, caching behavior, retry delays and a dependency on Redis.

With retry logic, external requests may still fail if all retries are exhausted.

## Validation

The implementation is tested with unit tests for the provider, service and controller.

The tests cover:

- Successful geocoding

- Missing results

- Invalid coordinates

- Arabic location names

- Network errors

- Timeout retries

- HTTP 429 handling

- HTTP 500 retries

- HTTP 400 behavior

- Caching

- Rate limiting

The geocoding test suite runs 31 tests across three test suites and passes all.

The TypeScript build completes successfully. The scoped Oxlint check finds zero warnings and zero errors.
