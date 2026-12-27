# Post-research reconciliation — 2026-12-26

Status: owner agreed to the initial technology selections and to proceed; detailed mechanisms remain subject to implementation gates. This document updates delivery priority, not historical research reports. Round 8 was merged as PR #12. Constitution and ADR-0001–0020 remain the baseline.

## Agreed scope
A remains an optional master workspace/folder structure and stack generator, useful without B. B develops an independently installable modular data/contract toolkit for React and compatible backends, initially TypeScript/Node, using evidence from the independent lab. The toolkit is not a mandatory runtime for A and does not require an A workspace; verified modules may be consumed independently or selected by future A profiles. A practical package is the first engine deliverable, not an all-or-nothing universal framework. Develop both lanes incrementally; do not spend months on static-only scaffolding before testing the data workflow. Initial choices: React, TypeScript, Node, npm, SQLite reference then PostgreSQL comparison, synthetic customer management application, local-free modular npm distribution intent. No npm publishing, license selection, mandatory hosted services or replacement of React authorized here.

## Functional boundary
A: describe/inspect project roles, compose explicit capability fragments, safe plans and scoped applies, versioned global/local contract metadata, independent source export, optional governance. B: author/import supported contract shapes and operation metadata, derive TS types, runtime validation and typed HTTP clients, browser/server entry-point isolation. Later optional server-state module and storage adapters; no full TypeScript, GraphQL, Zod or TanStack feature parity assumed. General TypeScript static analysis retained; research alternative only if measured problem persists. TanStack Query optional, compatible via ordinary async query functions and cancellation signals; no redundant cache in first client. DB drivers, native constraints, transactions, business logic and resource authorization retained. Existing external GraphQL API may remain GraphQL; do not claim HTTP alternative can govern remote server.

## Adoption scenarios and acceptance
| ID | Scenario | Acceptance when implemented |
|---|---|---|
| S1 | Local full-stack | frontend/server independently build; shared explicit contract, runtime checks at both relevant boundaries, same typed operation |
| S2 | Existing external API | frontend-only consumer, local pinned supplied contract, no server install/mutation; unexpected response rejected with redacted path; authorization remains remote |
| S3 | No backend yet | same client interface uses mock fixtures; prototype local exploratory authority, no automatic approved promotion |
| S4 | Managed ecosystem | multiple projects pin versions independently, draft never overwrites approved base; no runtime path escape |
| S5 | Standard professional stack | no requirement to use toolkit, React/TS/Zod/GraphQL/TanStack/native DB remain viable; client works with optional TanStack |
| S6 | Portable npm distribution | development-only generator separate from browser/server functions, inspect actual package and bundle dependency closure; no required paid service |

Providers are a conceptual boundary: local JSON, workspace pinned snapshots, supplied external contracts, prototype; mock is a transport/data source, not authoritative schema. OpenAPI/GraphQL import and inference are future explicitly supported adapters, not implied by local JSON. No network discovery by default. Contract validation != authentication, authorization, encoding or persistence invariants.

## Delivery
M0: record scope and lab contract; prepare executable low-risk CLI preview and independent fixtures. M1: safe A plans/apply/inspection and two native profiles with actual compiler, Windows and independent build gates; basic static profile is plumbing smoke, not primary user outcome. In parallel L1: conventional React/TS/Vite/Node/Zod/GraphQL/Codegen/TanStack/Drizzle/SQLite reference when toolchain available. L2: optimized established reference (JSON shape + existing compiled validator, typed HTTP where feature matched). B1: standalone package preview contract validation/type projection; B2: typed HTTP + mock/external consumer; B3: selective state research; B4: storage/driver experiments; compiler replacement only separate evidence-driven question. All share same independent acceptance workload where equivalent. No promotion based on benchmark alone. Dashboard derived from repository state later; no separate issue DB or public site publication in this change.

Actual version pins, strict supported schema dialect/subset, package names, descriptor syntax, robust filesystem writer and license remain implementation choices/gates. No claim of production availability.
