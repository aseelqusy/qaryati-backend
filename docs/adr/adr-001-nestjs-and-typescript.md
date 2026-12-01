# ADR 1 — NestJS and TypeScript for the Qaryati API

## Context

Qaryati is a backend API maintained by a five-person team. The team needs
a consistent way to organize features, validate HTTP input, integrate
with PostgreSQL, and test business rules independently of HTTP and
database details.

## Decision

Use NestJS with TypeScript. Organize features as NestJS modules, expose
HTTP routes through controllers, and use dependency injection to wire
services, repositories, and adapters. Use DTO validation at the HTTP
boundary and TypeORM migrations to track database schema changes.

## Alternatives Considered

- **Spring Boot with Java.** Provides mature dependency injection,
  validation, and database tooling. It would require adopting the Java
  build and runtime stack for this project.
- **Django or FastAPI with Python.** Django provides an integrated
  application stack, while FastAPI provides type-driven request
  validation. Either would require a Python-based implementation and
  different conventions for module boundaries and dependency wiring.

## Consequences and Trade-offs

NestJS provides shared conventions for routing, dependency injection,
and testing. TypeScript helps catch interface mismatches during the
build. The team still needs runtime validation for incoming JSON and
database constraints for persisted data. NestJS decorators and module
registration add configuration that maintainers need to understand.

NestJS guards give the team a consistent place to enforce authentication
and role-based authorization, while validation pipes check incoming data
at the HTTP boundary. The API can scale horizontally if instances remain
stateless and share PostgreSQL, although database capacity and indexing
still limit throughput. Shared module conventions and dependency injection
also reduce setup work across features and make it easier for team members
to review and test each other's code.