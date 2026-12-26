# Comparative methods and tools

References use R5 IDs in SOURCE-INDEX.json. Strengths and weaknesses are engineering assessments, not independently verified product benchmarks. Use local tools where possible; licensing and exact versions for distribution remain to be reviewed.

| Tool/method | Responsibility | Strengths | Weaknesses / traps | Fit |
|---|---|---|---|---|
| SPEC CPU rules (R5-01) | controlled publication | fixed workload, disclosure, repeated runs | CPU-specific workloads, not our app; don't publish unofficial SPEC results | borrow methodological discipline only |
| Kalibera/Jones (R5-02) | experimental design | distinguishes variance within and between executions, precision | more complex experimental design; not a magic fixed sample count | use hierarchical repetition and uncertainty |
| Google Benchmark (R5-03/04) | native microbenchmarks | repeated/interleaved cases, counters, JSON | scope of function not entire application; compiler elision | adapter for native experiments |
| JMH (R5-05) | JVM benchmarking | specialized harness and isolated setup | JVM only; cannot assume warmup solved all problems | future Java/Kotlin adapter |
| pyperf (R5-06/07) | Python timing | worker processes, calibration and statistics | needs dependency; hardware noise remains | preferred candidate over maintaining custom timing infra |
| Hyperfine (R5-08) | CLI process timing | full command startup, warmups, exports | shell overhead and setup semantics; not per-request latency | candidate for init/create/build/export |
| Node perf_hooks/process (R5-09/10) | runtime timings and resource counters | built in, low integration cost | instrumentation overhead; RSS != JS heap; loop-delay resolution matters | first Node adapter |
| USE method (R5-11) | bottleneck diagnosis | distinguishes busy resources, waiting and errors | system access required; not a replacement for app telemetry | system resource checklist |
| HdrHistogram (R5-12) | latency distribution | bounded precision and histogram storage | configuration, units, coordinated omission; no automatic meaningful workload | HTTP stress testing |
| k6 open/closed (R5-13/14) | load generation | arrival-driven and concurrency-driven workloads | dropped iterations and load-generator saturation must be reported | local API integration load; cloud optional/not required |
| JSON Schema Test Suite (R5-15), Bowtie (R5-16) | cross-implementation conformance | independent fixtures and shared adapter protocol | tests not exhaustive; supported dialects differ | consume pinned suite/subset, mark unsupported, never count skips as passes |
| fast-check (R5-17/18) / Hypothesis (R5-19) | property tests | generated cases, shrinking and replay | properties can be wrong; replay requires version/seed and case retention | future shared oracle, explicit edge cases too |
| Stryker (R5-20) | mutation testing | tests whether deliberate errors are detected | equivalent mutants, expensive runs, score not correctness proof | targeted critical rules |
| libFuzzer (R5-21) | coverage-guided fuzzing | finds surprising native parser/crash inputs | harness and sanitizers needed; finite search cannot prove safety | future native module lab |
| CycloneDX (R5-22), npm sbom/explain (R5-23/24) | dependency inventory/provenance | graph and traceable reasons | metadata not proof of reachability/security | project inspection adapter |
| Knip (R5-25/26) | static reachability | detects unused files/exports/deps from entry points | dynamic imports/config/plugins can yield false positives | report-only, review before any deletion |
| OpenTelemetry (R5-27/28) | trace/metric conventions | shared vocabulary and cross-layer correlated stages | collector/SDK overhead, cardinality, sensitive data | optional instrumentation, local JSON trace first |
| Reproducible Builds and SOURCE_DATE_EPOCH (R5-29/30) | repeatable artifacts | explicit environment and time inputs | timestamp normalization alone insufficient | compare artifact hashes on clean independent builds |
| SLSA provenance (R5-31) | artifact origin metadata | identifies builders/materials/outputs | unsigned self-report is not verified attestation | structure local manifest; no SLSA level claim |
| Chrome DevTools, Web Vitals, Lighthouse variance (R5-32/33/34) | browser UX and profiling | observable rendering, interaction and layout | synthetic lab not field data; device/network variation | future browser workload |
| DORA framework comparison (R5-35) | dev experience/delivery measurement | multiple dimensions and methods | organization metrics don't directly measure individual tools or developers | use task outcomes and feedback, not rankings |
| BenchmarkDotNet example (R5-36) | .NET process experiments | separated setup, parameters, process isolation | language-specific; no local verification | later C# adapter |
| pnpm storage architecture (R5-37) | package storage | shared store and links reduce redundant physical storage | apparent sizes can double-count linked files or exclude shared store | distinguish incremental disk vs total store |
| Maven reproducible builds (R5-38) | Java artifact repeatability | explicit build and independent comparison | ecosystem-specific rules | future portable-build adapter |

## Approach hierarchy

1. Preserve reference behavior, published interfaces, correctness bounds and threat model.
2. Measure and profile representative workloads before proposing changes. Avoid assuming a hotspot from a package name.
3. Remove dead or redundant work; try existing options (compiler caching, better configuration, official adapters).
4. Integrate established components under shared contracts when sufficient.
5. Consolidate or reimplement only where verified gaps justify ownership cost. Compare an optimized conventional alternative, not deliberately poor defaults.
6. Retain existing capability when candidate trade-offs are unacceptable. Record inconclusive and negative results.

The initial experiment intentionally compares specialization versus generality, not competing full-feature validator products. No claim of product superiority.
