# M3.5c — actual Windows writer candidate (disposable fixture)

Date: 2026-12-29 Pacific. Status: experimental evidence; not public Windows writer enablement, an accepted ADR, or power-loss durability certification. Stacked on draft #22 and its prerequisites #20, #19, #18 and #17.

## Implementation and boundary

- Reuse the actual init/create/register/export orchestration and existing filesystem adapter interface, rather than a second writer or native dependency. Public apply entrypoints still reject all non-Linux hosts, including when an adapter is injected.
- Windows-only synchronous fixture factory mints its own fresh local OS temporary directory; there is no CLI flag, external root argument, or public executable path for this writer. Scope and handle identities are checked; escaped fixture objects cannot write after the callback finishes. The adapter uses Node write-access directory flush, exclusive file creation, checked same-volume staging/replacement, explicit failures and existing recovery semantics.
- Reject lexical traversal, device/UNC/ADS and reserved/trailing aliases, out-of-scope paths, junction ancestry, hardlinked mutation targets and case-insensitive collisions. These checks are bounded cooperative fixture checks, not a security sandbox or complete Win32 reparse classifier.
- Preserve public plan versions and JSON shape (init/create/register v2, export v1), descriptor schemas, canonical output and Linux apply guard. Internal fixture plans only use decimal strings for device and inode identity (v3 and v2 respectively); public and fixture reviewed digests cannot be interchanged. Internal descriptor read handle comparison also uses bigint rather than rounded numbers. No new packages or external runtime services.

## Precision failure and correction

1. Initial actual candidate revision `eeace292dabba9baeca5264b2bffc744500c76db` (tree `9736943b9d66844ac09672bde8f7569a97d18a51`): 12/12 candidate groups passed on native Windows. This was not adequate evidence: numeric plan identities could round native identifiers.
2. Added a fail-closed guard for native identities not representable as safe JavaScript integers, reserved-name checks and fixture lifetime regression. Native revision `cf019d4da07c94ef1e0da6a9533eb414a089ef70` (tree `0b76202426681295deddf6add5fbc02f9ee28cfc`): CLI 35 pass, 10 fail, 39 platform skips, exit 1. The guard exposed unsafe numeric identity values on the tested NTFS volume. Candidate operations stopped at identity admission rather than accepting rounded identifiers; the scope test also failed earlier than its intended assertion. Independent lab 14/14, exit 0. This failure is retained evidence, not waived.
3. Experimental correction: exact native bigint stat values serialized as decimal strings before digesting, with version separation from public plans. Added deterministic adjacent-integer collision check and actual replaced-parent stale review test. The final run's particular sampled parent ID was representable (numericUnsafe=false); the earlier failed guard demonstrates that this is not guaranteed across allocations. The final plan asserts exact equality with native bigint IDs regardless of magnitude.

## Verified revision and results

Code commit `bf744f3d5acdecb29135769c95dd170e07fc37c1`, tree `34a6b4ee7e79e901af0b46b585639976e98f94ca`. Linux local source tree matched remote Git tree; Windows used an isolated fresh checkout with CRLF conversion disabled and verified commit SHA before execution. Native Windows Node 24.22.1, same previously tested fixed NTFS fixture volume; Linux Node 24.24.0, TypeScript 5.9.3. No host configuration, permissions, existing user project or dependencies changed. Test fixture roots cleaned; temporary checkout retained.

| Verification | Linux | Native Windows |
| --- | --- | --- |
| CLI groups (85 discovered per host) | 72 pass, 13 platform skips, 0 fail | 46 pass, 39 platform skips, 0 fail |
| Candidate groups (subset of CLI) | 1 platform refusal pass, 13 Windows skips | 14/14 pass |
| Independent native lab | 14/14 | 14/14 |
| Actual CLI TypeScript compiler (no emit) | pass | not rerun |
| Independent customer fixture oracle | 26/26, byte-identical to checked-in result | not rerun |

All final commands exited zero. Native groups cover actual init, both project profiles, registration without descriptor edit, independent byte-preserving export, public platform refusal, invalid paths and scope, junctions and hardlinks, stale workspace/export and replaced parent, journal/lock retention after stage, held-open replacement refusal (EPERM/EACCES/EBUSY required; native lab observed EPERM), external authority modification, committed registration failure, partial init/export without overwrite, abrupt child exits at staging and commit, and fixture lifetime. Both abrupt-exit checks verify prior/committed authoritative membership and surviving journal. Independent lab still observes read-only directory EPERM, as expected from #22; candidate uses write-access directory handles. Existing Linux-only groups intentionally skip on Windows.

Reproduction from repo root (Node 24; Windows candidate tests intentionally skip on Linux):
```sh
node --test projects/development-ecosystem/cli/test/*.test.mjs
node --test lab/conformance/writer-verification.test.cjs
python lab/conformance/check_customer.py
cd projects/development-ecosystem/cli
npm run typecheck
```

## Remaining gate and owner decision

Recommend an explicitly approved public plan format upgrade: lossless decimal string identities for both platforms, bump init/create/register to v3 and export to v2, reject old reviewed digests and require fresh plan review; no canonical workspace/project descriptor schema change. Public read-only plans still use the existing number format and must not be considered lossless native identity evidence. Do not promote the experimental format or enable Windows without approval.

Remaining: broader native filesystem/reparse/ACL/case-sensitive directory and volume boundaries; no-hostile-concurrency guarantee (Node lacks equivalent O_NOFOLLOW here and repeated checks do not eliminate path races); actual Windows independent npm build/runtime and owner dogfood; verify recovery workflow and policy; explicitly evaluate persistence semantics beyond process exit (no system crash/power-loss tests performed). No new schema authority, native helper, engine, UI scope, production approval, distribution or milestone closure.
