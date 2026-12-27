# M1 — safe static workflow, local Linux alpha

Date: 2026-12-27. Status: implementation tested locally, proposed for owner review. Not a release, cross-platform certification, or new architectural decision.

## What changed

Project A can now create a new workspace, generate an independently usable static project outside or inside that workspace, explicitly register a complete existing project in its canonical projects directory, and inspect declared metadata and optional role files. All mutations require the digest of an explicit fresh plan. No install, network, external runtime dependency, or Project B coupling. Existing directories are never overwritten; membership is explicit and manifest replacement is staged under a workspace lock. Generated files use ordinary HTML and JSON; copying a standalone generated project preserves validation. There is no export command yet.

| Evidence | Result |
| --- | --- |
| Node v24.24.0, npm 11.21.3, Linux, native TS stripping | 38/38 test groups passed; 0 skipped, 0 failures |
| M0 regression groups (updated for alpha interface) | 19/19 |
| M1 groups | 19/19 |
| Independent Python customer conformance oracle rerun | 26/26; serialized output byte identical to checked-in M0 results |
| Runtime dependencies | 0 declared; no dependencies installed |
| Actual tsc compiler | Not available; not run |
| Windows/macOS writes | Not tested; blocked |
| Production, representative performance benchmark, full-stack reference | Not performed |

The M1 checks cover init, independent static generation and copied-project validation, managed creation and explicit draft metadata, stale digest and directory identity, existing/case-equivalent target, membership drift, preexisting lock, symlink ancestors, symlink projects root, descriptor hardlink, production refusal, missing entry and member mismatch, four injected interruption points, stale registration and competing writers. Injection is internal, not a public CLI option. These are functional tests, not filesystem crash or power-loss testing. A rejected replan after acquiring the lock but before mutation releases its own lock; failures with uncertain writes retain the journal and lock.

## Decisions and limits

- Plan digest binds exact operation, intended content, current directory identity and prior workspace bytes; it is not identity, authority or a signed approval.
- Current writer accepts canonical projects/ only. Read-only inspection supports existing role mappings within its limited metadata vocabulary. No folder sweeping, adoption rewrite, automatic rollback or destructive recovery.
- Lock serializes cooperating writers, not adversarial concurrent filesystem mutation. Staged rename commits the manifest only, not a multi-file transaction. Recovery is deliberately manual and preserves partial files. Use trusted local Linux directories, not network/shared/synced directories.
- Prototype/draft are descriptive, not implemented schema lifecycle rules. Production and nonempty contract pins fail closed. No automatic database change.
- No actual React/TypeScript compile, dependency lock or browser run; the independent static copy is not native full-stack export. No Project B candidate or benchmark superiority result. No distribution license yet; package remains private.

## Next gate

Review M1, then M2: obtain actual pinned native TypeScript/React tooling and lock, exercise the typed profile and independent source export, explicitly test Windows filesystem semantics before enabling writes, and verify native build after relocation. Follow with the independently labeled customer retrieval reference and Project B contract package as reconciled. Keep the small static workflow usable independently; no new universal runtime or extra infrastructure.

Reproduce: from projects/development-ecosystem/cli run npm test; from repository root run python lab/conformance/check_customer.py (requires existing Python jsonschema dependency). Read [CLI usage and recovery](../../projects/development-ecosystem/cli/README.md).
