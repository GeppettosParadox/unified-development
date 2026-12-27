# Master architecture blueprint — candidate

## Three planes, two projects

```mermaid
flowchart TD
  U[Human or agent] --> A[Project A: local CLI and policy]
  A --> W[Workspace descriptor and member roles]
  W --> C[Versioned contract registry and profile catalog]
  A --> P[Plan and scoped apply]
  P --> N[Independent project native files and artifacts]
  N --> T[Native build and runtime tools]
  B[Project B: isolated candidate implementations] --> L[Independent lab and reference builds]
  N --> L
  L --> R[Evidence and human review]
  R --> V[New approved versioned profile]
  V --> C
```

**Control plane** = local CLI, metadata, planning, validation, artifact provenance, versioned profiles. **Application data plane** = ordinary application execution, framework, transport, runtime validation, DB and deployment controls. **Evidence plane** = pinned references, isolated candidates, independent tests and reports. No dependency arrow from production runtime to Project B. Approval changes future profiles, never rewrites existing pinned projects.

## Proposed physical topology (illustrative, not committed)
```text
workspace/
  workspace.json
  globals/                      # only when shared capability selected
    contracts/
      registry.json
      customer/1.0.0/
        schema.json
        projections.json
  projects/
    landing/
      project.json
      index.html
    service/
      project.json
      package.json
      tsconfig.json
      src/index.ts
      globals/contracts/draft/   # only if created, locally owned
      generated/contracts/       # explicit immutable input + derived artifact metadata
```

Standalone project: same native files and project.json, no macro needed. Adopted external project: managed workspace probe and proposed mapping; don't move it or use relative escape paths. First release can inspect any explicitly chosen root without enrolling outside-member roots. Later enrollment of external roots needs explicit user-authorized mapping outside manifest path syntax or separate registry config; defer cross-root writes. No empty frontend/backend/database folders. A project is not a microservice unless deployment semantics require one. Workspace members can be libraries, apps, services, static pages, CLI tools. Native folder names (Next routing, Cargo, Python packaging) preserved. Monorepo package manager support is optional future, not a requirement for logical workspace.

## Authority model

| Fact | Authoritative owner | Derived consumers / conflict resolution |
|---|---|---|
| Project identity and membership | workspace.json member entries with stable IDs | project.json must agree; ID/path conflict error; directory scan candidate only |
| Architectural roles/capability intent | project.json/profile revision | Native adapters verify paths and semantics; mapping is not proof |
| Native dependency requirements | package.json and corresponding native manifests | Profile proposes baseline; do not duplicate full declarations in workspace |
| Resolved dependency graph | native lock/manager | Dependency report derived; no second resolver |
| Contract shape and constraints | one logical JSON Schema authority per id/revision, registry indexes trusted snapshots | Local pinned copy and types/validators are derived; drift error; no implicit runtime import |
| Contract operation views | reviewed explicit projections tied to source revision | request/response/types; no storage model exposure |
| Storage schema and constraints | native DB migrations/schema and actual DB | Contract adapter proposes changes; no auto migration |
| Governance policy | versioned workspace/profile policy and explicit approvals | Local validation reports; external CI/service actually enforces |
| Runtime authorization | resource-serving system and identity policy | Never infer permission from manifest or schema |
| Research evidence | immutable reference/candidate/run records in Git | Derived dashboard; issues/roadmap authoritative, no separate project-management DB |

Precedence: invariant > approved policy > profile convention > local preference; approved exceptions only for eligible policy/convention and bounded scope. Unknown or incompatible versions block sensitive operation. Explicit pins; no automatic changes when global updates. Project config can narrow policy, never expand permissions. Native configs not rewritten to satisfy cosmetic preference.

## Responsibility slices

| Component | Input -> output | Scope/implementation direction |
|---|---|---|
| Descriptor reader | bounded UTF-8 JSON -> validated config/diagnostics | strict shape, duplicate keys, version checks; no arbitrary execution |
| Profile catalog | known profile ID/revision + selections -> fixed capability set | local allowlisted data, no plugin system initial |
| Capability planner | selected capabilities + native constraints -> deterministic file/dependency plan | compose only needed fragments; detect conflicts and file ownership |
| Role resolver | explicit role -> relative path(s) and provenance | no guess in approved mode; absent vs unsupported vs ambiguous |
| Plan/apply boundary | user-authorized digest/scope + current state -> result/recovery | filesystem enforcement; never silently overwrite |
| Validator/status | manifest, profile, role, pin -> diagnostics | read-only; no native build/script automatically |
| Exporter | explicit allowlist + native closure -> independent source | reject unresolved private/external refs |
| Adapter (later broader) | declared capability, target, options -> native plan or evidence | supported/unsupported states, explicit commands, no shell injection |
| Contract projector (later) | pinned schema, operation views, target -> reviewed derived outputs | independent conformance, no auto-approval |
| Diagnostics | typed stage event -> human/JSON output | stable codes, redaction, no mandatory telemetry/cloud |
| Evidence runner (B) | pinned workloads, reference/candidate -> results | isolation, independent correctness gate, reproducibility |

## Component contract and native adapters
Define each module's purpose, input schema, output schema, failure codes, side effects, capabilities, dependencies, version, ownership and test entry points. Use pure functions where practical; separate data planning from effects. For v0.1 this is internal module boundaries, not a runtime plugin ABI or microservice fleet. Future adapter contract declares provider/versions/targets, supported features, lifecycle operations, artifact closure, trust requirements and known restrictions. Native tool command is executable + argv + cwd + bounded env, never shell string supplied by manifest; user can run native tools directly. Unknown adapters not loaded by inspect. Choose adapter by selected capability at plan time, not install-all then tree-shake. Build-time selection, package inclusion and runtime activation are separate; verify actual lock and shipped artifacts.

## Recurrent architecture
At meaningful scopes (workspace, project, engine, separately replaceable component): identity -> responsibilities -> dependencies -> contracts -> implementation -> verification -> version/evidence. Repeat vocabulary and interactions, not folder copies or approvals for every helper. Use normal source code for ordinary internal types. Keep single root-level entry for workspace inspection and local project-level metadata for autonomy; no mandatory global runtime file. Separate governance from implementation, so native tools remain usable.

## Trust and failure boundaries
Plan/inspect cannot write or execute; apply explicit reviewed scope, exclusive writes, current revalidation; no package install unless separately chosen native operation. Link escapes, races, collisions and partial failure require testing, not just path normalization. No credential in metadata/artifacts. No real migration, deployment, untrusted agent execution or plugin code in first release. Runtime boundary retains parser, validators, authentication/authorization, DB constraints and output encoding. If an unsupported production capability is requested, report blocked, never green. A local CLI cannot guarantee enforcement outside its execution path. See [Round 6](../round-6/README.md).
