# M3.11 — existing volume boundary observations

Date: 2026-12-29 Pacific. Follow-up to [M3.10](M3-WINDOWS-NATIVE-PERMISSION-CASE-REPORT.md); based on PR #29 head `5f786a9fe8e2de72c278c4019070b817b36e1ca5`. Final explicit probe revision `a128749d40c087d7541bda1892b6d6d657857223`, tree `267b5fc1f426aee85c5389797b9e8585d13e1014` matched local staged tree. No production CLI, native preflight bridge, descriptor/plan/journal, dependency, host config, permission, mount, drive or network-share change. Public Windows and macOS writes remain disabled.

## Scope

The [explicit volume probe](../../projects/development-ecosystem/cli/test/windows-volume-boundary.mjs) is excluded from ordinary `*.test.mjs` runs. Native Windows desktop, Node 24.22.1, exact disposable checkout with CRLF conversion disabled. Read-only inventory via .NET DriveInfo and native GetVolumeNameForVolumeMountPointW; fixed ready roots only queried for format and private volume GUID. Non-fixed (including mapped network) roots not queried for format/readiness or traversed. No root labels, drive letters, GUIDs, capacity, private paths or source contents are logged. No file creation outside the existing self-minted OS-temp writer fixture. No volume handles, no mounting, no actual UNC connection, no access to other volumes' directory contents.

For actual distinct fixed roots (volume GUID different from current temp volume, not simply a different drive letter), test refusal at both the Node wrapper and direct PowerShell bridge. The bridge rejects the outside-fixture path lexically before opening a handle there. No claim of format-based in-scope rejection; the scope is intentionally not widened. Synthetic namespace and UNC inputs are tested for lexical refusal, not real network filesystem operation. Same-volume positive fixture control and fixture cleanup also asserted.

## Verification

Initial revision `b65b3fcbb66f75e4c48dcd645d0561cc16991361` failed before tests because PowerShell emitted a diagnostic on stderr while inventory exited zero. Kept the strict diagnostic check; process-local progress preference disabled in final revision, no machine policy or configuration changed.

Final explicit probe: **2 pass / 0 fail / 0 skip** (exit 0). Inventory: 3 ready fixed NTFS roots including temp, 1 ready fixed other-format root (FAT32, confirmed in separate read-only DriveInfo inventory); no unknown fixed roots or non-fixed mapped roots reported. Actual native volume GUID comparisons established 2 distinct NTFS roots plus 1 distinct non-NTFS root outside the temp volume. Both Node and PowerShell lexical boundaries returned PATH_OUTSIDE_FIXTURE for all three. Same-volume control succeeded; three synthetic unsafe namespace/UNC inputs returned REQUEST_INVALID at both boundaries. Both self-minted roots verified absent after cleanup. No foreign root content enumerated or written, no UNC connection attempted. Actual in-scope non-NTFS format checking and remote-volume support/refusal remain unverified.

| Unchanged regression | Linux | Native Windows |
| --- | --- | --- |
| CLI (124 groups) | 97 pass / 27 skip / 0 fail | 80 pass / 44 skip / 0 fail |
| Independent writer and classifier labs | 35/35 | 35/35 |
| Customer schema oracle | 26/26 byte-identical | not rerun |
| CLI TypeScript compiler | not rerun (no TS changes) | not rerun (M3.9 passed) |

Linux suite and oracle on initial probe revision; native ordinary suite and labs on initial probe revision. Final probe correction only changes its explicit script's process-local progress setting, excluded from standard tests; no CLI or lab implementation delta.

Reproduce from repository root on native Windows:

```powershell
node projects/development-ecosystem/cli/test/windows-volume-boundary.mjs --observe-existing-volumes
node --test projects/development-ecosystem/cli/test/*.test.mjs
node --test lab/conformance/writer-verification.test.cjs lab/conformance/windows-boundary-evidence.test.cjs
```

## Boundaries and next work

Independent volume GUID observations distinguish the actual fixed roots from the fixture volume, but do not validate an actual cross-volume write, a fixture on non-NTFS, a mounted folder that changes volume under the root, or a real remote filesystem. Inventory and lexical tests are not proof of in-scope native format checks. Do not place tests on unknown drives (including potentially system-related FAT32 volumes), attach storage or map shares without separate owner permission. The [admission criteria proposal](M3-WINDOWS-WRITER-ADMISSION-PROPOSAL.md) sets an explicit narrow candidate policy and decision gates; this slice does not approve runtime adoption, user-selected roots or M3 acceptance.
