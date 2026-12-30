# M3.9 — native input closure and recovery verification

Date: 2026-12-29 Pacific. Follow-up to [M3.8](M3-WINDOWS-PREFLIGHT-BATCHING-REPORT.md) and owner-approved ADR-0022 isolated experiment. Code revision `c4b02d247d351c0b1e34bd921fe4b44929244b6c`, tree `18a5c6c62a1e30553a26204c186927e51f2c5da3` matched local staged tree exactly. Based on the current PR #27 branch; public Windows/macOS writes remain disabled. No new accepted decision, dependency, CLI flag, schema/plan/journal version change, configuration setting, or M3 acceptance.

## Implementation and scope

M3.8 native preflight observed the export source root but not the selected files and nested directories; it checked managed workspace and projects directories but not the current workspace manifest or the registered project's declared input closure. Expand only the existing experimental admission seam:

- Internal `preflightPaths(writable, readOnly)` separates writable directories from typed read-only directory/file targets. The ordinary Linux writer and default Windows fixture still use their original directory flush path. No new public writer seam or provider dependency.
- For managed writes, native admission includes the current workspace descriptor. For registration it additionally includes the target directory, project descriptor and validated declared role paths (including their ancestors). Descriptor digest is rechecked against the reviewed plan before admission. These observations are not a content hash of all role files or a project-tree scan.
- For export, use the already reviewed canonical allowlist to check the source root, known directories and every selected file; excluded paths such as node_modules are not traversed. Existing snapshot content supplies the exact reviewed output. No source write-access flush. Applies only after digest verification, before creating destination or lock.
- Serial and batched modes now verify the same expanded inputs. Native bridge keeps original bounded request (16 targets, 64 ancestor rows, bounded path and payload lengths), exact bigint checks and NTFS/case/reparse policies. Batched mode takes exact endpoint identities for directories and files before native observations and verifies again after writable-directory flushes. Commit-stage/authority observation remains fresh and separate. No facts cached across operations.
- No actual ACL, case-mode, volume, mount or machine configuration changes. Tests use existing disposable fixture roots; no user project data. Windows checkout verified exact code revision with CRLF conversion disabled; Node Linux 24.24.0, Windows 24.22.1. npm dev lock installed in a disposable checkout/cache with lifecycle scripts disabled; compiler checked before regression.

## Tests and evidence

| Verification | Linux | Native Windows |
| --- | --- | --- |
| Full CLI (124 groups) | 97 pass / 27 skip / 0 fail | 80 pass / 44 skip / 0 fail |
| Independent writer and boundary labs (35 groups) | 35/35 | 35/35 |
| Independent customer oracle | 26/26 byte-identical | not rerun |
| CLI tsc no emit | not rerun (Linux prior dev-cache limitation) | pass |

New Linux injected-seam test verifies exact workspace authority, registration role and export input paths, and refuses before lock/destination creation. Windows-specific additions are: real typed-profile export checks every selected file and nested directory in one batch, compares all bytes, excludes a fixture junction without traversing it; actual Unicode ordinary file/ancestor check and rejection of excessive targets; batch late helper refusal followed by manual archive and fresh registration, preserving existing project and recovery evidence; actual abrupt process exit at membership-staged and membership-committed checkpoints in batched native mode. Existing default fixture crash tests remain. Existing missing-helper negative expanded to registration.

All stated commands exited zero. Native full-suite correctness pair: serial 16 successful helper calls / 152 cumulative queried rows, batched 6 calls / 64 rows; both produced the same generated-content fingerprint and per-operation call counts [1,4,7,4] versus [1,2,2,1]. Batch still uses six calls while admitting additional existing inputs. Serial native aggregate 18,123 ms / workload 20,036 ms; batch 5,227 ms / 6,966 ms. Single correctness pair under concurrent test-suite load, not a controlled benchmark. The typed export asserted actual checked row count against its ancestor + directory + file closure, compared every copied byte, verified excluded junction omitted and its sentinel preserved. Actual child exits at both native checkpoints retained the appropriate journal/stage and old or committed authority; manual archive after helper refusal and fresh registration preserved descriptor, project bytes, original journal and stage. No test or compiler failure in the final code revision.

## Reproduce

```sh
node --test projects/development-ecosystem/cli/test/*.test.mjs
node --test lab/conformance/writer-verification.test.cjs lab/conformance/windows-boundary-evidence.test.cjs
python lab/conformance/check_customer.py
```

CLI compiler in its directory: `npm ci --ignore-scripts --no-audit --no-fund`, `npm run typecheck`. Windows test groups require real Windows; Linux skips them. The updated optional paired benchmark `node projects/development-ecosystem/cli/test/windows-preflight-benchmark.mjs` compares the expanded workloads; historical M3.8 timings apply only to its prior code revision and are not directly comparable. No new four-pair timing experiment in this slice.

## Admission and recovery limitations / remaining review gates

- Evidence covers ordinary local fixed NTFS paths on one Windows desktop and the two canonical export profiles. Native observations happen after read-only plan/snapshot parsing, not before every read; they do not establish hostile-input sandbox guarantees, ACL access policy, alternate stream removal, secret scanning or all NTFS reparse types.
- Case-sensitive real directory, actual restrictive ACL, actual remote/non-NTFS and different-volume conditions remain unverified; no host environment changes authorized here. Keep those cells explicitly pending. Current actual junction and synthetic negative evidence remain useful but do not substitute for those cells.
- Native handles close before Node mutations; no proof of complete TOCTOU prevention, malicious concurrent changes, power-loss persistence, arbitrary unlisted upload/export content, or macOS. Child exit tests demonstrate process interruption, not power loss. Registration validates role existence and identity at admission, not full role contents or every later external change.
- Public Linux-only write policy unchanged. Before requesting any public Windows writer approval, review narrow supported path/permission policy and diagnostics, explicitly scope further host/ACL/volume/case-mode tests with owner if required, rerun acceptance and perform [owner pilot](M3-OWNER-PILOT.md). Do not infer owner human acceptance from automated tests. No automatic unlocking, no overwriting recovery archives.
