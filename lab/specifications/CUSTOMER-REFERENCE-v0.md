# Customer application — independent reference workload v0

Status: first workload specification and narrow fixture oracle; not built React reference. Approved starting domain, stack and lab approach; behavior refinements may be reviewed before reference freeze.

## Shared domain
Synthetic customer records: opaque string id, name, status (active/pending/inactive), optional note string or null. No personal records. First contract fixture is a closed output shape, not SQL schema and not implicitly write input. Required fields id/name/status; optional note missing distinct from null; no coercion, defaults or unknown fields. Lengths count Unicode code points (JSON Schema semantics). No formats, regex, relational rules, remote refs or arbitrary child schemas. Standard JSON Schema 2020-12 reference dialect; this fixture does not finalize portable subset ADR-0016. Parser duplicate-key and raw number checks separate.

## Planned application operations
| ID | Operation | Expected behavior | Initial milestone |
|---|---|---|---|
| C01 | Get by id | permitted known record returns public output; absent not found; unauthorized denied | retrieval |
| C02 | List | deterministic sort/id tiebreak; page bounds; explicit status filter; public output only | retrieval |
| C03 | Create | validate separate input; assign id server side; DB unique constraints | later mutation |
| C04 | Update | missing means unchanged, explicit null permitted only for note; resource auth | later mutation |
| C05 | Delete | explicit confirmation UI and authorized operation; not soft/hard semantics assumed until spec | later mutation |
| C06 | Contract drift | unexpected response fails validation, no automatic schema rewrite | retrieval |
| C07 | Mock and external API | same client API with local fixture or isolated remote test; server modification unnecessary | standalone consumer |
| C08 | Cache/refetch | key includes operation, params and identity scope; abort support; invalidate explicit mutations | later state variant |

HTTP vs GraphQL comparisons must match workload output, authorization, selection shape, request error categories and relevant network semantics; do not claim equivalence to full GraphQL execution. Authentication and DB integrity independent of validation. Native query logic and actual database remain authoritative. Use fake identities and synthetic dataset, deny unauthorized access and reject private fields. Separate parser, auth, DB and lifecycle tests. Initial planned reference stack React/TS/Vite/Node/Zod/GraphQL/Codegen/TanStack/Drizzle/SQLite; versions, exact license, locks, test commands and actual install pending. PostgreSQL later separate provider fixture. Compare conventional implementation, optimized existing implementation, isolated candidate; measure dependency counts, actual browser artifacts, build/runtime and developer tasks only after functional gates. Preserve failures, don't time non-equivalent candidates. See Round 8 lab methodology.

## First verified boundary
Only customer output schema and labeled JSON values. Reference oracle Python jsonschema 4.26.0 Draft202012Validator; independent expected labels checked against values. No TypeScript type projection, application, GraphQL, cache, request, DB or performance test.
