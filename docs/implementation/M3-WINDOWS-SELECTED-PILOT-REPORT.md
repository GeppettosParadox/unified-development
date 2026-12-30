# M3.12 — internal Windows selected-root writer pilot

Date: 2026-12-29 Pacific. Owner approved Option B (ADR-0023), limited to an internal experiment on an explicitly selected empty disposable fixed local NTFS directory. No permission to write in existing or production workspaces, no public Windows writes, no M3 acceptance.

## Implementation

Tested code revision: `384898b47829055b517b86d9e94002e3db9b6987` (tree `6697149f10858a66361b462d2812b68f72207553`), based on merged PR #29.

- Keep the existing fixture scope and cleanup intact. A separate internal `withWindowsWriterPilot(root, ack, callback)` requires the literal acknowledgment `empty-disposable-local-ntfs`, an exact absolute drive path, and an existing directory named `ud-win-pilot-<token>` (1–48 lowercase ASCII alphanumeric/hyphen characters, starting alphanumeric).
- Before Node filesystem inspection of the selected path, the read-only native helper queries drive type and ordered ancestors, rejects reparse points/non-NTFS and unsupported case mode, and returns bounded canonical exact IDs. Match native and Node identities, repeat query, pin the root, check exact realpath and emptiness. No helper fallback. Existing fixture mode remains the default; pilot scope is explicitly passed, not a public CLI flag.
- Share reviewed plan/apply and export orchestration, scoped paths, fresh batched preflight, write-access directory flush and exclusive writer primitives. Freeze the synchronous pilot facade; do not expose raw writer through it. Retain all selected-root results and recovery evidence; no automatic cleanup or reopening nonempty roots.
- No changes to schema or dependency versions, current init/create/register v3 and export v2 with decimal-string identities, reviewed digest semantics, or public Linux-only write support. No host policy, ACL, volume, mount, or installed package changes.

The explicit root naming and literal acknowledgment are friction intentionally selected for this internal experiment; neither is evidence of owner identity or security isolation. This is not a hostile concurrency or power-loss guarantee. The test harness creates its own nested disposable root, uses the same internal API and removes only its owned parent after assertions. No user production workspace is touched.

## Verification

| Environment / check | Observed result |
| --- | --- |
| Linux, Node 24.24.0, full CLI suite | 129 groups: 98 pass, 31 skip, 0 fail |
| Linux independent writer and boundary labs | 35 pass, 0 fail |
| Linux independent customer oracle | 26 cases, byte-identical results |
| Native Windows, Node 24.22.1, CLI locked dev dependency install | Exit 0, scripts disabled, isolated cache |
| Native Windows CLI TypeScript compiler | Exit 0 |
| Native Windows full CLI regression and pilot groups | 129 groups: 85 pass, 44 skip, 0 fail; all 5 pilot groups passed |
| Native Windows independent writer and boundary labs | 35 pass, 0 fail |
| Native Windows existing-volume observations | 2 pass, 0 fail (3 fixed NTFS roots, 1 other; foreign paths refused by fixture lexical scope) |

All commands exited 0; Windows execution used a fresh disposable exact-revision checkout. Positive selected-root workflow exercised init, static and typed creation, registration, exact-byte typed export, public guard refusal, external sentinel preservation, retained output, closed callback rejection and nonempty-root refusal. Negative tests exercised wrong acknowledgment, ordinary/uppercase/relative name, occupied root, distinct fixture adapter, actual junction and missing native helper before callback. Staged interruption retained journal, staged bytes and old authority, refused a second mutation; no automatic cleanup/reopen. The positive workflow made 8 operation-level helper calls checking 99 rows (12.724 s of helper time), excluding the two initial root queries; descriptive, not a performance benchmark. Existing paired serial/batched regression remained output-equivalent (16 vs 6 calls, 152 vs 64 rows). No failure or retry was observed on this exact revision. The Windows disposable checkout/cache was left in OS temp; only the harness-owned selected-root test parents were cleaned.

## Remaining gates

Selected-root admission is not a public release decision. Actual in-scope unsupported/foreign volume and remote cases are not established by earlier out-of-scope observations; do not change storage or network configuration to obtain such fixtures without separate scope. Earlier M3.10 ACL/case findings and M3.9 process-exit findings remain fixture-specific. This slice adds selected-root recovery via injected staged interruption; actual abrupt process exit and manual recovery on the selected-root entry, standalone typed build/rebuild from its own export, and independent owner-observed acceptance are additional checks. Existing native fixture build and recovery observations are not substitutes for these. Review UX friction only at CLI level, implementation evidence and remaining limitations before considering any public write admission or plan semantics change.
