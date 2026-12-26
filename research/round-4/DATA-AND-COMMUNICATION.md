# Data, transport, queries and persistence

## Separate boundary contract responsibilities
Transport bytes → content/size/decode → input shape → semantic validation → authentication/authorization (order may vary to minimize exposure; auth may precede parsing) → domain/business invariants → parameterized persistence/transaction → explicit public projection → output validation where needed → consumer caching and presentation. Do not treat successful validation at edge as authorization or proof of trusted backend. Every independent trust crossing should validate appropriate untrusted data; same-schema checks may be redundant only within a demonstrably trusted, immutable boundary. No direct client DB credentials.

### HTTP / RPC / GraphQL comparison
| Option | Distinct responsibilities | Where fits |
|---|---|---|
| HTTP JSON + Fetch | native request/response, status and representation ([R4-024](https://www.rfc-editor.org/rfc/rfc9110.html)) | simple typed CRUD/retrieval with few moving parts |
| OpenAPI 3.1 ([R4-009](https://spec.openapis.org/oas/v3.1.0.html)) | operations, status codes, media, parameter and schema description | interoperable public API, generated clients, documentation |
| GraphQL ([R4-010](https://spec.graphql.org/October2021/)/[R4-043](https://graphql.org/learn/authorization/)) | client-selected fields, typed operation validation, execution/resolvers | rich relationship retrieval, clients requesting varying shapes |
| GraphQL Codegen ([R4-033](https://the-guild.dev/graphql/codegen/docs/getting-started/installation)) | derive types/operations via plugins | GraphQL projects; build-time artifact not runtime validator |
| tRPC ([R4-035](https://trpc.io/docs)) | TS inference between client/server | tightly coupled TS deployments; runtime boundaries still need checks |
| Protobuf ([R4-011](https://protobuf.dev/programming-guides/proto3/)) | wire encoding and field-based compatibility | compact typed RPC/messages, not JSON equivalent |
| TanStack Query ([R4-042](https://tanstack.com/query/latest/docs/framework/preact/guides/query-invalidation)) | caching, invalidation and refetch lifecycle | rich client state; not a transport protocol or schema validator |

Recommendation: simple HTTP JSON operation + explicit schema projection for first full-stack reference, not a blanket replacement for GraphQL. If the workload requires query language, client-selected relational data or cache semantics, retain or evaluate the appropriate tool. No universal query engine; native driver/ORM interfaces remain specialized. RFC9457 problem details [R4-025](https://www.rfc-editor.org/rfc/rfc9457.html) is a useful error envelope precedent; don't expose internal stack traces, PII, raw SQL, or credentials. OWASP [R4-039](https://api-security.owasp.org/editions/2023/en/0xa3-broken-object-property-level-authorization/)/[R4-040](https://devguide.owasp.org/en/04-design/02-web-app-checklist/05-validate-inputs/)/[R4-041](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html) support property authorization, validation and parameterization; no security assurance from fixtures.

## Database mapping
Logical contract can describe fields and bounds, but database must enforce appropriate persistence invariants: primary/foreign keys, uniqueness, indexes, constraints, referential actions, transaction isolation, concurrency, migrations, defaults, backfills and storage-specific semantics. SQLite STRICT ([R4-027](https://www3.sqlite.org/stricttables.html)) can still coerce compatible values; foreign key enforcement per connection must be explicit ([R4-028](https://sqlite.org/foreignkeys.html)). PostgreSQL constraints [R4-029](https://www.postgresql.org/docs/current/ddl-constraints.html) and transaction characteristics [R4-031](https://www.postgresql.org/docs/current/sql-set-transaction.html) are distinct from JSON semantics. SQL check conditions and NULL behavior require separate tests. SQL identifier generation should be controlled/allowlisted; dynamic data via bound parameters.

| Logical type | Candidate SQLite | Candidate PostgreSQL | Caveat |
|---|---|---|---|
| safe integer | INTEGER + explicit range | bigint + explicit range | exact JSON/JS numeric boundary |
| decimal string / minor units | TEXT or INTEGER per policy | numeric or bigint | precision/scale/currency modeling, no silent coercion |
| string | TEXT + CHECK if needed | text + check | Unicode length/collation vary |
| boolean | INTEGER + CHECK 0/1 | boolean | mapping explicit |
| nullable vs missing | NULL, no missing column in ordinary row | same | patch vs entity projection differs |
| array/object | JSON storage or normalized tables | jsonb or normalized tables | relational semantics, query/index behavior differ |
| references | FK | FK | not a generic JSON Schema $ref; different concepts |

No automatic DB conversion just from shape. Use separate persistence mapping metadata (key, relation, unique, index, physical naming, null/default strategy, backfill) reviewed with database choice. Keep request/response/private projections explicit.

## Migration workflow
Drizzle generate [R4-032](https://orm.drizzle.team/docs/drizzle-kit-generate) creates migration SQL from snapshots; push [R4-015](https://orm.drizzle.team/docs/drizzle-kit-push) changes DB directly. Prisma migrate dev/prod [R4-016](https://www.prisma.io/docs/orm/v6/prisma-migrate/workflows/development-and-production) separates environments and shadow checks; Liquibase checksum [R4-049](https://docs.liquibase.com/oss/user-guide-4-33/what-is-a-changeset-checksum) tracks executed changes. SQLite ALTER TABLE [R4-030](https://sqlite.org/lang_altertable.html) has dialect-specific constraints. Pattern: generate reviewable plan from pinned baseline, introspect target read-only, show SQL/destructive/backfill/lock/data impact, test on disposable representative copy, validate result and recovery plan, require explicit approved target and exact proposal hash, separately execute via native migration tooling; record migration history and verification. Never auto-push, auto-reset, drop, migrate on lifecycle promotion, or assume transactional rollback across dialects/DDL. Approval of contract does not authorize DB execution.

## Local evidence
SQLite in-memory: four rejected inserts (duplicate unique name, invalid foreign key, length and enum constraint); valid JSON-shaped record with duplicate name can fail persistence. Public projection explicitly selects id/name/status, excludes internal and owner fields; ownership predicate separate. One ADD COLUMN rolled back and data preserved in fixture only. No live or external database touched. Node local HTTP fixture tested nine cases including valid, unauthorized valid shape, malformed JSON, body length, content type, extra fields, not-found. Fake identity, no real auth or general hardening. Body drains request and bounds retained bytes only; no timeout/rate limit, duplicate-key detection, UTF-8 strict decoding or general production transport controls. No network beyond localhost. Test does not establish security or performance.

## Reference workload proposal for Project B
Same fake records, same input/output behavior, identical cases before benchmark; baseline existing validator + TS + HTTP + SQLite adapter, candidate shared contract + compiled validator + generated types + same transport/DB, then project-specific cache if necessary. Change one axis at a time; benchmark parse, validation, auth (fake fixture), DB/query, serialization, network and client separately; measure end-to-end too. Test rejected data and authorization independent from speed. No mandatory paid service.
