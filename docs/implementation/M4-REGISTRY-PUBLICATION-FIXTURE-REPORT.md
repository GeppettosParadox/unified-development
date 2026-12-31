# M4.2 — disposable Linux registry publication fixture

2026-12-30 Pacific. Experimental second increment of ADR-0025; not production adoption or public CLI publication. Code revision `62315a5255595e5c5d464fa7c52d81c06136830e`.

## Scope and implementation

- Retain the PR #34 byte-snapshot model, schema admission and deterministic review digest as the lab oracle. A private stdin/stdout bridge sends exact base64 bytes to the existing Python reference and returns plans or candidate byte maps. The Python dependency remains optional and test-only.
- The Node test fixture self-mints a private temporary Linux directory, never accepts a workspace path, uses the existing CLI `nativeWriter` and bounded descriptor-byte reader, and removes only that fixture after assertions. Filesystem scope is deliberately narrower than the reference model: at most 16 entries, 64 KiB per file (existing reader), 1 MiB bridge request, regular same-device files/directories with link refusals, strict layout. Snapshot limits are checked before obtaining the publication lock. This is not a new production filesystem abstraction.
- Preview is read-only within the initialized fixture. Recompute the reviewed digest against the current snapshot before lock/target creation. Preflight directories; create and sync an exclusive lock and operation journal; compare the locked snapshot with the reviewed before state. Create the new version directory and exact UTF-8 schema exclusively; sync directories; stage the approved index within the lock; compare actual bytes against the expected complete snapshot, old index, journal and stage. Rename only the index, sync affected directories, verify committed bytes with the model, then remove journal and lock and sync root. Failures after lock retain it and the available evidence until fixture teardown, never retry or roll back automatically.
- Deliberate scope reduction: no externally chosen root, no public command, no Windows mutation, no adoption of the proposed JSON Schema dialect/subset or registry layout, no compatibility policy or workspace integration.

## Verification

Command from repository root: `python -B lab/conformance/run_schema_checks.py` (Node 24, Python with existing pinned lab dependencies). Runner passes its own Python executable to the Linux integration subprocess; it installs nothing.

| Environment | Python groups | Node groups | Result |
| --- | --- | --- | --- |
| Linux Python 3.12.16 / Node 24.24.0 | 16 pass | 27 pass | runner exit 0; 43 pass |
| Native Windows Python 3.12.10 / Node 24.22.1 | 16 pass | 20 pass, 7 intentionally skipped | runner exit 0; 36 pass, 7 skip |

Independent 26-case customer oracle output matches on both. Existing Linux and Windows portable 36 groups include the fixed source/index/plan hash vector and numeric-wire parity. Twenty participating source/fixture blobs were checked against GitHub for the first successful revision; the one changed fixture blob matches the final code revision as well. Both environments reran after the pre-lock size-limit guard was added; no failed test group was observed. Native Windows ran an exact detached code checkout in a new disposable OS-temp clone reusing the previously isolated pinned venv (no installs or global settings changes); clean git status. Those disposable clones remain in temp. Production CLI source and dependencies are unchanged; the full prior M3 CLI suite was not rerun in this increment.

Seven added Linux test groups:
1. Three successful reviewed publications: exact original customer hash, different whitespace bytes for the next customer version, different order schema; retain prior source bytes, independently verify final index and remove lock.
2. Missing/invalid/stale review and duplicate publication refuse, no mutation.
3. Unindexed file, symlinked directory and hardlinked index refused (the bounded reader identity check is additionally exercised directly).
4. Exception checkpoint after schema write: old index, schema and journal retained, further review blocked.
5. Exception after staging: old index, stage, schema and journal retained, further review blocked.
6. Exception after committing index: new index, schema and journal retained, further review blocked.
7. Deliberate staging corruption refuses before authoritative index replacement and leaves evidence.

These are injected synchronous exceptions inside a test process, not abrupt termination, power-loss or crash-recovery certification. No concurrent writers, mount swaps, hostile same-user races, lock removal failure, exhaustive fixture limits or untrusted real workspace are tested. The lock/journal order is a candidate for further experiments, not authorization to recover real data. A self-consistent rewritten index and schema can still defeat a local self-check; a separately trusted baseline/pin is required and the registry model already demonstrates that distinction. The test fixture does not persist an independent trust anchor across operations.

## GitHub history and next gate

PR #33 merged into main at `e96bea9aba0bcddfe52257f9fb3e83b26bf212c7`; PR #34 was merged into the earlier feature branch at `95c6b9206a6c5d8c98281b785e4579fcdceb4370` after PR #33. Both are parents of the consolidation commit. The next PR targets main and preserves the approved model without attempting a direct merge into main.

Next, exercise actual child-process exit, contention, and a bounded recovery classification (old/new/ambiguous authority) in disposable Linux fixtures. Verify known independently pinned bytes across publication and manual recovery; do not add automatic recovery until its policy is reviewed. Before production integration, owner review canonical dialect (ADR-0016), authority location, exact pin/version semantics and the compatibility policy. No Windows public writer adoption, required external service, CI workflow or UI/UX tooling in this increment.

## Follow-up evidence

The [process-exit, contention and recovery fixture report](M4-REGISTRY-RECOVERY-FIXTURE-REPORT.md) adds actual SIGKILL at six named boundaries, a two-process race, conservative read-only recovery classification and an exact-pin fresh fixture salvage. The original seven tests and results above remain historical evidence. Neither increment constitutes real-workspace recovery authorization or power-loss certification.
