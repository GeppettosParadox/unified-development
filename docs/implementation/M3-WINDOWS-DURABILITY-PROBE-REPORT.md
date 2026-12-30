# M3 prerequisite — native Windows directory flush feasibility

Date: 2026-12-29 (Pacific). Status: experimental native evidence, not CLI enablement, a new ADR or proof of equivalent power-loss durability. Continues draft #20 (strict adapter), #19 (writer lab), #18 (read-only CLI), and #17 (initial observations).

## Problem and source review

Prior Node read-only directory opens succeeded but flushing returned EPERM. The Windows-specific question was whether access mode, not directory support itself, was responsible.

Authoritative Microsoft documentation reviewed:

- [FlushFileBuffers](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-flushfilebuffers) requires a handle with GENERIC_WRITE.
- [CreateFileW](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-createfilew) explains directory handles using BACKUP_SEMANTICS, OPEN_EXISTING, reparse-point flags, normal access checks and write-through behavior. It also notes hardware write-through limitations. The separate [Directory Handles](https://learn.microsoft.com/en-us/windows/win32/fileio/obtaining-a-handle-to-a-directory) list does not enumerate FlushFileBuffers, so we do not interpret observed success as a general directory durability contract.
- [MoveFileExW](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-movefileexw) describes replacement and write-through, including flush behavior for copy/delete moves. This is not a substitute for flushing every directory mutation in the existing writer. No cross-volume copy allowed in the probe.
- Whole-volume handles would require broader privileges and scope per CreateFileW documentation; excluded. No volume/disk handles, elevation requests, backup privilege changes, power-loss tests or changes to host settings.

## Experimental implementation

Two isolated scripts in lab/conformance; neither imported into or callable from the CLI. Each creates unique OS temporary fixtures, uses only its own generated files/directories, cleans them afterward and publishes no raw paths. No user project mutations, mandatory dependency, package installation, or production code changes.

1. [windows-durability-probe.ps1](../../lab/conformance/windows-durability-probe.ps1): existing Windows PowerShell and inline C# P/Invoke to observe documented Win32 APIs. No additional installed native helper. Control regular-file flush, directory flush with access modes and write-through flag, and same-volume replacement/no-clobber/held-open denial. The probe requires its control and move consistency invariants to hold; negative observations are not failing tests.
2. [windows-node-directory-probe.cjs](../../lab/conformance/windows-node-directory-probe.cjs): repeat using Node alone; test regular-file control and directory O_RDONLY/O_WRONLY/O_RDWR; when write-only succeeds, rehearse eleven successful directory flush checkpoints covering workspace/project creation, lock, journal, stage, manifest replacement and lock removal. Each checkpoint checks lstat/fstat directory identity in its cooperative fixture. Does not model the actual CLI writer, hostile path races or recovery after power loss.

## Native Windows results

Host: native Windows PowerShell 5.1.26100.10248, Node 24.22.1, tested temporary volume NTFS/fixed. Exact native code revisions: Win32 probe `3390ec3fad03acfb6303f56b8568ebb8f2a0ae3e` repeated at `52f7ecd02a6c7401f2afec5ddf3fd82a401f0edd`; Node checkpoint sequence `894e4d2e046a43112c5b52176457a39f4415b537` (tree `a1da86452ae85c464f3fb03dd2150d93572d601f`). Separate temporary Git checkouts with CRLF conversion disabled, retained for review; fixture roots cleaned.

| Primitive (Win32) | Outcome on both probe runs |
| --- | --- |
| Regular file GENERIC_WRITE flush control | Success |
| Directory GENERIC_READ flush | Failed at flush, Win32 5 (access denied) |
| Directory GENERIC_WRITE flush | Success |
| Directory GENERIC_READ + GENERIC_WRITE flush | Success |
| Directory WRITE_THROUGH + GENERIC_WRITE flush | Success |
| Directory WRITE_THROUGH + GENERIC_READ/WRITE flush | Success |
| WRITE_THROUGH move without replacement onto existing name | Refused, Win32 183; old and stage preserved |
| WRITE_THROUGH move with explicit replacement | Success; new bytes authoritative, stage consumed |
| WRITE_THROUGH replacement while destination held open without delete sharing | Refused, Win32 5; old and stage preserved |

All nine observations returned on each Win32 run; safety invariants held, probe exit 0. Directory handles were opened with BACKUP_SEMANTICS and OPEN_REPARSE_POINT; no privileges enabled.

| Primitive (Node-only, both runs) | Outcome |
| --- | --- |
| Regular-file O_WRONLY control | Success |
| Directory O_RDONLY | EPERM at sync |
| Directory O_WRONLY | Success |
| Directory O_RDWR | Success |

Node O_SYNC was not exposed as a nonzero flag on this host; no write-through Node flag variant ran. Final Node sequence completed all eleven checkpoint flushes; final manifest was new bytes, stage and lock absent, project bytes preserved. All four observations and sequence completed, exit 0.

**Key finding:** native Node write access is sufficient for observed directory fsync on this Windows NTFS fixture volume, without a PowerShell/C# helper or third-party package. Earlier EPERM depended on read-only handle mode. This is feasibility, not proof of directory-entry persistence under crash or power loss, nor a general Windows guarantee. The independent Win32 probe confirms the access-mode distinction and conflict preservation independently of Node's wrapper.

## Regression evidence

No production files changed. Linux Node 24.24.0: CLI 71 pass, 0 fail/skip; independent writer lab 14 pass, 0 fail/skip; customer oracle 26/26 byte-identical. Native Windows CLI on first probe revision: 32 pass, 0 fail, 39 intentional platform skips, exit 0. Node syntax check passed on Linux; Windows-specific probes intentionally not run there. Compiler and native browser build not rerun.

## Next gate

Prefer a small Windows-specific candidate using existing Node O_WRONLY directory handles, checked identity/type and strict failure reporting. No mandatory native helper, new dependency or weaker flush promise is proposed. Establish actual writer orchestration in disposable fixtures, including interruption and external modification, link/reparse ancestry, stale review, lock retention, file replacement denial and cleanup. Absent Linux O_DIRECTORY/O_NOFOLLOW must not silently become equivalent on Windows: candidate path handling and trust assumptions require separate verification, including residual race limitations. Test Windows safety gates before owner approval for enablement; retain Linux behavior and production platform guard until then.

Reproduce on native Windows from repo root (no administrator access needed for intended fixture, ordinary process execution policy applies):

```powershell
.\lab\conformance\windows-durability-probe.ps1
node lab/conformance/windows-node-directory-probe.cjs
node --test projects/development-ecosystem/cli/test/*.test.mjs
```

Do not bypass local execution restrictions or publish private path-bearing logs. M3 remains open: actual adapted writer verification, supported filesystem boundary, owner pilot and explicit approval to enable Windows. No public release.
