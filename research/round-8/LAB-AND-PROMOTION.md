# Unified laboratory and adoption protocol

The lab is independent assessment infrastructure shared by A and B, not part of generated app runtime. Baseline A is ordinary native project, not "unoptimized intentionally bad code." A1 reference may be native-only and A2 same app under ordinary UD profile to isolate scaffolding/metadata effects. B candidate branches identical workload with only experimental implementation changed. Include optimized conventional variant before comparing original engine. Every baseline/version immutable by workflow, reproducible checkout; lab owns acceptance tests independently of candidate author.

## Workload plan
| ID | Scope | Comparison | Required acceptance evidence |
|---|---|---|---|
| W01 | static scaffold | native manual vs UD generated | exact capabilities, no unintended writes, independent browser smoke |
| W02 | TS scaffold/build | native manual vs UD generated | actual tsc positive/negative, independent lock/install/run, source export |
| W03 | role discovery | native tree/filename/rg vs role map vs cached lookup | correct target/version, stale/ambiguous cases, amortized map maintenance |
| W04 | contract subset | reference general vs existing compiled vs experimental | official applicable suite, independent labeled cases, generated tsc, malformed inputs, mutant/fuzz rejection |
| W05 | typed retrieval app | conventional vs consolidated vs original | same operation/projections/errors/auth/DB constraints, native integration |
| W06 | package/driver closure | chosen native vs specialized/adapted | direct/transitive/physical/shipped graphs, disabled provider absent in artifact where claimed |
| W07 | governance | protected baseline vs draft/changed plan | path/collision/replay/stale digest, unauthorized migration blocked, fault recovery |
| W08 | user workflow | native vs role/project-guided workflow | actual first-run success, wrong edits, task time, consented clarity feedback |
| W09 | agent workflow | same model/tool budget with vs without metadata | independent tests, true tokens/time, prompt injection and privilege rejection |
| W10 | lifecycle/migrations | isolated native provider variants | directional compatibility, failure recovery, backup/restore, no live DB |

W01/02/07 scope required for relevant A gates; W04 then W05 highest B priority; W03/08 practical user experience; remaining expand when features actually selected. Benchmark design: define workload/profile/feature contract before choice, exact expected values/errors and independent tests; local isolated directories; lock versions/hash source and data; allowlisted environment, runtime/platform/CPU/memory/timeouts, no real credentials or client data; explicit permissions. Subprocess is not a sandbox; no untrusted candidate until actual isolation verified.

## Required test sections
Positive/negative fixture, edge cases, malformed values, actual compiler, integration, backwards/forwards compatibility where required, mutation control and bounded fuzz, security/privacy, cancellation and fault injection, native relocation and reproducibility. Record pass/fail/not-applicable/unsupported/timeout; unsupported required behavior is a failure to meet contract, not skipped success. Independent acceptance expectations: reference itself can be wrong. Candidate cannot choose its own suite or discard failures.

## Measurement vector
Separate install time/bytes/dependency counts, build clean/incremental/CPU/RSS, artifact raw/compressed size and runtime imports, startup/cold and steady-state latency/throughput/memory, correctness/privacy/error rates, UI task outcomes, actual human/agent effort and maintenance/security cost. Compare same semantics, versions and equivalent controls enabled. Pin flags/warmup/dataset; randomize paired order; repeat independent processes, record failures/timeouts, median/IQR/tail with enough requests and uncertainty appropriate to sample. Use no-work overhead calibration, avoid pseudoreplication and coordinated omission. Do not collapse metrics into arbitrary weighted score. Specify workload-specific meaningful improvement margin before mature benchmark. No global % speed requirement; a small gain with excessive maintenance can be rejected. A baseline with established compiled option may beat original engine. No cost/energy/bloat claims without actual measurement.

## Diagnostic checkpoints
prepare -> resolve -> generate -> compile -> parse -> validate -> authorize -> query/persist -> serialize -> verify. Each stage optional by workload; stable operation/variant/stage ID, input digest, bounded safe metadata, outcome and duration; correlation ID, parent stage, reproducible failure code and next action. No raw secrets/data/prompts or private absolute paths, high cardinality disabled; measure instrumentation overhead separately. No always-on telemetry collector. Human vs JSON output from same facts.

## Result record and promotion gate
Store workload/version, baseline and candidate commits/lock digests, environment, expected and actual behavior, pass/fail, raw metrics/units, command/tool versions, repeat metadata, trade-offs, security/license/maintenance review, reproduction notes, limitations and known failures. Separate source authorship/provenance from hash identity. Review:
- All required behavioral/conformance, security and integration gates pass on supported target.
- Native reference/optimized established alternative compared fairly; benefit meaningful to user.
- No required paid service or hidden runtime dependency; explicit license review, SBOM/closure and maintenance plan.
- Owner approves exact profile version, supported scope, rollback/migration and exception expiry.
- Optional adoption first; existing pins unchanged. Retire only after evidence and user adoption plan.
- Negative/inconclusive: retain report, no promotion; identify falsifying evidence and next action.
Round 5 detailed [measurement protocol](../round-5/MEASUREMENT-PROTOCOL.md) and [lab proposal](../round-5/LAB-PROPOSAL.md) remain reference. Round 6 security and Round 7 usability gates apply. No new performance measurements made in Round 8.
