# M3.10 — disposable native permission and case-mode matrix

Date: 2026-12-29 Pacific. Follow-up to [M3.9](M3-WINDOWS-NATIVE-CLOSURE-REPORT.md) and [ADR-0022 experimental scope](../ARCHITECTURAL-DECISIONS.md). Owner separately authorized only temporary directory-level permission and case-sensitivity experiments inside self-minted disposable Windows fixtures; no existing project, global config, drive, mount, production or elevation changes. PR #28 merged in main (`a78c463`); exact main baseline tree `02e94a6d3639947dcaa2a897e5f61bf087d94ad9`. Final experiment revision `249eec04c5809ba66891b5883f8d0c830b8edeef`, tree `7767044facdce2aea98ab4e599290d8cdd5d51f5`, local staged tree matched remote. No changes to production CLI, native bridge, plan/schema/journal versions, dependencies, or public platform guard.

## Scope and reproducibility

Explicit test-only [matrix](../../projects/development-ecosystem/cli/test/windows-boundary-matrix.mjs), excluded from the normal `*.test.mjs` glob. No input roots or arbitrary commands, self-minted fixtures only. Node 24.22.1 on one authorized Windows desktop, exact disposable Git checkout, CRLF conversion disabled. Non-elevated token independently checked before any ACL/case mutation. Uses installed Windows PowerShell and fsutil without execution-policy changes, elevation, new packages or global settings. Tests modify freshly minted leaf/parent test directories only, use one explicit non-inherited deny for the current account, retain original Access/DACL SDDL privately in memory, remove the introduced ACE and use saved DACL as fallback, compare binary DACL and protected inheritance state, and verify the created fixture roots are gone. No raw SDDL, account SID, file IDs or desktop paths included in this report. Temporary Git checkout retained for review.

Only run on Windows with authorization for disposable directory modifications; not a normal regression step:

```powershell
node projects/development-ecosystem/cli/test/windows-boundary-matrix.mjs --authorized-disposable-directory-tests
```

## Observations and correction history

- Initial revision `bae2abb06ceb964006ad9038b2dda2a29dc70ca5`: actual case-sensitive directory refused as expected; restored ordinary native case policy. Both ACL tests failed on exact textual SDDL restoration comparison, masking earlier assertions. Not counted as passing.
- Revision `2f40d3bd49ab7d21f2faab612994d2fe2457b54e`: restore introduced ACE specifically, compare exact DACL binary plus inheritance-protection bit, verify fixture cleanup, report full SDDL string equality separately. Write-denial and case groups passed. Leaf-only ReadAttributes deny unexpectedly allowed direct native attribute open, so the third group's predicted refusal assertion failed. Full SDDL string differed after restoration, although binary DACL/protection matched; do not represent this as exact restoration of all security descriptor metadata.
- Final revision adds explicit leaf-only vs nested parent ListDirectory-deny observation, actual directory listing control and checks both DACL restorations and fixture cleanup. No change to native policy based on one observation. The read-only metadata query is not a general authorization oracle; the observed status is reported, not preemptively assumed. A metadata-open success alone is never treated as write eligibility.

Final explicit matrix: **3 pass / 0 fail / 0 skip**, exit 0, 15.7 s Node test duration (not a benchmark).

| Actual native observation | Result |
| --- | --- |
| Write-denied directory (read-only metadata still accessible) | Direct native metadata query succeeded; ordinary mkdir denied, reviewed fixture init refused with FILESYSTEM_UNVERIFIED before creating any target, unchanged digest. After DACL restore, fresh reviewed init passed. |
| Leaf-only ReadAttributes deny | Native metadata handle still opened. This is a real allowed observation, not a refusal test or proof of general ACL permission. |
| Leaf ReadAttributes + parent ListDirectory deny | Parent listing actually refused; direct native bridge returned NATIVE_OPEN_REFUSED and Node native preflight refused. |
| Real case-sensitive directory | Two case-distinct file names created and independently read; native bridge returned CASE_MODE_UNVERIFIED, actual fixture init refused before target. Case flag disabled after removing control files; ordinary native query passed again. |

All three DACL restorations matched binary DACL and inheritance-protection bit; full textual SDDL did not match (all three reported false). All fixture roots verified absent after cleanup. No elevation or privilege bypass; no unrelated files or settings changed. The special ACL observations are not evidence of uniform refusal on all ACLs, and the final observational group accepts either verified allowed metadata query or verified NATIVE_OPEN_REFUSED depending on host semantics, logging which occurred. It still asserts the actual parent-listing denial and restoration.

## Regression

| Checks | Linux | Native Windows |
| --- | --- | --- |
| Existing CLI (124 groups, unchanged) | 97 pass / 27 skip / 0 fail | 80 pass / 44 skip / 0 fail |
| Independent labs (35 groups) | 35/35 | 35/35 |
| Customer oracle | 26/26 byte-identical | not rerun |
| TypeScript | not rerun (no TS edits; M3.9 Windows tsc passed) | not rerun |

Normal Linux suite and oracle at first matrix revision; native full suite and labs at second matrix revision. Final revision changes only the separately invoked matrix; no actual CLI, existing tests, or lab deltas between them. No fresh benchmark.

## Limits and next gate

Permission and case evidence is one machine, local fixed NTFS, specific current-token DACL cases. Not general effective ACL analysis, all user/group/inheritance arrangements, case or path security, multi-volume, remote/non-NTFS, TOCTOU, power-loss durability or macOS evidence. Public Windows writes are still blocked. No global settings or elevation changes were needed for successful case control. Public write admission/adoption remains a separate material decision. Review remaining boundary policy and define refusal diagnostics and evidence gates before requesting approval; owner pilot remains independent and unexecuted.
