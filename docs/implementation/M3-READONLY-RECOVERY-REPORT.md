# M3 prerequisite — native read-only CLI and recovery regression

Date: 2026-12-29. Status: proposed development slice, not owner acceptance or Windows writer approval. Based independently on merged main (97e296970af3bf744a67e82bcaec3d5b22ced71a); reviewed draft [PR #17](https://github.com/GeppettosParadox/unified-development/pull/17) as supporting evidence, not merged it.

## Decisions and changes

- Retain the existing Node/TypeScript CLI, manifest version 1, plan formats, JSON envelope, profile pins, zero runtime dependencies, and provider-independent workflow. The canonical JSON logical authority remains agreed; the JSON Schema dialect/subset and actual contract admission remain proposals. No new schema language, dependencies or architecture policy.
- Require the directory spelling for registration to exactly match the canonical lowercase project ID; a single case-only alias formerly passed the enumeration condition on Windows. Preserve existing directory names and data; do not normalize/rename them.
- Use native path.relative to reject source-contained export targets, including case variants on Windows. This fixes the case-sensitive prefix test, not all possible alias/reparse representations.
- Existing status success codes and data are unchanged, but an observed workspace lock now adds a clear manual recovery warning even when metadata/roles validate. No automatic unlocking, rollback, journal replay or cleanup.
- Added nine portable/guarded test groups with independently authored synthetic manifest/HTML fixtures, not materialized plans or the Windows writer. Cover the four deterministic read-only operations (init/create/register/export), all four denied apply paths on non-Linux, portable Windows reserved names and traversal in descriptor role paths, exact registration/collision, junction/symlink ancestry and hardlink rejection, nested export including Windows case alias, and retained lock/staged bytes without hidden writes.
- Two Linux-only child subprocess tests call the existing internal checkpoint seam and exit abruptly (exit 93, no JS cleanup) immediately after staging or committing membership; old vs committed membership, retained journal/staging, subsequent lock denial and byte-preserving inspection are verified. No signal/power-loss claim; no new fault injection CLI flags.

## Verification

Code/test revision: d14d30cc2f05028559bef8889bc032b015be776f (tree a46ae679064f1e3333d460392c53b4d6f981162b). Linux local test checkout had the identical tree. Native Windows checkout used the exact revision with automatic CRLF conversion disabled.

| Check | Evidence |
| --- | --- |
| Linux baseline | Node 24.24.0/npm 11.21.3: 49/49, no skips/failures |
| Linux changed CLI | 58/58, zero skips/failures; nine new test groups passed |
| Linux TypeScript | Exact CLI dev lock installed with npm ci --ignore-scripts --no-audit --no-fund; npm run typecheck passed. Initial offline attempt had uncached undici-types; registry install succeeded. No dependency pins changed. |
| Native Windows changed CLI | Node 24.22.1/npm 11.19.1, 58 groups: 29 pass, 29 skip, 0 fail; test process exit 0. Seven new cross-platform groups passed including junction and hardlink tests, case-variant export and all apply denials. Two new Linux writer recovery tests skipped; other skips are pre-existing platform-specific tests. |
| Independent customer oracle | 26/26; regenerated output byte-identical to checked-in results.json |
| PR #17 probe | Re-ran its Linux probe before switching branches: eight observations consistent with report. Prior native Windows probe reported EPERM replacing held-open file; not rerun on Windows in this slice. |
| Native React/Vite/browser build | Not repeated; no profile/dependency changes. Prior M2 evidence retained. |
| Windows compiler / Windows writes / macOS | Not tested; Windows/macOS writes remain blocked. |

Reproduce from CLI directory using Node 24: `node --test test/*.test.mjs` (no deps needed). Linux typecheck: `npm ci --ignore-scripts --no-audit --no-fund` then `npm run typecheck`. From repo root: `python lab/conformance/check_customer.py`; compare with `lab/conformance/results.json` (existing Python jsonschema dependency). Windows test run used a separate newly allocated temporary Git checkout, not the owner's active projects; checkout retained for inspection. No private paths/raw logs included here.

## Remaining gate and sequence

1. Review PR #17 and this slice. Keep Windows writer disabled; probe data and read-only CLI checks are not writer acceptance.
2. Next implement a disposable writer verification harness behind internal test boundaries (not a CLI option). Exercise Windows fsync/rename/held-open-target behavior and interrupted init, create, register, export, concurrent modification, process termination and lock retention. Validate filesystem/volume and reparse coverage; explicit no-clobber and recovery semantics before requesting approval for Windows enablement.
3. Review failure semantics and candidate platform-specific writer design. No forced deletion or blind retries after EPERM; preserve old authority and stage, require renewed review. Adopt no new native dependency without evidence. Recovery policy changes/enablement require owner approval.
4. Run the first-use owner pilot separately; record human outcomes and friction. M3 remains open; no public release, license choice, production contract verification, hostile race or crash/power-loss certification. No UI, experimental engine or design workbench work was introduced.

See [CLI usage](../../projects/development-ecosystem/cli/README.md), [M3 pilot](M3-OWNER-PILOT.md), [M2 report](M2-REPORT.md).
