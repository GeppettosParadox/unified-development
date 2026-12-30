# M3.6 — native Windows boundary evidence and proposed admission prerequisites

Date: 2026-12-29 Pacific. Status: laboratory implementation and verified observations; no public or fixture writer expansion. PR #25 merged into main at `320256a979d0b049fa31ae9d14064af721d87430` while this slice was being tested. The branch integrates that main revision cleanly, targets main directly, and changes no production CLI files.

## Question and approach

The actual Windows candidate already writes correctly in self-minted temp roots, and the native build/export/recovery checks passed. Do the established Node APIs provide sufficient evidence to enforce a proposed narrow supported filesystem boundary (local fixed NTFS, ordinary non-reparse ancestors, case-insensitive directory, exact native identity)? Compare Node observations with independent documented Windows handle queries before selecting a runtime admission mechanism.

The laboratory scripts [native probe](../../lab/conformance/windows-boundary-probe.ps1), [Node read-only comparison](../../lab/conformance/windows-boundary-node-probe.cjs) and [evidence classifier](../../lab/conformance/windows-boundary-evidence.cjs) mint one temporary root, one ordinary directory/file and one junction to that directory. Use existing PowerShell 5.1 inline C# P/Invoke only in the independent lab, not in the CLI. Open only ordinary fixture file/directory handles with FILE_READ_ATTRIBUTES and OPEN_REPARSE_POINT; never volume/disk handles. Compare native FileIdInfo low 64 bits and zero high 64 bits with Node bigint inode strings, and native volume serial equivalence with Node same-device equality. Raw IDs, serials and paths are not published. Remove the junction explicitly and clean the generated root. No ACL, case-mode, storage/mount, privilege, execution-policy or account changes; no new dependencies.

Sources for the independent control: [GetVolumeInformationByHandleW](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-getvolumeinformationbyhandlew), [GetVolumePathNameW](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-getvolumepathnamew), [GetFileInformationByHandleEx](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-getfileinformationbyhandleex), [FILE_INFO_BY_HANDLE_CLASS](https://learn.microsoft.com/en-us/windows/win32/api/minwinbase/ne-minwinbase-file_info_by_handle_class), [FILE_ATTRIBUTE_TAG_INFO](https://learn.microsoft.com/en-us/windows/win32/api/winbase/ns-winbase-file_attribute_tag_info), [FILE_CASE_SENSITIVE_INFORMATION](https://learn.microsoft.com/en-us/windows-hardware/drivers/ddi/ntifs/ns-ntifs-_file_case_sensitive_information). These APIs are consulted for independently observed native properties, not proof that path-based operations are race-free.

## Observed native results

Native Windows Node 24.22.1, PowerShell 5.1.26100.10248; previously tested desktop. First exact code revision `aa73ae4b127c35f3d68f9479b91c3c3296a1989c` (tree `04dfd7be4bac55f7e3eb59b8cc2d0514933584f5`). Final exact revision with independent evidence classifier `2538b1382f0dd85bb760915707f17213a0ace789` (tree `f8ff2816e4c3932c10b19e7c58d6ab420bba68cb`). Native fresh checkout verified exact code SHA with CRLF conversion disabled. Both native observations completed; final gate qualified this **fixture evidence only**, writerEnabled=false.

| Property | Native Windows observation | Node 24.22.1 observation |
| --- | --- | --- |
| Volume format and drive type | NTFS, fixed (3); both queries successful | statfs.type = 0; no filesystem-name field |
| Ordinary root and directory | No reparse attribute/tag; case-sensitive info query successful, flags 0 | Real directories; alternate case file name resolves |
| Regular file | Ordinary file, no reparse tag | Regular file |
| Junction | Reparse attribute true, tag 0xA0000003 | lstat reports symbolic link; following stat matches target; no exposed native tag |
| Exact object identities | FileIdInfo succeeded for all four; high 64 bits zero | Bigint inode decimal strings match native low 64 bits 4/4 |
| Same volume/device | All four native volume serials equal | All four device IDs equal |
| ACL capability | Persistent ACL flag reported | No ACL admission tested |

The final gate rejects absent/contradictory facts; Node-only evidence, remote/non-NTFS classification, unknown case mode, reparse, wider or mismatched IDs and inconsistent controls cannot qualify. The junction itself is a deliberately unsupported control, not an admitted mutation directory. The classifier is a lab JSON observation evaluator, **not** authorization, a public plan change, an external path validator or a security boundary. Synthetic negatives exercise policy logic, not actual ReFS, remote, case-sensitive or cross-volume installations.

## Verification

| Check | Linux | Native Windows |
| --- | --- | --- |
| CLI regression (unchanged production source, initial probe revision) | 79 pass / 16 skip / 0 fail | 53 pass / 42 skip / 0 fail |
| Independent writer lab (initial probe revision) | 14/14 | 14/14 |
| Independent customer oracle | 26/26 byte-identical | not rerun |
| Boundary evidence classifier (final revision) | 21/21 | 21/21 |
| Native Win32 versus Node control observations | not applicable | 2 successful runs; final evidence eligible, failures empty, writer disabled |

All performed suites/probe commands exited zero. The 21 groups include one positive, 19 deliberately insufficient/inconsistent evidence mutations, and one null evidence rejection. Linux/Windows CLI no code changes since #25, so compiler/native project build not rerun here; prior report records native compiler/build acceptance for disposable candidate. Linux Node 24.24.0. No privileged operation or external path. Retained disposable checkout only.

Reproduce from repository root:

```sh
node --test lab/conformance/windows-boundary-evidence.test.cjs
node --test lab/conformance/writer-verification.test.cjs
node --test projects/development-ecosystem/cli/test/*.test.mjs
python lab/conformance/check_customer.py
```

Native Windows also:

```powershell
.\lab\conformance\windows-boundary-probe.ps1
```

## Proposed architecture decision — owner review required

On this host, the existing Node APIs preserve the tested exact identities and detect the known junction, but do **not** provide the native filesystem type, full reparse tag or positive per-directory case-mode evidence used by this proposed narrow gate. Do not infer such properties from successful Node calls, drive letter, or statfs type zero. Keep public Windows writes disabled.

Three paths:
1. **Continue Node-only and rely on operator attestation.** Fewest runtime components; cannot independently enforce the proposed boundary from observed Node APIs. Reject as automatic writer admission.
2. **Prototype a small Windows-only native-preflight bridge using installed PowerShell and existing Win32 queries.** No third-party package or global installation, optional on non-Windows; fail closed on absence, error or unknown fields. A subprocess/handle-check bridge adds latency and a platform-specific dependency; benchmark it first and bind checks to actual path/identity before mutation; no claim of race-free path operations. Use only disposable fixture scope until another review. Recommended next experiment, not accepted architecture or enablement.
3. **Create a compiled native addon/helper.** Potential handle-relative enforcement and stronger boundary control, but requires build, distribution/ABI, licensing and new maintenance scope. Defer unless narrower approach cannot meet verified requirements.

A prototype approval authorizes only the experimental bridge; publication, use in the public CLI, support for non-NTFS/remote/case-sensitive/reparse paths and any changes to host configuration/ACL/mounts need separate approval. No native helper is currently required or used by the public CLI. Actual cross-volume, case-sensitive, other reparse tags, full ACL-denial matrix, host/power-loss persistence and owner dogfood remain outstanding. A safe positive policy must also document ancestor and volume checks through the operation, TOCTOU limitations, and manual recovery; a report from a temporary fixture is not an admission token for an arbitrary path.
