 # ADR-003: Population Sources and Conflict Resolution

 ## Status

Accepted

 ## Context

Population information about Palestinian villages may originate from different historical and statistical sources. Multiple sources may provide different population values for the same village and reference year.

Overwriting existing records would result in information loss and reduce data traceability. The system must preserve conflicting information while presenting a reliable primary population value.

## Decision

We use a dedicated Sources module and historical population records linked through source identifiers.

Each population record includes a population value, reference year, source, verification status, and version.

The conflict resolution strategy follows these rules:

- Preserve conflicting records rather than overwrite them.
- Select verified records as primary candidates.
- Prefer sources with higher reliability.
- Prefer the most recently updated record when reliability is equal.
- Use the record identifier as a deterministic final tie-breaker.
- Return alternative records alongside the primary value.
- Hide unverified records from public users.
- Return verified records to pending status when their data is modified.
- Use optimistic locking to prevent lost updates.
- Record successful modifications through transactional audit logging.

## Alternatives Considered

### Single Population Value

Simpler implementation, but historical information and conflicting evidence would be lost.

### Text-Based Source References

Reduces database relationships but introduces duplication and makes source reliability difficult to maintain consistently.

### Latest Record Always Wins

Easy to implement but ignores source reliability and verification status.

## Consequences and Trade-offs

The selected approach improves provenance, consistency, transparency, and accountability.

However, it introduces additional database relationships, conflict resolution logic, and verification requirements.

Batch loading of source reliability information reduces database round trips during population history retrieval.

Source deletion requires a coordinated policy because sources are shared across multiple modules.

## Validation

The implementation is supported by unit tests, HTTP API tests, database rollback tests, authorization checks, and k6 performance measurements.