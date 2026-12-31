# Project A — CLI local alpha (private, 0.0.3-alpha)

M2 adds the pinned React/TypeScript profile and independent source export to M1. Node 24; the optional bounded JSON Schema adapter uses the exact locked Ajv dependency. CLI commands perform no implicit install or network operation. Native project builds require their own explicitly installed dependencies. Writes are enabled only on Linux in trusted local directories; Windows/macOS public writes are **not** enabled; native Windows disposable candidate verification is not public support. Native TypeScript stripping remains the CLI execution path; actual tsc checks are now available via npm ci and npm run typecheck. Not v0.1, not an npm release, not approved for production.

## Try it

Start with the [first-use owner pilot](../../../docs/implementation/M3-OWNER-PILOT.md) for Windows PowerShell read-only plans and the separate Linux generate/build/export exercise. Native Windows writes remain deliberately blocked.

Use an absolute path to the checked-out CLI, and run these commands from an empty, disposable directory outside the repository. Replace the path and each DIGEST with the value shown in the corresponding reviewed plan. Do not blindly pipe a plan into apply.

```sh
CLI=/absolute/path/to/unified-development/projects/development-ecosystem/cli/src/cli.ts
node "$CLI" --help
node "$CLI" init demo --plan
node "$CLI" init demo --apply --plan-version 3 --digest DIGEST
node "$CLI" create site --profile static-web --workspace demo --plan
node "$CLI" create site --profile static-web --workspace demo --apply --plan-version 4 --digest DIGEST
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

Add further projects with distinct IDs; choose `--mode draft` for draft metadata, or omit it for prototype. These are metadata labels only; no schema enforcement/promotion is implemented. Standalone generation uses the same create command without --workspace. Existing complete projects directly under demo/projects/ may be registered explicitly with `register ID --workspace demo --plan` and a separately reviewed `--apply --plan-version 4 --digest DIGEST`. The existing directory name must exactly match the lowercase ID; case-only aliases are rejected. No files are moved or imported. Noncanonical projectsRoot mappings are readable but not writable in this alpha.

Run CLI functional tests from this directory with `npm test` (Node 24); the schema/governance tests require the locked local adapter. First run `npm ci --ignore-scripts --no-audit --no-fund` then `npm run typecheck`.


## React + TypeScript

From the same disposable parent directory:

```sh
node "$CLI" create ui --profile react-ts --workspace demo --mode draft --plan
node "$CLI" create ui --profile react-ts --workspace demo --mode draft --apply --plan-version 4 --digest DIGEST
node "$CLI" validate demo/projects/ui --check-files
cd demo/projects/ui
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm run build
npm run dev
```

Use the URL printed by Vite; keep development local. The project has React and React DOM as runtime dependencies, TypeScript, Vite and the two React type packages as development dependencies. Versions and transitive integrity are in the generated npm lock. No Project A or B runtime, backend, ORM, query client, validator, CSS library or paid service is required. The CLI does not run npm or Vite. Profile revision 1; static profile revision 0 is unchanged.

## Independent source export (deliberately limited)

From outside the source project (existing destination parent, fresh destination named with a lowercase ID):

```sh
node "$CLI" export demo/projects/ui --to delivered-ui --plan
node "$CLI" export demo/projects/ui --to delivered-ui --apply --plan-version 3 --digest DIGEST
cd delivered-ui
npm ci --ignore-scripts --no-audit --no-fund
npm run build
npm run preview
```

Export copies the exact UTF-8 bytes of canonical profile files, including the local project descriptor and lock, without workspace membership or framework runtime. The preview shows only paths, byte lengths, SHA-256 content hashes and actual excluded paths (no source contents). The digest also binds source/target identity. It never copies node_modules, dist, .git, .ud-lock, .env or .env.* paths; never traverses those exclusions. Unknown files or directories fail closed rather than being silently dropped. Canonical role mapping, exact generated native configuration (including lock and .gitignore), and all required files must be present. The current per-file limit is 64 KiB. Edits to known source/HTML files are supported, but arbitrary imports or external resources are not analyzed. A successful export is not proof of arbitrary source closure; native rebuild is required. No embedded secret scanning: review the source itself before sharing, and do not publish path-bearing plans. Project ID remains unchanged even if the destination folder has a different name.

## Native integration and Windows

On Linux, after a pinned npm lock install, `npm run test:native` uses disposable directories, actual compiler checks (including a deliberate type error), native Vite builds, independent relocation, HTTP preview, and Chromium browser smoke. It explicitly installs dependencies into the fixtures; use `UD_OFFLINE=1` for a previously warmed cache, or omit it for registry access. Set `UD_CHROMIUM=/path/to/chromium` if needed. `UD_SKIP_BROWSER=1` intentionally skips browser checks and must be reported as such. `UD_CHROMIUM_NO_SANDBOX=1` is only for a disposable test container running the known generated fixture, not normal browsing. No browser dependency is part of the generated project or CLI package.

Windows/macOS writes are intentionally blocked; the real Windows gate remains open. The [M3 plan versioning report](../../../docs/implementation/M3-PLAN-VERSIONING-REPORT.md) records current native regression evidence, including the disposable Windows candidate; it does not authorize public Windows writes. On Windows, Node 24 users can try the read-only CLI and run `npm ci --ignore-scripts --no-audit --no-fund`, `npm run typecheck`, `npm test` from this directory; Linux-specific write tests skip. The [M3 read-only regression report](../../../docs/implementation/M3-READONLY-RECOVERY-REPORT.md) records the native Windows run (29 passed, 29 platform skips, no failures); this does not verify writes or native compiler checks. To test a native React project on Windows, use a Linux-generated/exported copy and run its ordinary npm commands, then verify filesystem/reparse and interrupted-write behavior on Windows before enabling CLI writes.

For explicit native Windows build verification only, run from the repository root with Node 24 and npm:

```powershell
node projects/development-ecosystem/cli/test/windows-native-smoke.mjs
```

This opt-in test uses a fresh disposable candidate fixture, initial pinned npm registry access with install scripts disabled, native tsc and Vite, reviewed export, offline relocation rebuild and local HTTP asset checks. It does not enable public Windows writes. The [consolidation report](../../../docs/implementation/M3-CONSOLIDATION-AND-NATIVE-VALIDATION-REPORT.md) documents native results and remaining boundaries.

## Plans and trust boundaries

### Version transition

The operation-scoped version registry has one current version for each operation. Earlier versions are retired for apply; there is no legacy writer or automatic conversion of reviewed digests. When applying, pass the version printed in the reviewed plan with `--plan-version N`. A retired declared version produces `PLAN_REGENERATION_REQUIRED` (exit 1); an unknown newer version produces `PLAN_VERSION_UNSUPPORTED` (exit 1). Regenerate with the same operation and `--plan`, inspect the new payload, and use its new version and digest. The optional flag preserves existing scripts using **current** digests. Immediate predecessor digests matching current state (numeric for init, decimal-string for create/register/export) are recognized for rejection only on enabled writers; changed, older or unrecognized digests cannot be classified without their declared version and return `PLAN_CHANGED` with regeneration guidance. On Windows/macOS a current or unversioned apply still hits the platform guard first. Never relabel a retired digest or reuse a stale approval. See the [plan versioning report](../../../docs/implementation/M3-PLAN-VERSIONING-REPORT.md).


The plan contains the target and existing directory identity, full generated text, proposed membership update and the exact-byte hash of the prior manifest when applicable. Digest is bound to the local path and current state, not a signature or authorization. Review anew after moving the workspace, changing membership, or editing a registered project descriptor. Plan/inspection are read-only. The planned writes field is zero (writes performed by the preview); directories/files/memberUpdate describe intended writes. JSON result envelope is version 1; plan payload versions are **init/export 3, create/register 4**. Device and inode values are exact decimal strings, not JavaScript numbers. Existing workspace/project descriptors and recovery journals remain version 1. Do not publish private path-bearing plans. Exit 0 success, 1 validation/policy, 2 usage/config, 3 filesystem/recovery uncertainty. On Linux only, apply checks strict directory synchronization on the existing parent/workspace before creating a target or lock. A failed check returns `FILESYSTEM_UNVERIFIED` (exit 1) without creating files; later I/O failure can still require manual recovery. `applySupported` is a platform gate, not a durability guarantee. See the [adapter report](../../../docs/implementation/M3-FILESYSTEM-ADAPTER-REPORT.md).

New project roots never overwrite existing names, including case aliases. Managed writes use a workspace lock, exclusive creation, fsync and a staged manifest rename after checking both prior authority and staged bytes. Membership is the declared authority, not directory enumeration. Atomic manifest replacement is not a transaction spanning every file. No hostile filesystem sandbox, defense against noncooperating concurrent path renames or manifest edits, or power-loss certification. Use owner-controlled local Linux directories only, not shared/network/cloud-synced directories. No automatic deletions. Reviewed pin-aware operations are explicit opt-ins below; no public registry publisher, database migrations, production mode or full-stack generation yet.

Inspect/validate/status read the explicitly selected root; --check-files additionally checks all mapped role files and registered project identities/roles, not app behavior, schema or runtime compliance. A valid result may coexist with recoveryPending=true; the status detail warns to recover manually before applying any plan.

## Bounded schema governance (M4 development alpha)

ADR-0016 approves the bounded Draft 2020-12 development profile. Install the CLI's locked dependencies with `npm ci --ignore-scripts --no-audit --no-fund`. No downloads are performed by CLI invocations. Project runtimes remain independent.

```sh
node "$CLI" capabilities --json
node "$CLI" schema-admit customer.schema.json --json
node "$CLI" schema-validate customer.schema.json --data customer.json --json
node "$CLI" registry-check demo --registry-digest INDEX_SHA --json
node "$CLI" create site --profile react-ts --workspace demo --pins pins.json --registry-digest INDEX_SHA --plan --json
node "$CLI" create site --profile react-ts --workspace demo --pins pins.json --registry-digest INDEX_SHA --apply --plan-version 4 --digest REVIEWED_PLAN_SHA --json
node "$CLI" contract-check demo/projects/site --workspace demo --registry-digest INDEX_SHA --project-digest PROJECT_SHA --json
node "$CLI" contract-validate demo/projects/site --contract customer --data customer.json --workspace demo --registry-digest INDEX_SHA --project-digest PROJECT_SHA --json
node "$CLI" export demo/projects/site --to delivery --project-digest PROJECT_SHA --plan --json
node "$CLI" export demo/projects/site --to delivery --project-digest PROJECT_SHA --apply --plan-version 3 --digest REVIEWED_EXPORT_SHA --json
node "$CLI" contract-validate delivery --contract customer --data customer.json --project-digest PROJECT_SHA --json
```

Use an already reviewed registry at `demo/contract-registry/registry.json` and `contract-registry/contracts/<id>/<version>/schema.json` (canonical index, exact schema bytes). Example pins file: `[{"contractId":"customer","version":"1.0.0","sha256":"<64 lowercase hex digits>"}]`. Materialization copies exact bytes into `contracts/<id>/<version>/schema.json`; no latest resolution, rewrite, overwrite, or implicit publish. See the [registry publication evidence](../../../docs/implementation/M4-REGISTRY-PUBLICATION-FIXTURE-REPORT.md) for the separate lab-only publishing mechanism. A governed existing project can be registered with `register ID --workspace demo --registry-digest INDEX_SHA --plan` and a reviewed version-4 apply.

INDEX_SHA must come from independently retained reviewed index bytes, PROJECT_SHA from independently retained reviewed project descriptor bytes (governed apply reports it). The registry hash does not authenticate the publisher or approve a specific project's pin selection; a project digest is mandatory for instance validation. Store approvals outside the mutable workspace. Registry verification checks the full index, closed layout, exact bytes and schema admission. Governed export verifies the descriptor anchor and complete local contract closure. A new version requires separate review; no compatibility inference, auto-upgrade or automatic trust refresh. Registry publication and persistent approval storage are not public CLI functions. Existing `contract-check PROJECT [--workspace PATH]` without anchors remains a weaker read-only byte check; ordinary inspect/validate/status still refuse pinned descriptors; use explicit contract commands for governed operations. Public writes remain Linux-only.

See the [integration readiness report](../../../docs/implementation/M4-CLI-SCHEMA-INTEGRATION-READINESS.md) for invocation contracts, independent checks, limitations and acceptance evidence.

## Interrupted operations

1. Stop all writers and establish that no process owns the lock. Do not automatically remove a lock or retry a write.
2. Inspect the workspace with status --check-files, its authoritative workspace.json, any target directory, and (if present) .ud-lock/operation.json and workspace.next.json. The latter is only staging; never blindly copy it over the manifest. Back up the files.
3. If membership committed, verify the member and mapped entry. If not, a complete project can be explicitly registered after recovery; a partial project must be repaired and reviewed manually or preserved under a different location before retrying. Do not register partial output. An interrupted standalone creation likewise needs manual inspection and preservation before using a new target or retrying.
4. Only after verifying no active writer and deciding what happened, preserve the lock directory at a unique archive location outside the workspace. Obtain a **new** plan and review its digest before registration or creation. There is no automatic unlock or rollback command.

See [M2 report](../../../docs/implementation/M2-REPORT.md), [M1 report](../../../docs/implementation/M1-REPORT.md), [reconciliation](../../../docs/implementation/RECONCILIATION.md) and [Round 8](../../../research/round-8/README.md). No distribution license selected; package remains private.
