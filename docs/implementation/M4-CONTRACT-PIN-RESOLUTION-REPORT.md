# M4.3 — explicit read-only contract pin resolution

2026-12-30 Pacific. Owner approved the minimal macro-authority/project pin architecture after M4.2. ADR-0026 records that decision; ADR-0016 remains proposed for exact runtime dialect/admission/validator adoption. Tested code revision `d253077ef9bb8c4087670007491b576a74876ac7`. PR #35 was still open and mergeable; extend the same PR rather than create another stacked branch.

## Implemented

`ud contract-check PROJECT [--workspace PATH] [--json]` is an opt-in read-only CLI check.

- Reuse reserved `contractPins` field of project manifest v1, not a new parallel descriptor. Each entry exactly `{contractId,version,sha256}`: portable lowercase ID, three bounded nonnegative version components, lowercase 64-digit hash. One version per logical contract ID in a project, up to 128 pins. No implicit latest, overlay, precedence trick or semantic compatibility claim. Existing numeric filesystem plans and plan/descriptor/recovery versions unchanged.
- Select standalone project explicitly. Verify local `contracts/<id>/<version>/schema.json` exact bytes against declared pin. With explicitly supplied workspace root, require project ID and exact path/identity in declared membership, then use `contract-registry/registry.json` and `contract-registry/contracts/<id>/<version>/schema.json`. Verify canonical sorted ASCII format-1 index metadata, reject duplicate/invalid entries, compare selected entry hashes and exact local/registry bytes. Allow additional versions in registry without selecting them. No parent-discovery, network or publication.
- Reuse existing strict descriptor parser/byte reader (export a parse-bytes helper) and directory identity check (export existing function). Exact child name and same-device checks for known descendants, regular single-link bounded files (64 KiB), explicit lock refusal in project, workspace and registry, selected inputs and locks rechecked. Stable diagnostic codes. Metadata and hashes returned, never schema contents. This is cooperative local read-only verification, not transactional or hostile filesystem sandbox.
- No new package dependency. Do not enable regular inspect/validate/status, registration or export for nonempty pins yet; those default gates still reject. Explicit check uses a narrowly named validation option only to admit reserved pin list for this read operation. Production descriptor mode remains unsupported. No new publication, materialization, upgrade, recovery, write permission, schema validator, production admission or generated profile changes.
- Empty pins return a no-op success with explicit empty list and registry not checked. Standalone pins are taken as independently reviewed input; without an external trusted baseline, a coherent rewrite of local descriptor and bytes cannot be detected. Managed mode checks the selected registry bytes against declared pin; unrelated registry entries' contents/unindexed files and historical trust are not fully verified. The experiment does not establish schema validity or compatibility.

## Evidence

Run from CLI directory `npm test`; from repository root `python -B lab/conformance/run_schema_checks.py` with existing pinned optional test environment. No test automatically installs runtime tools.

| Check | Linux Node 24.24.0 / Python 3.12.16 | Native Windows Node 24.22.1 / Python 3.12.10 |
| --- | --- | --- |
| Targeted new command groups | 11/11 pass | 11/11 pass in full CLI suite |
| Full CLI suite | 109 pass / 33 skip, 0 fail | 98 pass / 44 skip, 0 fail |
| Portable schema/registry lab | 51 pass, 0 fail | 36 pass / 15 Linux-only skip, 0 fail |
| Independent 26-case oracle | exact match | exact match |
| TypeScript compiler | not run; offline package cache miss | pinned actual tsc, exit 0 |

Initial Linux targeted run 11/11; full local CLI and portable lab then passed. All 43 participating local source/test/fixture blob identities match final code revision on GitHub. Native Windows exact detached checkout in disposable OS-temp clone with previous isolated pinned Python environment; CLI and lab exit 0, clean tracked checkout. Both fresh offline dev installs failed ENOTCACHED on undici-types 7.24.6; no package registry access or global dependency change attempted. Native Windows typechecked exact final source using previously isolated disposable compiler installation: TypeScript 5.9.3, @types/node 24.19.5, undici-types 7.24.6, original tsconfig with explicit typeRoots pointing to the existing pinned type directory, exit 0. Linux compiler check not claimed. Native Windows candidate/pilot tests in full CLI suite remain isolated experimental writer scopes; public write gate tested and unchanged. The Windows test clone remains in temp.

Eleven new groups (on both platforms):
1. Fixed source hash and canonical registry index hash match independent Python/Node reference vector.
2. Managed two-pin verification repeated with exact result, no mutation/source disclosure.
3. Relocated standalone project verifies with original workspace unavailable; explicit unavailable workspace fails.
4. Added newer version and ASCII prefix-ID tuple ordering do not change pinned selection; removed pin refuses.
5. Changed/missing local bytes, coherent rewritten macro entry and mismatching selected source refuse.
6. Explicit membership mismatch and project/workspace/registry locks refuse.
7. Traversal, reserved IDs, newline, noncanonical version, malformed hash, duplicate logical ID, extra fields and oversized list refuse.
8. Noncanonical/duplicate/unordered/unsupported registry metadata and escaped duplicate keys refuse.
9. Hardlinked schema and symlink/junction directory refuse on both hosts.
10. Case path alias and oversized file refuse.
11. Old inspect and export plan pin gates, invalid write flags, production refusal and empty-pin no-op.

The relocated fixture is a static independent project carrying local bytes, not a fresh pin-aware CLI source export or runtime instance-validation build. Tests use synthetic temporary roots, not real user project data. No test failures; offline install failures recorded separately.

## Next increment

Separate schema admission/runtime adapter from exact-byte integrity. Recommend the already tested bounded Draft 2020-12 profile as the initial development baseline and an established local Node validator adapter (evaluate actual dependencies, semantics and conformance before adopting; no mandatory Python runtime). Then design reviewed pin materialization, explicitly bind snapshot bytes and membership into existing plan digest/closure; version plan only if payload semantics change. Verify pin-aware export independent of workspace, stale review and recovery; do not silently admit nonempty pins into existing mutation paths. Persistent trusted pins/baselines, compatibility evaluation, cross-contract references and production lifecycle policy remain open. No automatic schema migration, public Windows write, UI workbench, provider or engine expansion.
