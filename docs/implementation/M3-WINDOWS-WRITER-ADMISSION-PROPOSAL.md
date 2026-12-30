# M3.11 — proposed Windows writer admission and acceptance gates

Status: **Option B approved for internal implementation only (ADR-0023); all subsequent acceptance gates remain separate**. Date: 2026-12-29 Pacific. Preserve ADR-0021 and ADR-0022. Current public Linux-only write guard remains. No new CLI flag, plan version, schema or dependency.

## Problem and alternatives

The fixture candidate now demonstrates exact decimal identities, scoped native metadata, operation batching, selected input closure, actual interrupted writes/recovery and controlled permission/case refusals on one Windows machine. This is not yet permission to write in a user's actual workspace. Three options:

1. Retain public Windows read-only plans, continue using disposable verification. Lowest risk, no new owner capability.
2. **Owner-approved internal development step:** build a narrow, separately opted-in *internal pilot* admission adapter for an explicitly chosen empty disposable local NTFS workspace. Keep the public CLI guard unchanged until a subsequent acceptance review. Generalize only the tested boundary; do not change generated projects or require a hosted service. The current self-minted root restriction must not be removed from existing fixtures.
3. Enable a broad general-purpose Windows writer (network/removable/non-NTFS/cloud-synced, arbitrary layouts, hostile concurrency): not supported by the evidence and outside this milestone.

Option 2 received owner approval for the internal empty-disposable-root pilot; production or existing workspace writes are not authorized. Any actual non-NTFS/multi-volume/remote fixture requiring storage or settings changes is separately authorized; do not require it in order to treat those classes as unsupported.

## Proposed narrow admission contract

| Condition | Requirement before mutation | Current evidence / gap |
| --- | --- | --- |
| Local storage | Fixed NTFS, one verified volume across exact root/ancestor chain and all participating inputs and parents. Explicitly reject unknown, different volume, non-NTFS, remote, removable, UNC/device, reparse/mount and unexpected spelling. No drive-letter-only assumption. | M3.6 control; M3.7–9 in-temp bridge; M3.11 out-of-scope distinct roots and lexical UNC. Still need actual selected-root in-scope classifier and refusal tests; non-NTFS/remote mount behavior unverified. |
| Owner scope | Explicit empty local disposable root, no production, sync/share, secrets, or existing project data. Root identity pinned for operation, exact descendant scope; no unknown external paths. | Self-minted fixture only; independently supplied roots not authorized or tested. |
| Metadata | Fresh native query via fixed installed executable/script, bounded nonce/rows/identity protocol. Exact decimal inode/device and native IDs; same native volume, ordinary objects, case-insensitive directories. Refuse helper errors, unknown facts and unsafe name forms; fresh membership stage/authority check. | Verified fixture, not hostile-path or security sandbox. Native handles close before mutations. |
| Write permission | Required directory write-access flush for all writable parents/workspace; never flush read-only source endpoints. Metadata access alone is not authorization. Do not mutate ACLs to make an apply succeed. | M3.10 write denial before mutation and restoration, parent+leaf read denial observed; leaf-only denial can allow metadata handle. |
| Review | Current operation version and exact reviewed digest; recheck directory identities and descriptor/staged bytes. Retired or changed approvals require regeneration. | ADR-0021 current init/create/register v3/export v2 verified; public `applySupported` currently platform-only and part of digest. Any change to its meaning/payload/version requires review, not a silent change. |
| Recovery | Exclusive lock/creation, no overwrite, journal/stage retained on uncertainty, manual archive/fresh plan only. Verify process-interruption boundaries and post-commit state. | Verified fixture; not power-loss durability. |
| Independence | Generated projects remain ordinary standalone builds; no new required hosted/provider service, no auto npm installation, no global settings or elevation. | Existing native build/export evidence, no new runtime dependency yet; optional Windows native helper only proposed for adoption. |

Use the current architecture's fail-closed errors (`PLATFORM_UNVERIFIED`, `FILESYSTEM_UNVERIFIED` with bounded phase/code, `PLAN_REGENERATION_REQUIRED`, `PLAN_CHANGED`, `WORKSPACE_LOCKED`, `APPLY_INCOMPLETE`, `RECOVERY_REQUIRED`). A positive plan is not proof of admission. Unknown/unsupported storage remains a refusal, not a fallback to unverified writes. No automatic unlocking, permission changes, retries, writes to shared/network storage, or unsupported silent normalization.

## Acceptance sequence (not yet completed)

1. **Completed:** owner approved the internal pilot adapter approach, not public Windows writes. Retain Linux baseline and fixture-only experiments in either case.
2. Implement root admission independently of public CLI, with deterministic selected-root scope/refusal tests and actual native control. Explicitly verify known volume type before any mutation; classify unsupported volume/path, fail closed on unavailable native facts. Preserve bounded query/identity checks and negative recovery tests. No changes to storage/network configuration; if a physical alternate fixture is necessary, obtain separate explicit scope and approval.
3. Verify native Windows and Linux CLI, labs, compiler, oracle, native standalone typed build/export, failure-before-mutation, process-interruption, manual recovery, no-overwrite. Do not claim broad applicability or power-loss certification. Record any excluded classes and reasons.
4. Run the [owner pilot](M3-OWNER-PILOT.md) for the existing read-only Windows commands now if desired; an actual owner-observed trial is a separate result. A later internal write pilot uses only empty disposable storage separately agreed with owner. Do not count automated results as human acceptance.
5. Review evidence, user friction, performance and approach. Only then request a separate explicit decision on public Windows write enablement, supported storage classes, plan version/diagnostic semantics and release/license gates. No UI expansion.

This proposes risk-limited progress rather than endless attempts to claim support for every filesystem. It does not mark M3 complete or authorize widening existing writer paths.
