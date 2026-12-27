# Project B — foundational engine research blueprint

## Mission and hypothesis
Explore whether shared representation, specialization and selective composition reduce total cost **at equivalent required behavior**. An engine is a collection of inspectable functional modules behind a small common interface, not a compulsory monolithic runtime. Preserve existing tools as reference, and consider wrapping, configuring, compiling, combining or retaining them before original replacement. No custom compiler, ORM, language, network stack or crypto initially. Keep candidate code out of Project A runtime/profile until independently reviewed promotion.

## Candidate boundaries (future modules, not packages to install today)
| Module | Responsibility | Interface idea | Dependencies / exclusion |
|---|---|---|---|
| contract loader | strict decode, bounded parse, dialect/reference closure | source + config -> normalized schema or errors | verified parser; no remote refs, no auth |
| normalized representation | preserve supported constraints and origin | schema -> immutable IR or unsupported | only if repeated transformations need it; avoid new DSL |
| static projector | target type artifacts | IR + target/version -> deterministic output | tsc/native tools remain |
| runtime validation | approved constraints plus value -> verdict/errors | generic and compiled candidates, explicit strict/coercion policy | no permission, no general business logic |
| transport adapter | typed operation/request/response encoding | contract views + native transport | HTTP JSON first; GraphQL, RPC only when feature justified |
| storage adapter | explicit DB capability and native mapping | operation + provider -> native proposal | parameterized query, transactions/integrity native; no automatic DB changes |
| query/client adapter | typed calls with optional caching/cancellation | operation contract, result/error | don't claim native fetch substitutes for complete cache/offline state |
| diagnostics | bounded named stage event | stage/status/code/duration/redacted attributes | local trace optional; no mandatory telemetry |
| configuration/capability resolver | select provider upfront | profile + requirements -> plan | share A contract if useful; no generic solver initially |

Each experiment has spec, supported capability subset, reference versions, candidate source, fixtures, expected outputs, raw runs, report, limitations, license/provenance, review status. Repeated lifecycle semantics at module boundaries: prototype branch, draft repeatable evidence, approved released candidate version. No requirement for nested duplicate source trees. Interface changes are new hypothesis, not claim of speed against changed problem.

## First experiment: JSON Schema to typed boundary
Conventional reference R: authored schema, existing general-purpose validator (candidate Ajv configured strict), conventional TS type projection (one pinned existing tool or hand-authored reference constrained by test), actual tsc. Optimized established variant E: same schema/semantics, Ajv standalone + type projection, verify helper imports and runtime artifact. Original candidate C: small fixed supported schema IR -> validator and TS declaration, fail unsupported, preserve error categories defined by workload. Separate adapter-only variant if useful to isolate UX benefit. Compare validation and generated type accuracy, parse/compile/cold startup, steady-state, shipped closure, memory, diagnostics, maintenance, unsupported features. If existing E succeeds, prefer it unless C shows reproducible meaningful net benefit. Existing vendor docs are not proof of our measured performance. Do not time a candidate that fails correctness. Prior Python timings intentionally narrow and do not justify replacing Zod/Ajv.

## Next experiment: real retrieval vertical slice
Build same synthetic customer list/detail operation, HTTP JSON, typed client and SQLite fixture, native toolchain in independent reference then variants. No real user data, no public deployment; explicit simulated identities and resource-level authorization independent of schema; strict request, response field allowlist, native parameterized writes/reads and constraints; errors, timeouts, unknown owner, invalid payload, response privacy tests. Add React client and Drizzle only if workload uses them and versions/licenses accepted. Compare complete application vs microbenchmark. GraphQL only separate feature-matched workload (selection/resolution etc.), not unfair replacement of a different capability. Multi-DB PostgreSQL variant separate same-provider comparison before universal claims. Drivers selected at plan/build and package graph verified; no global install-all, runtime toggle alone not proof of package removal.

## Candidate promotion
Experiment -> conformance -> integration and safety -> controlled measurements -> review -> opt-in versioned profile -> recommendation -> standard only when appropriate -> retirement via planned migration. Existing A version pinned; no auto upgrade. Every module independently benchmarkable/testable; maintain backwards compatibility or explicit migration. If a candidate fails, retain counterexamples, classify contract mismatch vs bug vs trade-off, refine hypothesis or drop it. Versioned negative findings prevent repeated research.

## Explicit non-goals
Replace all languages and frameworks, replace OS/DB/network semantics, treat dependency absence as proof of optimization, build new language on speculation, require users to use engine, distribute unlicensed source. Research open standards and appropriately licensed implementations, not proprietary code copying.
