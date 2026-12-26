# Round 2 — Synthesis, decisions and opportunities

## Findings by confidence
| Finding | Evidence | Consequence |
|---|---|---|
| Static checks and runtime validation are intentionally distinct in TS | D: TS design goals; T: local Node type-stripping demonstration, not a tsc test | Keep separate responsibilities, derive from shared contract where equivalent |
| Native web primitives already standardize parts of fetching and UI | D: DOM/HTML/Fetch standards | Native small reference profile; do not invent base network abstraction prematurely |
| UI architectures distribute work differently | D: original React/Svelte rationale and current docs | Compare runtime/build/UX as a workload, no universal winner |
| Cross-language component contracts are a real architecture pattern | D: WIT, LLVM IR, JVM/CLR, Serde (different levels) | Logical contract and explicit adapter, not universal compiler |
| Package managers differ in semantics | D: Cargo, Go, Python, Node docs; T: pnpm pack | Delegate native package resolution; test export independent of root |
| Optional providers and driver binding are established | D: cargo features, service loader, entry points, kernel driver docs | Capability selection at plan time; explicit constraints and safe activation |
| Application schemas cannot reproduce all persistence or execution semantics | D: GraphQL execution, SQL constraints, OpenAPI, Protobuf | Separate logical data, transport, query, persistence and permission policy |
| Greater consolidation may or may not reduce total complexity | I/H: Brooks, Parnas, comparison | Evaluate complexity shift; no claims of novelty or performance superiority |

## Priority opportunity register (qualitative hypotheses, not numeric scores)
| ID | Opportunity | Project / stage | Benefit hypothesis | Main risk and decision gate |
|---|---|---|---|---|
| O2-01 | Capability-first generator with native manifests | A MVP | fewer unneeded files/dependencies | complex resolver; compare two simple profile builds and export |
| O2-02 | Project roles mapped to native files | A MVP | consistent navigation without framework lock-in | path traversal/case collisions; mapping validation + fixtures |
| O2-03 | Managed and standalone export | A MVP | portable handoff | workspace dependency unresolved; pack/export isolated proof |
| O2-04 | Shared logical schema projected to static types + validators | B then A | fewer repeated declarations | semantic loss, coercion; conformance and differential fixtures |
| O2-05 | Build-time compilation of validators | B | possible lower runtime work | build overhead, code size, error parity; direct benchmark |
| O2-06 | Native Fetch + feature-specific query layer | B | simpler low-complexity profiles | missing lifecycle/cache behavior; conformance on rich profile |
| O2-07 | Standard adapter selection + narrow provider interface | A/B | remove inactive provider dependency closure | accidental lowest-common denominator; selected capability tests |
| O2-08 | Native UI baseline vs framework-specific profiles | A/B | avoid framework where not needed | missing accessibility and state cleanup; equivalent UI fixture |
| O2-09 | Shared diagnostic envelope | B then A | predictable errors, traceable stage/version | overhead/PII; trace on/off benchmark and redaction tests |
| O2-10 | WIT or subprocess boundary for future cross-language modules | B deferred | portable component experiments | IPC/copy/ABI/host security; only if in-process boundary becomes insufficient |
| O2-11 | Graphics capability profiles | A deferred | avoid shipping heavy graphics support globally | availability fallback and capability discovery; actual device tests |
| O2-12 | General framework or new language | B deferred | only if demonstrated missing capability survives all lesser interventions | severe maintenance/adoption risk; formal problem, alternatives, prototype, tests and independent comparison |

## Decisions recommended, not approved technical specifications
- A's distinctive surface remains workspace/project manifest, role mapping, capability plan, safe scaffold, versioned contracts and inspect/validate. Native tools remain authoritative for builds/resolution. A must not need B.
- Keep first profiles static web and minimal TypeScript; no mandatory React, database, network, cloud, graphics or AI service. Optional profiles later. Validate native build, non-destructive write and standalone export.
- Use semantic roles, not one physical path everywhere. Use canonical conventions where compatible; record justified exceptions.
- ABI and schema projection are separate questions. Preserve versioned immutable production contracts, reviewed database changes and multiple trust checks.
- Research can look at all layers, but do not hold a usable personal MVP hostage to exhaustive research. Use the project as a real-world learning fixture.

## Baseline vs candidate decision rule
Define required behavior; choose least intervention meeting it; verify with shared fixtures and repeatable comparisons. Reject, revise, keep optional, or propose adoption after evidence; negative results welcome. No dependencies adopted and no new ADR accepted here. Exact license to be chosen separately; all core paths must remain no-mandatory-fee and locally usable.

## Coverage and caveats
63 source records in this round; overlapping topics and references with Round 1, not 63 unique technologies or complete source reviews. Two local demonstrations plus documentary work. No benchmark scores, package inventory audits, independent UI framework comparisons, license/security audit, general proof of portability or replacement recommendation. See lab plan and gap register.
