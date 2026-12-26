# Persistence And Transport — Round 1

Date: 2026-12-26. Evidence: first-party documentation or primary research; no local execution or performance tests. Strength/limitation/fit are analytical assessments, not vendor claims. Priority is research relevance, not quality rank.

## Drizzle

- **Method:** TS database definitions, schema migration workflows, database-first or code-first modes.
- **Strengths:** Supports migration planning and existing user familiarity.
- **Limitations/trade-offs to validate:** Database constraints independent of transport contract; dialect and driver variation.
- **Application to our build:** Retain DB-specific adapter; propose/review migration, never auto-apply live.
- **Scope:** Project A+B; High priority.
- **Primary source:** https://orm.drizzle.team/docs/migrations
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Prisma

- **Method:** Typed data layer with queries and migration workflow.
- **Strengths:** Alternative canonical DB mapping architecture, candidate baseline.
- **Limitations/trade-offs to validate:** Different schema conventions and deployment assumptions; test version-specific implementation costs.
- **Application to our build:** Compare same database operations and constraints; defer replacement.
- **Scope:** Project B; Medium priority.
- **Primary source:** https://www.prisma.io/docs/orm
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Kysely

- **Method:** Typed SQL query builder.
- **Strengths:** Narrower scope than ORM offers useful alternative for composition.
- **Limitations/trade-offs to validate:** Does not remove need for database schema, migrations or auth.
- **Application to our build:** Use as narrower candidate for same SQL workload; preserve SQL-specific escape hatch.
- **Scope:** Project B; Medium priority.
- **Primary source:** https://www.kysely.dev/docs/intro
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## tRPC

- **Method:** Uses TypeScript inference for end-to-end API types without code generation.
- **Strengths:** Direct precedent for reducing duplicate type artifacts in all-TS stacks.
- **Limitations/trade-offs to validate:** TS coupling; static typing isn't runtime validation or protocol compatibility.
- **Application to our build:** Consider TS adapter; compare cross-language requirement separately.
- **Scope:** Project B; High priority.
- **Primary source:** https://trpc.io/docs
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## OpenAPI

- **Method:** Language-neutral HTTP service description standard.
- **Strengths:** Interoperability and documentation without source-language coupling.
- **Limitations/trade-offs to validate:** Describes interfaces; implementation, auth and behavior still need verification.
- **Application to our build:** Generate transport projection; pin specification version and dialect carefully.
- **Scope:** Project A+B; High priority.
- **Primary source:** https://spec.openapis.org/oas/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## gRPC

- **Method:** RPC methods and typed payloads, typically Protocol Buffers.
- **Strengths:** Different wire and streaming semantics; useful polyglot baseline.
- **Limitations/trade-offs to validate:** Not interchangeable with browser HTTP JSON or all other transports.
- **Application to our build:** Offer specialized adapter if justified; don't universalize wire behavior.
- **Scope:** Project B; Medium priority.
- **Primary source:** https://grpc.io/docs/what-is-grpc/core-concepts/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## GraphQL

- **Method:** Typed queryable service schema and client-selected fields.
- **Strengths:** Explains why GraphQL is more than runtime boundary checks.
- **Limitations/trade-offs to validate:** Requires query execution/resolution and security policy; not replaced merely by JSON validation.
- **Application to our build:** Use REST/RPC for first reference if adequate; GraphQL optional specialized interface.
- **Scope:** Project B; Medium priority.
- **Primary source:** https://graphql.org/learn/schema/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.
