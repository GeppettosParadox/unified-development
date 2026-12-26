# Measurement and reproducibility protocol — proposed

## Design and statistics

Define exact workload and inputs before implementation choices. Compare like-for-like behavior, flags, error semantics, caches, logging, versions, security and hardware. Test no-work harness overhead separately. Pin exact runtime/tool versions; record lockfile, source/fixture hashes, target OS/arch, CPU model/affinity, memory limits, concurrency, storage, build flags, locale and relevant environment (allowlist only). Record thermal/governor/VM constraints when accessible, never alter someone's system without authorization. For comparisons use randomized or counterbalanced paired order within blocks; run sequentially unless concurrency is the workload. Repeat across independent processes and machines; distinguish same-process repetitions from independent units.

Warmup and steady state separate from cold initialization; JIT/caches may not stabilize. Define cold meanings (new process, cold package cache, cold OS cache each distinct; never claim cold OS cache without controlling it). Pilot to find noise and sufficient sample durations; then preregister precision and sample budget. Capture all attempts and raw observations. Use median, IQR/range, distribution, paired effect ratio/difference; for mature decisions use an appropriate confidence interval (e.g. paired-block bootstrap when independent block assumptions hold) and practical margin defined before runs. Do not treat inner loop operations as independent samples. Report inconclusive if uncertainty overlaps an important decision boundary; no p-value alone, no arbitrary global speedup requirement, no cherry-picked best run, no average across incompatible workloads. Tail percentiles require sufficient individual observations; batch averages cannot estimate request p99.

## Metric matrix

| Area | Measures | Notes |
|---|---|---|
| correctness | required pass/fail/skip/unsupported, mismatch and regression cases | failure precludes adoption; no speed compensation |
| install | wall seconds, network bytes, cache state, physical disk delta | isolated cache; script operations equally enabled/disabled |
| dependencies | direct, dev/runtime, optional, peer, distinct package versions, graph edges, physical copies | lock, actual install and shipped artifact separate |
| build | clean/incremental wall/CPU seconds, peak RSS, generated artifacts, compile errors | preserve source maps and options; no tsc substitution |
| delivery | raw/gzip/brotli bytes by asset, actual shipped package, container layer count/size | compression settings and target platform pinned |
| startup | process launch, module initialization, readiness, first operation | not conflated with steady-state |
| runtime | throughput, wall/CPU per unit, latency p50/p95/p99, error rate, peak RSS/heap/allocations | memory units, garbage collection, load generator saturation |
| data | round trips, query count, logical/physical IO, transaction integrity, response bytes | equal data/indexes/cache/isolation |
| UI | lab rendering/interactivity, LCP/INP/CLS where measured appropriately, JS parse/execute, accessibility | field vs lab distinct; real trace task |
| DX | task completion, correctness, active time, repeated config definitions, recovery steps, perceived ease | human task data with consent, no staff productivity inference |
| AI | success against same acceptance tests, input/output tokens, wall/time/attempts, changes beyond scope, cost if relevant | same model/version/settings/context and permission controls; stochastic trials |

Measure open arrival rate and closed concurrency separately (R5-13/14). Preserve scheduled vs completed requests, dropped iterations, errors and timeout counts, response intervals, queue/backpressure; account for coordinated omission (R5-12). Use representative size, valid/invalid mix, load and requests; saturation curves not one headline. Retain independent local result files. Peak RSS is process high-water mark, not heap allocation; profiler and tracing add overhead. Profile independently to locate bottlenecks. Never translate synthetic timing directly into money or app-wide speedup.

## Reproduction and accessible tooling

One command plus pinned prerequisites with clear outputs, exit codes, bounded timeout, isolated scratch location, no mandatory network service or account. Record exact sources and versions. Document unavailable tools rather than silently substituting. Separate correctness reproducibility (same verdicts), performance repeatability (similar distribution under controlled conditions), build reproducibility (byte-for-byte specified artifacts under same declared inputs), and verified provenance (authenticated source/build attestation). Hashes alone don't prove authorship or compatibility. Use SOURCE_DATE_EPOCH and normalized metadata only where toolchain supports them, then independently compare outputs. No requirement to purchase SPEC, cloud load testing, telemetry or hosted CI. Local CLI alternatives and exportable JSON records first.

## Result policy

Report per-workload metrics, raw observations, limitations, exclusions, actual versions, confidence, compatibility and maintenance/security/licensing review. Scorecards should show trade-offs, not collapse them into a single weighted score unless users explicitly define weights. Candidate may be faster and less general; narrower functionality is a different contract unless the application requires only that subset and the restriction is declared. Require rollback and a documented migration path. Independent verification before general recommendation.
