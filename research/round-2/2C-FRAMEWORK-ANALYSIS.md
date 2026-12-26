# 2C — Frameworks, abstraction and consolidation

Documentary comparison (D) plus interpretation (I) and experiments to propose (H). No ranking, measured performance, license approval or framework selection.

## Comparing like-for-like
| UI approach | Update mechanism | Primary cost center to measure | Advantages to evaluate | Trade-offs / risks |
|---|---|---|---|---|
| Native DOM/HTML | manual targeted operations/events ([R2-043](https://dom.spec.whatwg.org//)/[R2-007](https://html.spec.whatwg.org/multipage/custom-elements.html)) | developer effort, update work | no mandatory framework, interoperable platform | manual state coordination, cleanup, accessibility, routing |
| React | render/commit, optional compiler optimizations ([R2-015](https://react.dev/learn/render-and-commit)/[R2-050](https://react.dev/blog/2024/02/15/react-labs-what-we-have-been-working-on-february-2024)) | scheduling, repeated render, reconciliation, bundle | compositional model, familiar ecosystem | state synchronization complexity, client/server boundary |
| Vue | compiler-informed virtual DOM ([R2-010](https://vuejs.org/guide/extras/rendering-mechanism.html)) | compilation and runtime work | static template hints, reactive composition | compiler assumptions, framework coupling |
| Svelte | compiler plus runtime reactivity ([R2-003](https://svelte.dev/blog/svelte-3-rethinking-reactivity)/[R2-051](https://svelte.dev/docs/svelte/what-are-runes)) | generated code and reactive graph | ahead-of-time optimization opportunity | language conventions, compile tooling and migrations |
| Solid | fine-grained reactivity, compiled bindings ([R2-005](https://www.solidjs.com/about/)) | graph setup, subscription propagation | targeted updates | lifecycle/disposal, async semantics, ecosystem portability |
| Angular | integrated component platform with signals ([R2-004](https://angular.dev/guide/signals)/[R2-008](https://angular.dev/overview)) | compiler, dependency graph, scope of included features | coherent conventions, integrated tooling | larger feature scope, more conventions |
| Lit | custom elements, reactive updates ([R2-011](https://lit.dev/docs/components/overview/)) | template update, native component boundaries | cross-framework element interface | form, focus, events, styling, server rendering caveats |

The above advantages are candidate strengths under relevant workloads, not verified measured wins. The native baseline must preserve keyboard interactions, focus, error state and accessible labels; comparing stripped-down UI against full framework behavior is invalid. Compare production builds, not dev servers. Account for distinct browser/device targets.

## Application frameworks operate at a different level
| Approach | Primary scope | Design opportunity | Where it may not fit |
|---|---|---|---|
| Next.js ([R2-012](https://nextjs.org/docs/app/getting-started/server-and-client-components)) | React application conventions; server/client separation | isolate server secrets, use explicit rendering boundaries | escaping file-based routing or required deployment semantics |
| Astro ([R2-013](https://docs.astro.build/en/concepts/islands/)/[R2-052](https://docs.astro.build/en/guides/migrate-to-astro/from-nextjs/)) | content-oriented sites with interactive islands | selective delivery rather than shipping every capability | highly interdependent interactions need more coordination |
| Qwik ([R2-014](https://qwik.dev/docs/concepts/resumable/)) | resumable SSR | defer initialization/reduce replay work | serialization, first-interaction latency, specialized tooling |

Do not choose a single UI/runtime implementation for every stack. Define profiles by capability and workload, and allow existing project role mappings. Native web is an important reference, not a moral preference.

## Schema and fetching: one logical authority does not mean one operation
| Tool/standard | Actual responsibility | Shared opportunity | Required independent behavior |
|---|---|---|---|
| TS ([R2-002](https://github.com/microsoft/TypeScript-wiki/blob/main/TypeScript-Design-Goals.md)) | static JS-oriented checks | generate static type from contract | compiler semantics; no runtime checks |
| Zod ([R2-063](https://zod.dev/)) | runtime parsing/validation + inference and conversion | one schema declaration for supported subset | transforms/coercion, error shape and inference semantics may not roundtrip |
| JSON Schema draft 2020-12 ([R2-034](https://json-schema.org//draft/2020-12)) | document/instance constraints and annotations | neutral logical contract dialect candidate | keyword semantics, references, format policy, dialect and supported subset |
| OpenAPI 3.1 ([R2-036](https://spec.openapis.org/oas/v3.1.0.html)) | HTTP operations and data descriptions | project shared schemas into operations | methods, status, auth, versioning, transport-level semantics |
| Protobuf ([R2-035](https://protobuf.dev/programming-guides/proto3/)) | typed message representation and compatibility rules | explicit revision and compatibility policy | wire numbers and binary vs JSON compatibility differ |
| GraphQL ([R2-037](https://graphql.org/learn/execution/)) | typed operations, client-selected result shape, execution | avoid repeated field declarations via projections | query execution/resolvers and authorization cannot be replaced by payload validator |
| Fetch ([R2-018](https://fetch.spec.whatwg.org/)) | request/response semantics | native transport baseline | cache lifecycle, retry, business errors, authorization remain separate |
| TanStack Query ([R2-038](https://tanstack.com/query/v5)) | async server-state caching, refetching, mutation lifecycle | standardize transport/cache contract | stale data, cancellation, deduplication, optimistic update rollback |
| Serde ([R2-045](https://docs.rs/serde/latest/serde/)) | Rust data structures and format bridges | separation of data model and serialization provider | format differences; serialize != business validation |
| DB constraints ([R2-047](https://www.postgresql.org/docs/current/ddl-constraints.html)) | persistence invariants and relational constraints | derive compatible schema proposal | concurrent writes and cross-record constraints, reviewed migrations |

Decision: neither TypeScript nor GraphQL should be targeted for removal simply because a JSON schema exists. Replace only specific functionality that is no longer required or has verified equivalence. Keep authorization and validation separate; a valid payload may still be unauthorized. Browser, backend, edge and database validate different trust boundaries; reuse definitions, not necessarily runtime instances.

### Proposed reference flow
1. Approved logical data contract (versioned, explicitly scoped).
2. Generate static types and transport schema; server uses allowlisted request/response projections, never publishes internal-only fields.
3. Decode incoming bytes; validate shape and semantics at untrusted boundary.
4. Authenticate/authorize; perform business action and persistence constraints under suitable transaction.
5. Return allowed representation; client handles query lifecycle, rejects malformed responses when trust model requires.
6. Record diagnostic stage, error code and version; avoid logging secrets/PII.

Candidate A0: native Fetch + established validator + TS + explicit server route; A1: same with existing query cache if required by workload; B0: precompiled validator + generated TS from one contract; B1: shared IR generating equivalent adapters. All candidates must match behavior and error categories, not necessarily API syntax. Keep baseline immutable.

## Redundancy assessment
Classify overlapping capabilities by phase (generation/build/runtime), trust boundary, supported semantics, implementation graph, configuration ownership and actual artifact inclusion. Count direct and transitive bytes/time, not npm package names. A build-only compiler may have zero shipped runtime bytes; a shared package may be installed once but linked in several outputs. A large combined dependency may be worse than multiple small ones.

## Next tests
- Equivalent accessible filter/form/list: DOM, React, Svelte, Solid; cold page load, hydration/initialization, updates, large lists and cleanup; add Vue/Lit after fixture contract stabilizes.
- Static content vs data dashboard: Astro/Next or native profiles only when use case requires. Do not compare unmatched rendering modes.
- Schema: valid/invalid payloads, number extremes, unknown properties, absent/null, unions, format policy, transformations, error paths, version changes; Bowtie/JSON Schema suites from Round 1.
- Query: stale responses, cancellation, retry policy, cache identity, deduplication, optimistic failure, auth changes, error recovery. Native implementations must match selected capabilities.
- Every runtime comparison: pinned versions, repeat, measure distributions and resource cost; no performance results yet.
