# M3.7 — approved isolated Windows native-preflight prototype

Date: 2026-12-29 Pacific. Owner explicitly approved this **experimental** approach following M3.6 / PR #26; see ADR-0022. Branch based on merged main `1c54b08fe71bc253ac192a7744ac316ef23878f4`. No public Windows write enablement, mandatory new dependency, host configuration change, accepted runtime adoption decision or M3 closure.

## Implementation

- [Node bridge](../../projects/development-ecosystem/cli/src/windows-native-preflight.ts), [native read-only query](../../projects/development-ecosystem/cli/src/windows-native-preflight.ps1), and [tests](../../projects/development-ecosystem/cli/test/windows-native-preflight.test.mjs).
- Explicit internal option `withWindowsWriterFixture(callback,{nativePreflight:true})` for the existing self-minted temporary fixture, fixed for its lifetime. No CLI flag, public writer path or user-selected helper script/root. Default candidate and public CLI retain prior behavior without invoking PowerShell.
- Node constructs an ordered, complete ancestor chain from the drive root to each requested existing directory or file below the exact fixture spelling. Pre-snapshot with bigint lstat; reject unsafe/non-local lexical paths, link/type/identity problems, hardlinked files or device mismatch. The bridge uses the installed Windows PowerShell executable at SystemRoot/System32/WindowsPowerShell/v1.0/powershell.exe and a fixed script derived from the module location. No shell interpolation; noninteractive, no profile, no execution-policy override; ASCII escaped JSON stdin with protocol version, random nonce and bounded request length, path length, row count and timeout (15s), 64 KiB subprocess output limit. Inherited local process environment is trusted, not a security sandbox.
- Native script independently bounds input, checks temp fixture naming/location, exact ordered ancestor chain and lexical scope, fixed drive root and NTFS format, native reparse attributes/tag, ordinary object kind, case-sensitive query flags zero on directories, exact nonzero low-64-bit file ID with zero high bits, same native volume serial across the batch. Opens only read-attribute file/directory handles with OPEN_REPARSE_POINT (no volume handles or mutations). Closes all handles. Returns only indexed kind/identity/volume facts and request nonce internally, not path strings. M3.6 verified those documented native queries on this host.
- Strict Node verifier checks canonical compact JSON (reject duplicates, malformed/extra fields and noise), success/version/nonce/row count/order/kind, bounded canonical decimal strings, identity equality and single volume. Reject timeout, unavailable helper, native query error, unexpected protocol or mismatch. Re-snapshot every queried entry after the subprocess, matching Node device/inode before and after. Never publish raw IDs, paths, serials or subprocess logs. The read-only native script is not itself an authentication mechanism; directly running it is an observation, not permission to write.
- Actual init/create/register reviewed parent/workspace preflight and existing source directory for export plus destination preflight invoke this native check in opt-in fixture mode. Before replacing the membership manifest, batch native query on both existing stage and authority (including their ancestors), re-read their identity and bytes after the bridge and preserve on mismatch. Existing Node exclusive writes, per-primitive cooperative path checks, directory flush and recovery semantics remain unchanged. New child files/directories are not individually native-queried on every primitive. This is deliberate bounded experimental scope; no claim of eliminating path races or full source-closure/native ACL admission.
- Existing public platform guard still runs before any writer injection. A native helper error before initial mutation produces FILESYSTEM_UNVERIFIED; late failure preserves existing lock/journal/stage and prior authority. No automatic unlocking or overwrite. No new runtime packages, schema/plan/journal version or profile changes.

## Evidence and observed latency

First code commit `33d7fea3bc92699e9bbb4f3ddf0b430cbd3afa0b` (tree `6339347d9062f037058873350c5065b401324bca`): native targeted 19 pass/1 skip/0 fail; native CLI tsc passed. Final code commit `0dcc440f731d2451b45327412551822f1a9d2eed` (tree `7f5de1c4f7161721fa24d2534762d6aac2aa82e2`): bound native request reader to 65537 characters, freeze opt-in for fixture lifetime, and add actual native read-only junction and incomplete-ancestor refusal. Linux local Git tree matched remote, native Windows disposable clone verified revision and disabled CRLF conversion before test. Node Linux 24.24.0; native Windows 24.22.1, npm 11.19.1, same previously tested desktop. No host configuration/permissions changed. Missing helper simulated solely via process-local SystemRoot in disposable tests and restored; no registry or machine/user environment modifications.

