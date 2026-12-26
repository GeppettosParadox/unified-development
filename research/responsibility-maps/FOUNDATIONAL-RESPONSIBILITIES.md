# Foundational responsibility map — initial hypotheses

Different tools can overlap in one responsibility and diverge in another. This map is functional (not a transitive dependency inventory, source audit, or equivalence claim).

| Responsibility | Inputs / output | Candidates | Essential distinctions |
|---|---|---|---|
| Schema authority | canonical definitions → versioned snapshot | JSON Schema, CUE, Buf | Dialect, references, wire semantics and ownership |
| Static type derivation | schema/source → language types | TypeBox, Zod, tRPC, Wasp | Compile-time inference vs generated artifacts; transforms |
| Runtime validation | untrusted value + contract → valid/diagnostics | Ajv, Zod, Valibot, Bowtie (conformance) | Coercion, defaulting, refinements, error paths, trust boundaries |
| API transport | request → response | OpenAPI, gRPC, GraphQL, tRPC | Protocol, streaming, query semantics, auth, serialization |
| Persistence mapping | domain model → storage operations | Drizzle, Prisma, Kysely | SQL dialect, nullability, transactions, database-level constraints |
| Project composition | profile + options → file plan | Cookiecutter, Copier, Yeoman, Nx | Update needs, path safety, conflicts, hooks |
| Dependency resolution | declarations → lock graph | pnpm, native package managers | Versions, peer dependencies, platform rules, licensing |
| Task scheduling | graph + target → outputs | Nx, Turborepo, Bazel, Dagger | Task graph vs package graph; cache invalidation and hermeticity |
| Diagnostics | operations → structured events | OpenTelemetry, Biome, Encore | Observability vs acceptance criteria; redaction |
| Verification | contract + candidate → outcomes | Pact, Bowtie, fast-check | Conformance vs integration vs property tests |
| Provenance | source/tool inputs → artifact identity | SLSA, SPDX, Bazel | Authenticated origin vs digest; inventory vs performance |

## Consolidation hypotheses to test

- Shared normalized representation could reduce repeated schema transformations. Measure parsing/compilation overhead, source representations and output equivalence.
- Build-time specialization may avoid runtime schema compiler and unused adapters. Measure separate installation, loaded modules, bundle and latency; don't assume tree shaking.
- One consistent interface may streamline developer workflow despite underlying libraries remaining. Measure direct and transitive dependencies, total artifact bytes, config duplication and developer time separately.
- Trust-boundary checks may share implementation and contract without eliminating necessary checks. Prove malformed input rejection and absence of sensitive output.
- Shared conformance suites can compare implementations independently (Bowtie precedent); suite adequacy and workload coverage are reviewable.

## First experimental fixture

A typed read-only data retrieval flow with fixture data, same request and permitted response across conventional, adapter-consolidated and native-experimental variants. Establish error behavior, auth and data exposure constraints first. Pin environment, versions and data. Add persistence and mutations only after baseline defined. No results yet.
