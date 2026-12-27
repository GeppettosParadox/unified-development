# Project A — CLI local alpha (private, 0.0.2-alpha)

M1 adds a functional, deliberately narrow static workspace writer to the M0 read-only preview. Node 24, no runtime dependencies, no install or network required. Writes are enabled only on Linux in trusted local directories; Windows/macOS write support is **not** verified or enabled. Native TypeScript stripping is not a compiler type check. Not v0.1, not an npm release, not approved for production.

## Try it

Use an absolute path to the checked-out CLI, and run these commands from an empty, disposable directory outside the repository. Replace the path and each DIGEST with the value shown in the corresponding reviewed plan. Do not blindly pipe a plan into apply.

```sh
CLI=/absolute/path/to/unified-development/projects/development-ecosystem/cli/src/cli.ts
node "$CLI" --help
node "$CLI" init demo --plan
node "$CLI" init demo --apply --digest DIGEST
node "$CLI" create site --profile static-web --workspace demo --plan
node "$CLI" create site --profile static-web --workspace demo --apply --digest DIGEST
node "$CLI" status demo --check-files
node "$CLI" validate demo/projects/site --check-files
```

You can open the generated index.html directly; the static project needs no framework to render. The generated layout is:

```text
demo/
  workspace.json
  projects/
    site/
      project.json
      index.html
```

Add further projects with distinct IDs; choose `--mode draft` for draft metadata, or omit it for prototype. These are metadata labels only; no schema enforcement/promotion is implemented. Standalone generation uses the same create command without --workspace. Existing complete projects directly under demo/projects/ may be registered explicitly with `register ID --workspace demo --plan` and a separately reviewed `--apply --digest DIGEST`. No files are moved or imported. Noncanonical projectsRoot mappings are readable but not writable in this alpha.

Run tests from this CLI directory with `npm test` (Node 24). No npm install is needed.

## Plans and trust boundaries

The plan contains the target and existing directory identity, full generated text, proposed membership update and the exact-byte hash of the prior manifest when applicable. Digest is bound to the local path and current state, not a signature or authorization. Review anew after moving the workspace, changing membership, or editing a registered project descriptor. Plan/inspection are read-only. The planned writes field is zero (writes performed by the preview); directories/files/memberUpdate describe intended writes. JSON result envelope is version 1; plan payload is version 2. Do not publish private path-bearing plans. Exit 0 success, 1 validation/policy, 2 usage/config, 3 filesystem/recovery uncertainty.

New project roots never overwrite existing names, including case aliases. Managed writes use a workspace lock, exclusive creation, fsync and a staged manifest rename after checking the prior bytes. Membership is the declared authority, not directory enumeration. Atomic manifest replacement is not a transaction spanning every file. No hostile filesystem sandbox, defense against noncooperating concurrent path renames or manifest edits, or power-loss certification. Use owner-controlled local Linux directories only, not shared/network/cloud-synced directories. No automatic deletions. No real contract pin admission, database migrations, production mode, full-stack generation, independent source export or native compiler validation yet.

Inspect/validate/status read the explicitly selected root; --check-files additionally checks the mapped entry and registered project identity/entry, not app behavior, schema or runtime compliance. A valid result may coexist with recoveryPending=true.

## Interrupted operations

1. Stop all writers and establish that no process owns the lock. Do not automatically remove a lock or retry a write.
2. Inspect the workspace with status --check-files, its authoritative workspace.json, any target directory, and (if present) .ud-lock/operation.json and workspace.next.json. The latter is only staging; never blindly copy it over the manifest. Back up the files.
3. If membership committed, verify the member and mapped entry. If not, a complete project can be explicitly registered after recovery; a partial project must be repaired and reviewed manually or preserved under a different location before retrying. Do not register partial output. An interrupted standalone creation likewise needs manual inspection and preservation before using a new target or retrying.
4. Only after verifying no active writer and deciding what happened, preserve the lock directory at a unique archive location outside the workspace. Obtain a **new** plan and review its digest before registration or creation. There is no automatic unlock or rollback command.

See [M1 report](../../../docs/implementation/M1-REPORT.md), [reconciliation](../../../docs/implementation/RECONCILIATION.md) and [Round 8](../../../research/round-8/README.md). No distribution license selected; package remains private.
