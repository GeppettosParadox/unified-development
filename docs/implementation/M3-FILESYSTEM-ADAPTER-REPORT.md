# M3 prerequisite — strict filesystem adapter

Date: 2026-12-29 (Pacific). Status: implemented on draft branch; Linux regression and Windows observation/guard verified. Not Windows writer approval, a new ADR, or power-loss certification.

## Changes

Continues draft PR #19, stacked on #18, with #17 as earlier evidence.

- Internal `src/writer-fs.ts` separates mutation primitives (exclusive file creation and fsync, directory creation/flush, manifest rename, journal/lock removal) from reviewed plan/membership logic. No new dependency, schema/manifest/plan format, CLI flag, or automatic recovery behavior.
- Explicit `observeDirectorySync` result includes host platform, required flag availability, failure phase (open/sync/close), sanitized OS error code, and strict usability. Only Linux with both required flags and successful open/sync/close is eligible; the observational read-only fallback on other platforms never authorizes writes. No assumed support based on OS alone.
- Preflight strict directory sync after plan digest revalidation and before target or lock creation (current destination parent and workspace directory, where applicable); unavailable support returns `FILESYSTEM_UNVERIFIED` (exit 1). Plans remain read-only and unchanged; `applySupported` remains a platform gate, not a volume or durability guarantee.
- Existing mutation checkpoints and directory/file flush requirements remain in place. Native failure phase/code are attached to incomplete/recovery diagnostics without raw paths. Lock/journal retention and partial-target preservation remain manual. A final flush failure after lock removal reports uncertainty rather than inventing a retained lock.
- Injected adapter tests exercise actual CLI writer orchestration on Linux; they are not CLI options. The public apply/export platform guard runs before the adapter is consulted, and the native mutation primitives independently refuse non-Linux. No experimental write bypass on Windows.

## Verification

Code revision `267e62fff938935aadffed28b141b5cd640686f5`; tree `77908897ce519862644d5724643844fb9f16db4c`. Linux local commit has identical tree. Native Windows used that exact code revision in a separately allocated temporary clone (CRLF conversion disabled). Existing user projects were not modified. Test fixtures removed by harness; clone retained.

| Check | Linux Node 24.24.0 | Windows Node 24.22.1 |
| --- | ---: | ---: |
| CLI suite | 71 pass, 0 fail, 0 skip | 32 pass, 0 fail, 39 intentional skips |
| New adapter groups included above | 13 pass | 3 pass, 10 Linux-only skips |
| Independent filesystem lab | 14 pass, 0 fail, 0 skip | 14 pass, 0 fail, 0 skip |
| Independent schema oracle | 26/26, output byte-identical | Not rerun |
| CLI TypeScript compiler | Passed with pinned dev lock | Not run |

All test process exit codes 0. Offline npm install initially failed ENOTCACHED (undici-types); ordinary locked install with scripts disabled succeeded, then actual TypeScript check passed (rerun after final source edit). No pins changed. Native React/Vite/browser integration not rerun; profiles and dependency pins unchanged.

Native adapter capability observation:

| Field | Linux | Windows |
| --- | --- | --- |
| requiredFlags | true | false |
| phase | complete | sync |
| code | null | EPERM |
| usable | true | false |

The Windows fallback directory open succeeded but **fsync** failed; neither absent flags nor the failure was considered usable. Independent lab separately reproduced Windows held-open replacement EPERM and original/staged/journal preservation; Linux replacement succeeded. These are host/fixture-volume observations, not general filesystem claims.

### Actual writer fault tests

- Preflight failure for init/create/register/export leaves untouched targets and no new lock; separate check verifies both managed parent/workspace checks.
- Linux native exclusive file creation rejects an existing file without clobber; strict directory probe rejects a symlink.
- Late directory sync failure after lock creation retains lock and old authority even before the journal exists.
- Injected replacement EPERM during managed create preserves old manifest, complete stage, journal, and blocks another operation. No retry or forced unlink.
- Injected post-replacement directory flush failure during register preserves committed manifest, existing project bytes, and journal; stage is gone because replacement occurred.
- Injected export failure preserves source and partial destination; retry refuses overwrite.
- Cleanup journal-removal denial reports recovery required and retains the lock. A final sync failure after lock removal also reports recovery required, without claiming a lock exists.
- Windows executes three portable adapter groups, including actual native observation, missing-directory sanitized result, and refusal of all four writer entry points before injectable adapter is consulted. Native mutation primitive refusal was also asserted. No Windows actual writer mutations performed.

Reproduce from repository root: `node --test projects/development-ecosystem/cli/test/*.test.mjs`, `node --test lab/conformance/writer-verification.test.cjs`. Typecheck from CLI directory: `npm ci --ignore-scripts --no-audit --no-fund`, `npm run typecheck`. Oracle: `python lab/conformance/check_customer.py` (existing jsonschema dependency); compare to checked-in `lab/conformance/results.json`.

## Remaining decision and next gate

Strict preflight is conservative; a successful flush is not proof against power loss or hostile races. It only verifies the observed operation on the selected existing directories; newly created directories may still fail later. Reparse tags beyond tested junctions, other volumes, UNC/shared/synced paths, ACLs, full Windows writer semantics, and macOS remain unverified. Existing local cooperating writer trust model remains unchanged.

Next: investigate and test a native Windows directory durability mechanism in a disposable lab (not a production dependency or a writer bypass). If no equivalent guarantee can be verified, present the owner with the choice to keep Windows write-disabled or explicitly adopt a different recovery promise; no weakening or enabling without approval. Candidate mechanisms need independent native evidence before being incorporated. M3 owner pilot and release remain pending.
