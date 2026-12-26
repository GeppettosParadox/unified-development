# Lab design and knowledge gaps — Round 2

Provisional protocol. No benchmark results are asserted. Reference and candidate variants have equal functional obligations; compare in the same environment. Do not equate passing a small test with production readiness.

## Evidence gates
G0 question and scope → G1 documentary evidence + alternatives → G2 pinned testable contract + fixtures → G3 independent conformance → G4 measurements/uncertainty → G5 security/license/maintenance/migration → review → optional adoption → regression gates before recommendation. A failure stays recorded with repro.

## Fixture taxonomy
| Case | Required observations | Example candidates |
|---|---|---|
| scaffold | deterministic plan, no overwrite, path containment, role maps, standalone build | minimal local generator vs existing generator |
| export | unpack/copy outside workspace, ordinary build, dependency closure/lock, no parent symlinks | local package artifact vs bundled vs standalone |
| contract | valid/invalid, missing/null/extra, number bounds, nesting, references, unicode, version compatibility | established validator vs shared IR |
| UI | state/update parity, keyboard/focus, errors, disposal; initial bytes + interactions | DOM/React/Vue/Svelte/Solid |
| transport | cancellation, malformed response, status, retry, timeouts, fault recovery | Fetch baseline vs higher-level wrapper |
| query/cache | cache identity, staleness, revalidation, invalidation, optimistic rollback | native reference vs query library |
| persistence | constraints, transactions, rollback, concurrency, migration proposals, dialect support | SQLite/local vs PostgreSQL where appropriate |
| diagnostic | stage/error codes, correlation and redaction, overhead | traces off/on |
| provider selection | capability closure, invalid combination, inactive code not shipped, dependency change proposal | compile-time vs local adapters |

## Measurement protocol proposal
- Pin source commits, package versions/lockfiles, commands, runtime/compiler/browser, OS/kernel, CPU/GPU/memory, power settings and fixture datasets/seeds. Record architecture and exact artifact.
- Separate initial install, clean build, incremental build, packaged bytes (compressed/uncompressed), startup, steady state, memory/CPU, latency/throughput at stated concurrency. Observe network bytes and dependency counts separately.
- Predefine warmup, collection duration, trial count, workload, stopping criteria. Initial suggestion for cheap tests: 5 warmups and 20 measured independent trials; revise based on variance and resource cost; not a universal statistical rule. Alternate/randomize variant order where feasible; avoid concurrent background load; measure cold and warm separately.
- Report raw trials, median, interquartile range, appropriate tail quantiles only when sample size supports them, and uncertainty/bias. Avoid comparing values across mismatched hardware or claiming significance from single runs.
- UI use deterministic interaction scripts, actual browser, identical accessible behavior; separate navigation, hydration/initialization, interaction latency, retained memory and bundle size. Speedometer 3.1 (https://www.browserbench.org/Speedometer3.1/about.html) is a real-world-motivated browser responsiveness suite; JetStream (https://github.com/WebKit/JetStream/blob/main/in-depth.html) covers distinct JS/Wasm workloads. Neither substitutes for our application-specific tests, and their scores are not our library scores.
- Report install/setup friction: steps, files touched, unfamiliar concepts, errors and time-to-task; separate qualitative usability from computational measurement. Personal usage does not establish general developer productivity.
- Use fake data, no production credentials; review security and license before adoption. Track independent buildability and no required fees/accounts. For expensive cases choose representative workloads on ordinary hardware.

## Gap register
| Gap | Why it matters | Next action | Priority |
|---|---|---|---|
| G2-01 workspace topology, mapping and safe writes | blocks A MVP | native static/TS generator fixture, Windows/POSIX tests | immediate |
| G2-02 package resolution and artifact closure | independent builds | export shared package locally, verify fresh install/offline cache; compare pnpm vs alternatives | immediate |
| G2-03 schema dialect and projection losses | contracts | formal supported subset; JSON Schema conformance; check type generation, private fields and compatibility | high |
| G2-04 actual dependency footprint and packaging | bloat reduction | pin versions, graph/package tarballs, production output and runtime measurement | high |
| G2-05 original language histories and spec coverage | genealogy breadth | JS standardization, C/C++, Rust/Python early records; separate historical from modern docs | medium |
| G2-06 framework lineage and complete UI behavior | equivalence | AngularJS/Angular, original Vue/Solid/Lit sources, React compiler changes; accessible fixture | medium |
| G2-07 data transport, drivers & persistence | end-to-end safety | HTTP semantics, database dialect/transaction semantics, SQLite vs PostgreSQL test plan; no production DB | high |
| G2-08 isolation, plugins and supply chain | prevent arbitrary code | review package lifecycle scripts, plugin trust and artifact provenance; explicit permissions | high |
| G2-09 multi-language portability | universal roles | Python and Go/Rust minimal profiles, native package fixtures, Java/.NET later | medium |
| G2-10 compiler, FFI, graphics/compute platform | novel optimization hypotheses | LLVM/Wasm ABI, CPU/GPU benchmarks only for real workloads; browser/device matrix | deferred |
| G2-11 licensing, offline & cost | accessibility | per admitted candidate SPDX/license and transitive review, first-install network and offline test | high |
| G2-12 usability and agent navigation | practical value | real usage tasks, agent-context discoverability, docs feedback | high |

## Research sequence
Round 2 continues as evidence gaps warrant, not an endless blocker. Round 3 planned dependency/packaging study and hands-on generator/portability tests; Round 4 schema/data/communication; Round 5 lab implementation and benchmarking; Round 6 security/governance; Round 7 human/agent DX; Round 8 synthesis. A prototype lane proceeds in parallel with narrow validated scope. No formal architecture changes approved by this report.
