# Project A — comparative gaps (Round 1)

Legend: D = documented relevant capability; P = partial/adjacent capability; U = unassessed, not absence. This matrix compares focus, not winners; sources in linked reports. No benchmark scores.

| Requirement | Cookiecutter | Copier | Yeoman | Nx | Backstage | Proposed A |
|---|---|---|---|---|---|---|
| Scaffolding | D | D | D | D | D | Core |
| Template version updates | U | D | U | P | U | Plan later; no overwrite |
| Fragment composition | P | P | D | D | P | Core capability graph |
| Project relationship discovery | U | U | U | D | D catalog | Declared roles first |
| Architecture gates | U | U | U | D | P | Basic structure gate |
| Optional standalone generation | D | D | D | P | P | Required; test isolated |
| Progressive contract lifecycle | U | U | U | U | U | Explicit config; full contract gates deferred |
| User-visible task/status metadata | U | U | U | P | D | Derived GitHub portal |

Sources: [scaffolding and workspaces](../workstreams/scaffolding-workspaces.md), [platform and agentic](../workstreams/platform-and-agentic.md).

## Decision matrix (recommendations, not final ADRs)

| Responsibility | Proposed approach | Evidence/gate |
|---|---|---|
| Local scaffolding | Create small deterministic fragment resolver, compare with adopting Copier or Yeoman | Need test of overwrite refusal, selected paths, template versioning, native toolchain and output portability |
| Package install/build | Adopt standard package manager/compiler; profile-specific | Lockfiles and exact command in each project; no custom package manager |
| Workspace role discovery | Integrate declared manifest; optional discovery later | Static/TS projects and arbitrary existing mapping fixtures |
| Existing-project adoption | Observe/map before mutation; defer migrations | Dry-run report and verify unchanged original files |
| Schema validation | Integrate an established JSON validator candidate; not handwritten comprehensive standard | Pin dialect/keyword subset; conformance fixtures |
| Compatibility governance | Extend with immutable baseline, separate compatibility and version checks | Negative tests including removal, formerly optional required, invalid references and baseline tampering |
| Diagnostics | Adopt common structured records; consider OpenTelemetry optional | Machine-readable diagnostics, no secrets |
| Dashboard | Generate static approved data snapshot from repo | No extra state; review public content; no browser tokens |
| Benchmark infrastructure | Defer advanced engine; use repeatable scripts and pinned fixtures | Same environment/workload and functional parity first |

## MVP acceptance gates

1. Safe workspace init and two selected profiles; reject collision and traversal, preserve existing files.
2. Each generated project has explicit manifest and capability mapping, runs independently with own declared build prerequisites.
3. Inspect/validate reports deterministic output and invalid config yields nonzero exit; document what is advisory.
4. Prototype/draft/production settings do not weaken baseline protection; don't claim full governance, schema inference or migration execution in v0.1.
5. Run smoke tests in clean directory, with exact commands recorded; Windows behavior separately verified or flagged untested.
6. Publish installation and example usage; no benchmark claim until measured.
