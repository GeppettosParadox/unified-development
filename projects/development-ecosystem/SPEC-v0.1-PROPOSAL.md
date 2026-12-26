# Project A v0.1 — candidate specification

Status: proposal for review, not an implementation or final ADR. Narrow first release consistent with charter. Evidence: Round 3 fixture and Round 4 contract/HTTP fixtures; native TypeScript compiler and Windows unverified.

## Goals
Local-first scaffold and optional governance, independently buildable projects, predictable semantic roles, non-destructive use, no mandatory accounts/services. TypeScript/static web first; native tooling, no Project B runtime. User may adopt existing project read-only. No universal package resolver, ORM, new language, automatic database changes, full schema compatibility or deployment enforcement.

## Candidate physical layout
```
workspace/
  workspace.json
  globals/contracts/registry.json   # optional, only needed for contract governance
  projects/
    demo/
      project.json
      index.html                   # static profile; no empty src/ required
    typed/
      project.json
      package.json
      tsconfig.json
      src/index.ts
```
Standalone project has project.json + own native files. Existing project mapping may point elsewhere. No copying every template or installing dependencies without explicit command/selection. File names are provisional; roles stable, actual paths profile-specific.

## Manifest minimums (examples, JSON shape subject to schema formalization)
Workspace: manifestVersion, workspaceId, projectsRoot, policy/profile revision, optional contractRegistry path, member list or explicit discovery rule (choose one authoritative). Project: manifestVersion, projectId, profileId, profileRevision, roles (entry, source, nativeManifest, tests if applicable), selected capabilities, mode, contractPins (id/revision/digest), explicit exceptions with rationale. No secrets/absolute filesystem paths. Native package manager metadata remains authority for dependencies, lockfile remains resolved authority. Allow independent copy/export with local paths and resolved shared references.

## Initial profiles
- static-web@0: index.html + project manifest; CSS/JS optional; independently viewable in browser or static server, no framework/deps. Browser smoke pending.
- typescript-node@0: standard Node package and src/index.ts, pinned TypeScript dev dependency + tsconfig strict type checking, native commands (npm/pnpm chosen by profile and user). Run/build independently via compiler output rather than native strip alone; select/pin version only after tool availability verification. No mandatory DB/React/GraphQL/Zod. Node stripping lab evidence not tsc evidence.
- Later full-stack reference: small HTTP + approved contract + SQLite local, separate milestone after native profile and schema subset conformance. No production runtime security claims.

## Proposed CLI interface
| Command | Behavior |
|---|---|
| ud init PATH --plan / --apply | plan by default; create new workspace exclusively; no install |
| ud create ID --profile PROFILE --plan / --apply | select only requested capability fragments; derive deterministic plan; refuse overwrite |
| ud inspect PATH --json | read-only structure/project inventory, native references and diagnostics; no plugin loading |
| ud validate PATH --json | manifest/path/roles/profile/pin checks; clear phase/unsupported messages; no automatic changes |
| ud status PATH | mode, approved/draft pins, missing/drift status; machine output optional |
| ud adopt PATH --plan | read-only proposed role mapping; explicit later apply; no file moves |
| ud export PATH --kind source --plan / --apply | first support dependency-free copy and explicit resolved source export; fail when unresolved; runnable artifact deferred |

Naming, flags and exit codes proposed; use explicit apply (no interactive ambiguity), stable JSON diagnostics. 0 successful; 1 validation/policy failure; 2 bad usage/config; 3 I/O or operation failure; document CLI status before freeze. Machine-readable plan lists relative paths, content digest and native commands; no implicit network, no database mutation, no arbitrary shell interpolation. Offline core; native install may require network when user explicitly invokes it; document prerequisite/cache. No auto-run lifecycle scripts. Avoid hidden global state; allow default profile in workspace and project-specific chosen version.

## Minimal lifecycle scope
Record prototype/draft/production metadata and pinned contract artifact; validate metadata and reject approval drift for supported subset. No full production enforcement or auto-promotion until contract compiler, approval workflow and CI gate validated. If unsupported, report and fail closed for production rather than imply compliance. Approved contract versions protected; prototype/draft local overlays only. Source export includes approved referenced snapshots when needed. No DB migration execution. See research/round-4/LIFECYCLE-AND-COMPATIBILITY.md.

## Acceptance gate before release
1. Deterministic plan; no write during plan/inspect; create static and TS profiles from fresh directory.
2. Preserve pre-existing files, reject malformed path/role traversal, reserved names, case collisions/symlinks/reparse points; test partial write failure/recovery, concurrent writers; don't claim security sandbox.
3. Native static browser smoke and true TS compiler positive/negative tests; independently rebuild from clean directory without CLI/root. Pin native tools; no package changes unless requested.
4. Validate missing/invalid metadata with documented exit codes; no unsupported schema or draft admitted as approved.
5. Existing project read-only inspect/mapping; export verify relative paths, no private fields or credentials, native lock/closure, no hidden macro dependency.
6. Windows 11 + Linux tests (macOS later if available; document limits); reproducible command log, user instructions, license review before distribution.
7. No mandatory paid service or AI provider; user may build offline with prerequisites available. Actual usability test by owner.

## Design decisions pending
CLI name, manifest syntax and schema dialect, actual package manager/version and TypeScript release, path ownership and atomic recovery design, compatibility policy, license. ADR-0016/17/18/19 remain Proposed. User review/approval before formalizing. Research rounds may continue while implementation proceeds.
