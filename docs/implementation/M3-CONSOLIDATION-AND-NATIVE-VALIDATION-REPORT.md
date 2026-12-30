# M3 — merge consolidation, boundary and native build validation

Date: 2026-12-29 Pacific. Status: consolidation PR targeting main; additional validated experimental Windows candidate checks, not public Windows writer enablement or M3 closure.

## Merge audit

Owner merged the outstanding PRs. GitHub reported no open PRs before this work; relevant merges:

| PR | Merged into | Merge commit (short) |
| --- | --- | --- |
| #17 | main | 82b6046 |
| #18 | main | 28fc94a |
| #19 | development/m3-readonly-recovery | cf59f05 |
| #20 | development/m3-native-writer-lab | b40ce78 |
| #22 | development/m3-filesystem-adapter | bdf3a17 |
| #23 | development/m3-windows-durability-probe | da95db3 |
| #24 | development/m3-windows-writer-candidate | 98f8f0e |

These stacked PRs were correctly closed, but merging them into intermediate branches did not propagate later changes to main (HEAD `28fc94a47993c7adb5dc58d3073d8ac4be5e704e`). Latest candidate branch HEAD `98f8f0e01b58248822d075649fb5a67c916c19c5` contains the cumulative implementation including public lossless plan versions and ADR-0021. Git's merge-tree calculation against main produced precisely the candidate tree `a121e5e2717f1b1f8fddd03ac1501e296811cbde`, with **no content conflicts**. Main's merged modular role mapping and initial native probe were preserved. Comparing prior approved change `69af78b` with the final stacked tree showed the M3 progress checklist and historical log entries dropped during prior conflict resolution; implementation files and reports unchanged. Reconciled those entries from Git history, retaining the initial probe and explicitly recording their merged status.

The consolidation branch has both main and cumulative candidate history as parents. No force-push, direct changes to main, branch deletion or merge of unreviewed changes performed. Target **main** to avoid requiring another chain of intermediate merges.

## Boundary and recovery changes

- Windows fixture scope now requires the exact internally minted directory spelling. Windows case-folding path.relative is not a sufficient containment test on case-sensitive directories. Reject even case-only aliases of the fixture root and lexical foreign drive scope without filesystem access; existing junction, hardlink, device and ADS protections retained. This does not certify actual case-sensitive directory or different volume behavior.
- The shared writer validates the staged membership bytes after the staging checkpoint and before replacement, not only the destination's prior bytes. On mismatch, fail closed with PLAN_CHANGED, retain prior authority, stage and journal. This protects against deterministic stage modification in cooperative failure scenarios, not hostile concurrent path races.
- Native readonly attribute replacement denial verified after making the fixture manifest read-only; prior authority and stage survive; attribute restored only on fixture file for cleanup.
- Native manual recovery rehearsal: verify complete project independently, observe retained journal/stage, archive lock outside workspace but inside disposable fixture, obtain fresh reviewed registration, confirm project descriptor and entry bytes unchanged, archive preserved and authoritative membership correct. No auto-unlock, auto-rollback or changes to user projects.
- All public apply functions retain the existing Linux-only guard and the current plan version policy. No schema or dependencies changed.

## Verification

Regression code commit `8fbb273dc9911837d2dcf075a8a684346cca17e5`, tree `b9f2efc5e1f8cf4a90defd13401b20750fb63334`. Linux local tree matched remote; native Windows fresh checkout verified SHA before test. Native build smoke commit `6b75437de88796351065f7a019f44066ae2f1840`, tree `21faecd672c86f0ed23296669436401d7fe9210b` adds only an opt-in test script. Node Linux 24.24.0; native Windows 24.22.1, npm 11.19.1 on the previously tested NTFS desktop.

| Verification | Linux | Native Windows |
| --- | --- | --- |
| CLI, 95 discovered | 79 pass / 16 skip / 0 fail | 53 pass / 42 skip / 0 fail |
| Windows candidate subset | 1 platform refusal pass / 16 skip | 17/17 |
| Independent native writer lab | 14/14 | 14/14 |
| Customer fixture oracle | 26/26, byte-identical | not rerun |
| CLI tsc no-emit | not rerun: offline pinned install ENOTCACHED | pass |
| Windows native project smoke (explicit opt-in) | not applicable | all six checkpoints pass |

Both regression suites/labs and native Windows smoke/compiler checks exited zero. Linux environment was recreated; offline CLI npm ci failed because undici-types tarball was not cached (not a compiler failure). Prior Linux compiler evidence is retained; this revision's TypeScript source compiled natively on Windows. No network bypass or package substitutions.

Native Windows [build and export smoke](../../projects/development-ecosystem/cli/test/windows-native-smoke.mjs) uses only temporary Windows candidate roots and pinned npm packages with install scripts disabled. Initial npm ci populated a fixture-local empty cache via normal npm registry access; no host-level package installation, upgrade, permissions or configuration changes. Six checkpoints:

1. Static project native generation and role checks.
2. Pinned React/TypeScript npm ci, no lifecycle scripts.
3. Actual TypeScript 5.9.3 positive and deliberately malformed TS2322 negative check, restoring original fixture bytes.
4. Actual Vite production build.
5. Reviewed source export without dependency or dist folders; original fixture project removed; offline fresh npm ci and build in exported project using only the separate cache, native roles valid.
6. Vite HTTP preview bound to localhost and JavaScript asset fetched successfully. Not browser-rendering or user acceptance evidence.

The fixture factory cleans generated roots including the local cache; fresh disposable Git clones and temporary CLI dev-dependency cache retained for review. No private paths published. Reproduction:

```sh
node --test projects/development-ecosystem/cli/test/*.test.mjs
node --test lab/conformance/writer-verification.test.cjs
python lab/conformance/check_customer.py
```

On native Windows (explicit npm registry access for pinned dependencies, ordinary permissions; use Node 24; optional UD_NPM_CLI points to existing npm-cli.js if not installed beside Node):

```powershell
node projects/development-ecosystem/cli/test/windows-native-smoke.mjs
Set-Location projects/development-ecosystem/cli
npm.cmd ci --ignore-scripts --no-audit --no-fund
npm.cmd run typecheck
```

## Remaining gates

No public Windows write support, broad Win32 reparse-tag/volume/ACL or hostile race certification, actual case-sensitive-directory test, power-loss durability certification, macOS verification, Windows browser render, or owner pilot. Readonly file attribute is not a full ACL test. Foreign-drive lexical rejection is not an actual cross-volume test. Native build success in a candidate fixture is not public platform approval. No host policy/config/permission changes are required for this evidence; extending the matrix to another filesystem, altered ACL, case-sensitive directory or system crash may require a separately scoped owner approval. Proceed with explicit supported-filesystem boundary evidence, recovery policy review and owner dogfood before considering public Windows enablement.
