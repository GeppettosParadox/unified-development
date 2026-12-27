# Evaluation and release evidence

## Synthetic experiment results (2026-12-26)

Reproduce from fixtures with Python 3.12, no dependencies or network. Two executions matched byte-for-byte. 12 tasks (3 synthetic layouts × 4 roles); all methods found expected paths. All 17 named CLI checks passed including deterministic JSON, help/version, policy errors, stale record, missing role, invalid JSON, outside-root and no-write plan.

| Method | File reads | Actual file bytes read |
|---|---:|---:|
| Full content scan | 336 | 164,628 |
| Early-stopping content scan | 102 | 45,977 |
| Map + target verification | 24 | 9,309 |

Map read bytes are 79.75% fewer than early scan and 94.35% fewer than full scan; reads 76.47% and 92.86% fewer respectively. This is input bytes read, not tokens or elapsed latency. Counts include manifest bytes on each map lookup, target content, excludes directory traversal metadata/I/O; scans use preknown generated exclusion and role markers, not ripgrep or symbol indexing. Construction cost, native filename heuristics, repeated caching, OS disk/cache, edit drift, search indexes and real repo complexity are not included. Full scan finds duplicate markers; early stop assumes first match valid. Role map has privileged precomputed metadata and requires maintenance; synthetic decoys and file sizes influence ratios. No claim of speed, reduced real-world cost or universal improvement. A correct filename search may beat map. Next benchmark should include native filename lookup, rg with realistic layout, cached search, multi-role requests, actual corpus and amortized map maintenance.

## Human baseline study proposal

Pilot Sway first. Then recruit voluntarily, including novice, experienced, new-to-project and existing maintainer; report experience and hardware. Compare same application and tasks across native-only, native+metadata and native+metadata+guidance. A small formative pilot identifies failures, not statistical proof. Randomize/counterbalance tasks/order, use separate equivalent projects and record learning effects. Establish baseline before changing default; avoid mandatory live integrations. Task list: generate and build independently; find contract/test/entry/config; locate a validation failure; propose schema change without modifying production; adopt legacy layout without renaming; find safe export; resume after pause. Measure task success (independent rubric), time including setup, wrong edit, assistance, backtracking, clarity, cognitive effort, deviations; optionally SUS questionnaire with appropriate scoring. Capture anonymous observations with consent. Tree test terminology and hierarchy; card sort labels, then test a proposed taxonomy rather than assume it. Think-aloud useful for formative feedback but may distort timing; record separately. Do not evaluate individuals or collect personally identifying telemetry by default.

## Agent and technical study proposal

Follow AGENT-INTEROPERABILITY.md. Use identical workloads and acceptance checks plus compiled/runnable output, not self-reported success. Add agent-specific cases for stale metadata, unsafe operations and ambiguous roles. Compare failure classes and confidence, wall time, calls, source bytes and actual tokens separately; use paired repeated trials, distributions and uncertainty, not cherry-picked best run. Track tool versions, snapshots, host resource limits, seed if available, task budget, benchmark license. Record build/runtime, maintenance overhead, native-tool failure and lock-in separately. Protect user data, no paid requirement. Restore disposable fixtures between runs.

## Provisional acceptance checklist (not adopted)
- Every generated profile builds using native tooling with CLI removed.
- Mapping and role absence semantics validated; not overwriting native names; actual Windows and POSIX path tests including links and case.
- Every supported command follows help, exit, no-write plan and machine output contract.
- No unauthorized changes; unsafe path/role/plan drift rejected; no secrets in logs.
- Sway can locate roles and finish first build using docs without hidden manual steps; record any help requested. Establish real baseline before setting numerical speed goals.
- Agent can discover same role without proprietary adapter; test with actual local agent later, not a release claim now.
- Map under maintenance must outperform or otherwise demonstrably help versus existing search for defined workload; reject or simplify if not.
- Add new abstraction only when evidence demonstrates net value and no unacceptable trade-off; record exception/reversal.
