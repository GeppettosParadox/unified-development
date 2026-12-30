# M3.13 — selected-root interruption recovery and independent typed build

Date: 2026-12-29 Pacific. Based on merged PR #30, main `9f4904275a83426fe418de4ace86b295e46d8bcb`. ADR-0023 remains unchanged.

## Scope and test design

Tested test-harness revision: `923a34c8a8091bb9206972dcc32673bc1d4538c5` (tree `97aed9dd8bc8976fefb165406edccb24a95c2b66`). No production CLI, adapter, schema, lock format, dependency, or policy change.

- Two native child-process tests run reviewed init and managed static creation through the selected-root API, terminating via `process.exit(93)` at membership-staged or membership-committed. This skips callback cleanup; it is process-exit evidence, not sudden power loss or externally forced process kill.
- Parent owns both fresh named disposable roots. Inspect authoritative membership, journal and staged manifest (present before commit, absent after), verify complete project and nonempty pilot refusal. Explicit manual salvage of the two known static profile files into a different admitted empty root uses exclusive copying, file checks and a newly reviewed v3 registration. No replay of a stale review or lock, no automatic unlock, no reopening occupied root. Assert that the original authority, retained journal/stage and project bytes remain unchanged.
- Reuse the established Windows smoke script with an explicit test-only `--selected-pilot` option (not a CLI flag). Generate static and typed source, install pinned dependencies with scripts disabled, run TypeScript positive/negative check and Vite build, review/export exact source bytes excluding node_modules/dist. After the pilot callback ends, move the delivery outside the original root and archive the original root under a different name. The test-only cache is in the disposable parent; reinstall offline, build, verify the local HTTP preview and emitted JS asset with no original source path available. The default self-minted fixture smoke remains available.
- Only test-harness-owned temporary data is created/archived/removed; no real or existing project, host policy, ACL or storage configuration changes. The pilot itself retains output. No public Windows enablement.

The salvage demonstration is deliberately narrow: before any real recovery, stop other writers, inspect and retain evidence, distinguish an incomplete project from a verified complete project, and do not treat staged membership as authoritative. A user-selected nonempty root remains inadmissible, even if its lock is manually removed. The demonstrated alternative is a fresh empty disposable root with copied, independently checked project files and a new registration. Do not generalize the two-file copy to arbitrary projects, damaged output, or a production recovery command.

## Results

| Environment / command | Result |
| --- | --- |
| Linux Node 24.24.0: `node --test projects/development-ecosystem/cli/test/*.test.mjs` | 131 groups: 98 pass, 33 skip, 0 fail |
| Linux independent writer and boundary suites | 35 pass, 0 fail |
| Linux customer oracle | Byte-identical to checked-in 26-case results |
| Native Windows Node 24.22.1: `node --test projects/development-ecosystem/cli/test/windows-writer-pilot.test.mjs` | 7 pass, 0 fail, 0 skip; both exit checkpoints and fresh-root manual salvage verified |
| Native selected-pilot build and independent export smoke: `node projects/development-ecosystem/cli/test/windows-native-smoke.mjs --selected-pilot` | Exit 0; static roles, pinned install, tsc positive/TS2322 negative, Vite build, exact bytes, offline relocated rebuild, HTTP/JS and original archive all verified |
| Native default fixture smoke (no mode argument) | Exit 0; original generation/build/relocated offline HTTP smoke remains successful |
| Native Windows full CLI | 131 groups: 87 pass, 44 skip, 0 fail; all 7 selected-pilot groups passed again |
| Native Windows independent writer and boundary labs | 35 pass, 0 fail |

All listed verification commands exited 0 on the exact code revision; no test failure or retry was observed. The native targeted suite is a subset of the full CLI suite, not seven additional unique tests. No TypeScript source changed; M3.12 native CLI compiler result remains applicable to the unchanged source tree. The generated typed project compiler was exercised in both smoke variants. All native test commands ran against a fresh exact-revision clone in OS temp; test parents were cleaned by their harnesses and the disposable checkout was retained.

## Remaining gates

Owner-observed acceptance is separate from automated testing. This slice does not demonstrate all possible recovery states, arbitrary project data salvage, hostile concurrency, power-loss durability, remote/removable/non-NTFS/cross-volume in-scope refusal or macOS writes. Initial npm install requires registry access or a populated cache; independent rebuild uses an isolated offline cache and ordinary toolchain. No mandatory provider or paid service. Review native adoption, supported classes, admission friction, and possible public plan support/diagnostic changes separately before any public Windows write enablement. No M3 completion claim.
