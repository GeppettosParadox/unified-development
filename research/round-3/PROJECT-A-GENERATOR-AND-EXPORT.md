# Project A — generator and export architecture proposal

Status: lab proof only. No production CLI or approved manifest syntax. Experiment script is not a reusable generator library. Proposed choices implement ADR-0001–0008, 0017/0019 proposals, 0020 without implying approval.

## Candidate workspace layout (semantic roles, not requirement)
```
workspace/
  workspace.json               # profile policy, members, versioned shared references
  globals/
    contracts/                # logical contract authority; exact layout/dialect open
  projects/
    example/
      project.json            # profile/version, roles, pinned contracts, exceptions
      package.json            # native package metadata when necessary
      src/                   # only if profile or framework requires
      ...
```
Standalone project has its local manifest and native build; external references resolved on export. Existing folder layouts may map roles to framework-native paths, not be moved. Root globals are versioned authority, not a mandatory runtime import. Single logical contract authority is not yet a finalized file format.

## Smallest viable capability plan
- static: HTML entry and local manifest; no npm, React, bundler, DB, validator, paid service. Add CSS/JS as requested.
- typed: native package manifest + TypeScript entry; choose pinned compiler/checker before MVP (lab Node strips types; no tsc available). Do not label Node syntax check as type checking.
- future: frontend framework, API, persistence, query cache, auth, telemetry as separately selected profiles/providers. Capability requirements and conflicts must be declared.
- Build where native tooling expects; profile decides physical layout. No external generator, plugin code or package installation in plan phase.

## Plan → apply → inspect → export
1. Validate profile IDs/version, project name, declared role mappings and capability constraints. Compute stable plan with sorted relative paths, input manifest digest, expected contents, native command arguments and dependency changes.
2. Show plan; enforce new target directory. For lab fixture restrict lowercase ASCII project names, Windows reserved names, case-insensitive collision, fixed file allowlist, no existing target. Future production: check logical and real paths, every ancestor/symlink/reparse point, traversal, alternate path syntax, Unicode collisions, reserved names, path length, concurrent race and recovery; absolute root chosen by user; never overwrite existing files. Node fs reference https://r2.nodejs.org/dist/latest-v24.x/docs/api/fs.html.
3. Exclusive file creation and atomic/staged write strategy; record partial failure with rollback plan limited to files we own. Lab uses exclusive writes, mkdir new target, trusted temp root; not race-safe production sandbox. Inspect/adopt existing project is read-only; write changes only when separately approved.
4. Delegate builds/resolution to native command with explicit cwd, no shell interpolation, declared toolchain. Record outputs, error code. Validate static site content and accessibility later via browser; current lab tests file selection only.
5. Independently selected output type: source archive or runnable artifact. Include contract snapshot, profile provenance, dependency closure, native manifest and lock, instructions and licenses as appropriate. Reject absolute paths, external symlinks and workspace-only references that cannot be resolved. Use approved artifacts only. Export to fresh target; no destructive modifications to source workspace.

## Export examples and local evidence
- Native pnpm deploy --prod produced a runnable directory with only selected runtime provider; after moving workspace/store, launch still passed. In 11.25 fixture generated dependency points to absolute original source path, so clean offline reinstall fails after moving source.
- Source variant packs local dependency, references file:vendor/r3-shared-1.0.0.tgz, records lock, copies only source/manifest/lock/vendor into new directory, then builds/runs offline with fresh store. Passes one toy graph; excludes dev and unused providers. Runtime must already be installed.
- Separately, copied generated typed dependency-free project ran after workspace deletion in isolated test. Not general proof of framework portability.

## Export acceptance matrix
| Condition | Runnable target artifact | Rebuildable source |
|---|---|---|
| launch with declared runtime on same target outside macro root | required | required after build |
| clean install from native lock after moving root/store | not necessarily required | required |
| all required package artifacts supplied or access described | required pre-materialized | required |
| no secret/private source paths | required; current pnpm fixture fails clean-path manifest criterion | required |
| no undeclared external services | required | required |
| development tooling | exclude unless explicitly required | preserve needed build/test/toolchain deps |
| target architecture/OS/runtime | explicit | explicit supported rebuild environments |
| migration/version updates | not automatic | native changes reviewed |

Vendor source/archives only when required and permitted, don't confuse a deploy artifact with source distribution. Emit explicit mode and provenance. No publication or external service required. Use frozen lock when possible. Reproducibility and Windows/other OS behavior require additional tests.

## Test gate before v0.1 implementation
Lab passed 8 checks (see fixtures). Next: formal manifest, CLI commands, profile revision and lifecycle policy, static browser smoke, proper tsc build/negative type checks, repeat on Windows, read-only adoption fixture, nested internal graph, incompatible peers/optional/target deps, hostile paths/symlinks and concurrency, partial write failure recovery, license review. Approval required for definitive choices. No promise of arbitrary stack support today.
