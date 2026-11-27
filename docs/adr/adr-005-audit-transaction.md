# ADR 5: Audit Within Database Transaction

## Context
The Qaryati platform allows authorized users to create and modify village information. These changes must be recorded in audit logs to track who made each change, when it happened, and what data was changed. If a database update succeeds but the audit log fails, the system may lose important change history.


## Decision

We decided to record audit logs within the same database transaction as the original data modification. This ensures that both operations succeed or fail together, preventing changes from being saved without their corresponding audit records.


## Alternatives Considered

- **Database Triggers:** Automatic auditing, but harder to maintain and test.
- **Interceptors Only:** Easier to implement, but cannot guarantee transaction consistency.


## Consequences & Trade-offs

- **Pros:** Ensures data consistency and reliable audit history.
- **Cons:** Adds complexity and overhead to database transactions.
