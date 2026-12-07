# ADR 2: Modular Monolith with Selective Hexagonal Architecture

## Context

Qaryati is built by a five-person team within one academic term. The domain has
eleven modules with very different complexity: authentication and population
records carry real business rules and external integrations, while villages,
history, heritage and economy are mostly CRUD over PostgreSQL.

The course requires business rules to stay independent of infrastructure, but
applying full hexagonal architecture (domain entity, ORM entity, DTO and mapper
per concept) to every module would multiply boilerplate the team cannot review
in the available time.

## Decision

Build one deployable **modular monolith**: a single NestJS application composed
of modules with explicit boundaries, one database, and one transaction manager.

Inside the monolith, apply **two architecture styles under one documented rule**:

| Style                                                                                       | Modules                                                                                           | Rationale                                                                                                           |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Full hexagonal (`domain` / `application` / `infrastructure` / `presentation`)               | `auth`, `population`                                                                              | Real business rules, external providers, unit tests that must run without a database, providers that may be swapped |
| Clean layered (`controller` -> `service` -> repository interface -> TypeORM implementation) | `villages`, `sources`, `history`, `heritage`, `economy`, `users`, `audit`, `health` , `geocoding` | Mostly CRUD; a repository interface is enough to isolate infrastructure                                             |

Consistency rule: the table above is part of the architecture contract. A module
does not silently switch styles; changing a module's style requires a new ADR.

## Alternatives Considered

- **Microservices.** Gives independent deployment and per-service scaling, but
  adds service discovery, network failures, distributed transactions and
  observability work that a five-person team cannot staff or defend in one term.
- **Layered only, for every module.** Simplest to apply uniformly, but leaves
  business rules (population conflict resolution, refresh-token rotation)
  entangled with SQL and ORM details, and makes database-free unit tests harder.
- **Full hexagonal everywhere.** Maximally decoupled, at the cost of roughly
  three representations of every entity. For CRUD tables this is boilerplate
  without a matching gain in testability or replaceability.

## Consequences and Trade-offs

- One deployable keeps operations simple: one `docker compose up`, one migration
  runner, one transaction boundary per request.
- Module boundaries are enforced by imports and code ownership, not by the
  network. A careless cross-module import can bypass a boundary; CODEOWNERS
  review is the control.
- Splitting a module into a service later remains feasible because modules talk
  through ports/adapters or repository interfaces rather than through shared
  tables in application code.
- The two-style approach means contributors must know which style a module uses.
  The table above is the reference, and each module's folder layout shows it
  immediately.
- Where a module writes to another module's table (History updates
  `villages.history_overview`), the owning module's column is treated as part of
  the contract and the write is audited.