| Verification (final code) | Linux | Native Windows |
| --- | --- | --- |
| Full CLI (116 discovered) | 96 pass / 20 skip / 0 fail | 73 pass / 43 skip / 0 fail |
| Native-preflight new groups (subset of CLI, 21 discovered) | 17 pass / 4 skip | 20 pass / 1 skip |
| Original Windows candidate groups (subset of CLI) | 1 pass / 16 skip | 17/17 pass |
| Independent writer lab | 14/14 | 14/14 |
| Independent boundary classifier lab | 21/21 | 21/21 |
| Customer schema oracle | 26/26 byte-identical | not rerun |
| CLI tsc no emit | not rerun (Linux cache limitation previously documented) | pass |

Full regression, independent labs, schema oracle and native Windows tsc exited zero. Windows compiler dev dependencies installed explicitly in a disposable clone/cache with npm lifecycle scripts disabled; no global install/upgrade. Windows native integration verified actual opt-in init, create, register, and export, exact copied bytes, no surviving successful lock and unchanged public guard; planning itself produced no native calls. A missing helper before init prevented any target creation; a missing helper at stage retained prior manifest, journal, staged membership, and recoveryPending=true even when the caller attempted to mutate the option. Direct read-only bridge refused an actual temporary junction (REPARSE_UNVERIFIED) and incomplete ancestor list (ANCESTOR_UNVERIFIED). Other negatives use synthetic protocol transcripts: wrong nonce/version/order/type, numeric/rounded/noncanonical/wider IDs, mismatch, cross-volume evidence, malformed/duplicate/noisy output, missing process, timeout and unknown failure redaction. These synthetic tests are not actual timeout/volume/ACL matrix execution.

Measured bridge calls within the successful four-operation native fixture (same operation sequence, two code revisions, not a controlled cross-host benchmark):

| Run | Successful native calls | Rows checked (incl. repeated ancestors) | Aggregate elapsed |
| --- | ---: | ---: | ---: |
| First targeted run | 9 | 80 | 7,955 ms |
| Final full suite | 9 | 80 | 10,920 ms |

About 0.88–1.21 seconds per successful call on these two samples, including Node snapshots, PowerShell startup/inline compilation, native checks, protocol verification and post-snapshots. These are directly observed aggregates, not unique directories, isolated startup time, production latency or a statistical performance claim. The full-suiteload differs; no baseline paired benchmark was run. This overhead is substantial enough to evaluate batched operation-level checks or a bounded persistent session before runtime adoption; do not cache safety facts across operations or silently skip fresh identity checks.

Reproduce from repository root with Node 24:

```sh
node --test projects/development-ecosystem/cli/test/windows-native-preflight.test.mjs
node --test projects/development-ecosystem/cli/test/*.test.mjs
node --test lab/conformance/writer-verification.test.cjs lab/conformance/windows-boundary-evidence.test.cjs
python lab/conformance/check_customer.py
```

Native Windows will execute the real prototype only in its explicit test fixtures; Linux runs protocol/refusal groups and skips native ones. For compiler checking in the CLI directory, install only the pinned dev lock with `npm ci --ignore-scripts --no-audit --no-fund`, then `npm run typecheck`. Disposable generated roots cleaned; temporary Windows checkout retained for review.

## Limits and next proposed work

This is a cooperative isolated NTFS experiment, not proof of availability on Windows hosts generally. Native attribute-only handle closure leaves TOCTOU windows around actual Node mutation calls; full hostile race prevention, case-sensitive real directory, actual cross-volume/non-NTFS/remote drives, other reparse tags, altered ACL denial, Node ID width on other filesystems, power-loss durability, macOS and owner dogfood remain unverified. No changes to desktop settings needed; any future matrix that changes ACLs, volumes or case settings requires separate scoped authorization. Windows browser/runtime smoke was already verified at HTTP asset level in #25 (not browser render) and not rerun in this slice. No native package/tool install beyond dev compiler fixture, no public Windows writer activation. Next: compare batched native checks and overhead in the same synthetic workload, assess supported path and permission policy, then review adoption and M3 acceptance with the owner separately.
