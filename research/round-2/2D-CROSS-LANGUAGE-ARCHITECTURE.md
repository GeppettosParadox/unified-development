# 2D — Cross-language roles and coupling

D/I/H. This is a proposed semantic role model, not a finalized directory layout or a universal build engine.

## Translation table
| Semantic role | TypeScript/Node/pnpm | Python | Rust/Cargo | Go |
|---|---|---|---|---|
| project identity | package.json | pyproject.toml | Cargo.toml | go.mod |
| source roles | src, configured entries, package exports | import package, src layout or flat | src/lib.rs, src/main.rs, configured targets | packages / cmd convention, module path |
| dependency declaration | dependencies/dev/peer/optional | project deps, extras, groups, build-system | dependencies/features/targets | require, replace, workspace |
| resolution | pnpm lock + workspace protocol | selected installer/lock strategy | Cargo.lock/features | module graph/MVS/go.sum checks |
| build output | JS/assets/npm tarball or executable | wheel/sdist | binary/library | native binary or package |
| validation/test | tsc/test scripts | type checker/tests | cargo check/test | go test/vet |
| native provider hook | package exports + explicit adapter | metadata entry points | features/trait-bound providers | interfaces/explicit registration |

Sources [R2-028](https://packaging.python.org/en/latest/guides/writing-pyproject-toml/)/[R2-029](https://pnpm.io/workspaces)/[R2-030](https://nodejs.org/download/release/v22.11.0/docs/api/packages.html)/[R2-026](https://doc.rust-lang.org/stable/cargo/reference/cargo-targets.html)/[R2-027](https://go.dev/wiki/Modules)/[R2-058](https://doc.rust-lang.org/cargo/reference/features.html)/[R2-059](https://docs.python.org/3.13/library/importlib.metadata.html)/[R2-061](https://docs.npmjs.com/cli/configuring-npm/package-json/)/[R2-024](https://go.dev/ref/spec). Cross-language syntax/conventions are illustrative; exact native command and toolchain versions to be pinned per adapter. Java service loader and JVM [R2-057](https://docs.oracle.com/en/java/javase/26/docs/api/java.base/java/util/ServiceLoader.html)/[R2-031](https://docs.oracle.com/en/java/javase/26/docs/specs/jvms/jvms-1.html) and CLR [R2-032](https://learn.microsoft.com/en-us/dotnet/standard/managed-execution-process) add examples but no profiles proposed initially.

Important differences: dependency resolution algorithms do not map one-to-one. Cargo features combine conditional capabilities; optional features can be activated transitively. Go module selection uses declared minimum versions; packages and modules are not interchangeable. Python build dependencies differ from runtime dependencies; an installer/lock policy is an additional choice. Node package exports can restrict public imports. pnpm workspace dependencies may refer to local packages and need an export resolution plan. Never flatten native dependency metadata into one hypothetical universal resolver.

## Three independent axes of organization
- Workspace graph: which projects are members, where they live.
- Contract graph: which approved schema revision, operation or public interface each project consumes.
- Build/runtime graph: actual packages, services, native libraries and tasks. Native tooling remains authoritative for resolution; our graph annotates responsibility rather than replaces native lockfile.
A fourth task graph may describe execution dependencies, but do not infer runtime relationships from folder nesting. A microsite is a project, not necessarily an independently deployed microservice.

## Cross-language manifest sketch (proposal, not specification)
Declare manifestVersion, projectId, profileId/profileVersion, roles (relative paths), capabilities (selected provider/version), supported contract revisions, native build commands (argument lists not shell strings), required runtime/toolchain, artifact expectations, declared exceptions. Resolve role mappings at CLI boundaries; do not require application framework imports from the CLI. Keep explicit project-owned manifest separate from native package manager manifest to avoid duplicated dependency authority. An explicit root workspace may refer to projects but must not be their only source of required configuration.

Canonical defaults for generated projects; existing project mapping can point to native route/file requirements. Normalize paths across Windows/POSIX, reject escapes/symlinks outside approved root, detect collisions (case-insensitive filesystems), avoid reserved names. Plan → show diff → apply only intended writes; no auto-moving an existing application. Avoid mandatory empty folders and redundant metadata.

## Coupling strategies and lessons
| Precedent | Model | Useful lesson | Risk |
|---|---|---|---|
| Parnas [R2-022](https://experts.mcmaster.ca/scholarly-works/2169027) | decomposition criteria | hide changeable decisions behind meaningful boundaries | excessive indirection; read full paper later |
| Linux driver binding [R2-056](https://docs.kernel.org/6.10/driver-api/driver-model/binding.html) | device/driver association via common model | separate capability from provider and lifecycle | hardware analogy is not application ABI equivalence |
| Cargo features [R2-058](https://doc.rust-lang.org/cargo/reference/features.html) | compile-time capability selection | enable only needed providers | features can compose transitively; test combinations |
| npm options/peer metadata [R2-061](https://docs.npmjs.com/cli/configuring-npm/package-json/) | package-level optional integration | avoid installing every host package | optional install is not guaranteed bundle exclusion |
| Java ServiceLoader [R2-057](https://docs.oracle.com/en/java/javase/26/docs/api/java.base/java/util/ServiceLoader.html) | service interface/providers discovered via declarations | namespaced provider contracts | discovery and loading introduce dynamic code |
| Python entry points [R2-059](https://docs.python.org/3.13/library/importlib.metadata.html) | installed-package metadata discovery | registry is independent of concrete implementation | untrusted plugins may execute arbitrary code |
| WIT [R2-055](https://component-model.bytecodealliance.org/design/wit.html) | cross-language component interfaces | explicit contract/world boundaries | serialization, host grants, ABI overhead |
| Serde [R2-045](https://docs.rs/serde/latest/serde/) | data-model vs encoding separation | shared logical model, distinct format adapters | unsupported mapping and format semantics |

### Proposed provider lifecycle
Plan selects capability and compatible provider → resolve transitive prerequisites/constraints → audit manifest/license → install selected implementation only → build/static inclusion → initialize with explicit configuration and host grants → execute through narrow interface → dispose/report. Keep planning separate from execution. Do not dynamically import arbitrary packages merely to discover them; first release uses allowlisted local profiles. Optional provider toggles change declared closure; regeneration is reviewed, not uncontrolled runtime hot swapping. Existing production pin stays stable.

### Boundary alternatives
- In-process static binding: simplest for MVP; lowest coordination overhead, shared crash/security domain.
- Dynamic plugin: flexibility; ABI, startup, safety and version compatibility issues. Defer until a concrete need.
- Subprocess adapter with JSON messages: works across languages; IPC, latency, permissions, framing, cancellation and diagnostics.
- Wasm component: explicit host interfaces; evaluate ABI, availability and copy overhead. Research only.
- Network service: separately deployable and scalable; adds network/auth/retry costs and not necessary for normal local projects.

One provider interface per meaningful capability; do not impose identical APIs on incompatible semantics. E.g. SQL and document stores may support common single-record read but differ in joins, transactions, indexes and consistency. Capability declaration should expose unsupported operations, not fake them.

## Packaging and export
pnpm workspace [R2-029](https://pnpm.io/workspaces) plus local demonstration: pack rewrites workspace:* to a versioned dependency, which is still external to that tarball. Export must resolve each internal dependency by published artifact, vendored licensed source, or self-contained build. No symlink or absolute root assumption. Verify from independent temp dir without access to macro root; preserve lockfile/toolchain, contract snapshot, and artifact checks. A project may optionally use central toolchain while managed; portability requires explicit export and proof, not central installation alone.

## Proposed MVP decision gate
Compare smallest native profile generator vs adapter-based composition on static/TS fixture; test standalone export + managed workspace; confirm native path conventions are preserved. No bespoke language, package manager, universal ORM or runtime layer needed at this stage. Formalize schema/interface after fixture results; no new ADR approval implied.
