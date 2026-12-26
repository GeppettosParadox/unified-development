# Dependency architecture — documentary comparison and proposals

## A dependency is not a single quantity

Distinguish: declared direct requirements; resolved transitive identities (name, ecosystem, version, source, peer/feature/platform context); installed files/links; loaded modules at runtime; bundled modules; native shared libraries; external services; build-only tooling. A shared physical cache reduces duplicated storage but doesn't prove that generated applications do not ship repeated code. A package can be absent from runtime and still be essential for builds.

| Layer | Authority | What Project A records |
|---|---|---|
| Capability intent | proposed project/profile manifest | responsibility, provider, reason, phase, requirements |
| Native constraints | package.json, Cargo.toml, pyproject.toml, go.mod | references and change plan; no duplicated authority |
| Resolution | native lockfile/solver | resolved identities, parent paths, version and context; don't invent generic solver |
| Installation | native installer/store | inventory + actual installed bytes; hard links/CoW caveats |
| Artifact | compiler/linker/bundler | output digest, contents, metadata, target |
| Runtime | loader/OS/remote services | observed or declared loads, external endpoints, prerequisites |

## Package manager approaches (not a speed ranking)
| Tool | Documented approach | Useful lesson | Trade-off / evidence gap |
|---|---|---|---|
| pnpm | content-addressed store; linked dependency hierarchy ([R3-001](https://pnpm.io/symlinked-node-modules-structure)/[R3-043](https://pnpm.io/zh-TW/13.x/settings/node-modules)); catalogs ([R3-020](https://pnpm.io/catalogs)) | reuse storage, version alignment, explicit workspace projects | filesystem/link restrictions, peer contexts, export paths; version-specific deploy |
| npm | native manifest and lockfile, clean install ([R3-004](https://docs.npmjs.com/cli/commands/npm-ci/)/[R3-044](https://docs.npmjs.com/files/package-lock.json.html/)); list/dedupe [R3-021](https://docs.npmjs.com/cli/npm-ls/)/[R3-022](https://docs.npmjs.com/cli/dedupe/) | conventional portability, inspect and simplify existing tree | hoisting can mask missing declarations; dedupe cannot resolve incompatible constraints |
| Yarn PnP | resolver map instead of traditional node_modules by default; other install strategies available ([R3-006](https://yarnpkg.com/concepts/pnp)/[R3-007](https://yarnpkg.com/welcome)) | stronger lookup boundaries, constraints/focus | tool/editor integration and loader assumptions; measure actual friction |
| uv | lock + sync environment; exact sync default, editable workspace members [R3-008](https://docs.astral.sh/uv/concepts/projects/sync/) | selected environment closure, separation of installed vs declared | editable links not portable artifacts; Python platform markers/wheels |
| Cargo | version resolution incl. lock priority, optional features [R3-009](https://doc.rust-lang.org/stable/cargo/reference/resolver.html)/[R3-030](https://doc.rust-lang.org/cargo/reference/features.html) | declarative activation and compiler-level selection | additive features/transitive activation, target triples; not every feature is mutually exclusive |
| Go modules | minimal version selection [R3-010](https://go.dev/wiki/Modules) | resolution algorithm differs; simple version governance | module identity/major versions, cgo/native requirements; do not impose npm model |
| Bazel/Nix | explicit environment/build inputs ([R3-012](https://docs.bazel.build/versions/main/hermeticity.html)/[R3-013](https://nix.dev/concepts/flakes)) | isolate toolchain/cache from ambient host | operational complexity; not mandatory for everyday A projects |

Documentation may reflect newer releases than local toolchains. No manager installed beyond preexisting environment, no cross-manager performance claims. Favor existing native resolver; pnpm is a tested candidate, not default for every user.

## Redundancy taxonomy
1. Identical content repeated on disk: use native caching, hard links/CoW; quantify unique allocated bytes separately from apparent bytes. Do not follow arbitrary symlinks during inventory.
2. Multiple resolved versions: inspect dependency paths and constraints; dedupe only compatible versions. SemVer [R3-041](https://semver.org/) is a publisher convention, not proof of compatibility.
3. Multiple implementations of same responsibility: inspect requirements, lifecycle and trust boundary; compare functionality and maintenance cost before replacement.
4. Different phases of same contract: e.g. static type vs runtime validator; single authoring authority can reduce drift but keep separate checks.
5. Unreachable code/unused features: inspect artifact graph, not just dependency list. Tree-shaking has side effects/loader limitations (see packaging).
6. Inactive providers present in manifest: select capabilities before installing, not by installing all then stripping. Optional dependency is not proof of absent runtime code.
7. Redundant configuration: distinguish policy defaults from effective per-project configuration. Do not collapse user-owned native settings silently.

## Proposed responsibility inventory / change workflow
Read native graph via adapter, e.g. npm ls --all / npm explain ([R3-021](https://docs.npmjs.com/cli/npm-ls/)), pnpm list ([R3-045](https://pnpm.io/13.x/cli/list); newer docs, exact version to check). Annotate each edge: declared vs inferred, scope, origin, provider, required/optional, supported targets, license status, source provenance, integrity when available. Unknown capabilities stay unknown; no AI-based auto-removal. Store approved profile/version, effective native graph, and diff for each change. Flag duplicated responsibility; justify exceptions and show alternatives; approval before writing manifests or installing. A0 read-only inspectors first.

Example: adding a PostgreSQL driver triggers a plan for its driver/interface constraints, migration tooling if chosen, host runtime, transitive deps and target support. Only requested provider is selected; SQLite remains separate unless required. A common adapter should expose capabilities and unsupported operations, not imply identical transaction semantics. No database needed for base static profile.

## Graph separation
Workspace membership, contract versions, task dependencies, dependency resolution, artifact inclusion, and deployment services each have different nodes/edges. They may link by IDs, but do not infer one from another. Monorepo is not microservice architecture. Single root policy need not create mandatory shared runtime.

## Security, licensing and accessibility
Use native integrity/lock ([R3-044](https://docs.npmjs.com/files/package-lock.json.html/)), review dependency diff ([R3-029](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-dependency-changes-in-a-pull-request)) and optionally emit standard SBOM ([R3-025](https://cyclonedx.org/guides/sbom/introduction/#page=48)/[R3-026](https://spdx.dev/learn/areas-of-interest/software/)); distinguish inventoried vs unknown components. SBOM is not security audit; provenance ([R3-028](https://slsa.dev/spec/v1.2/build-provenance)) is not proof of correctness. npm audit sends dependency description to registry ([R3-024](https://docs.npmjs.com/cli/audit.html/)); don't require external or paid scanners, disclose outbound calls, never run auto-fix without review. Lifecycle scripts must be explicitly considered; pnpm 10.26 documents granular permissions ([R3-039](https://pnpm.io/blog/releases/10.26)), pin version/settings. No arbitrary plugin or migration execution in MVP. Preserve license/NOTICE and source obligations for vendored packages, check transitive licenses before distribution. No license chosen/adjudicated here.
