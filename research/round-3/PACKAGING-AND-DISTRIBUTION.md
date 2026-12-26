# Packaging, compilation and distribution

## Comparison by operation, not by label
| Operation | Purpose | What it does not guarantee |
|---|---|---|
| Install/fetch | resolve and materialize dependencies | minimal bundle, no network on first install |
| Pack | archive package files per manifest and ignore rules | transitive dependency closure |
| Deploy | materialize runnable artifact | clean reinstallable source, cross-OS binary compatibility |
| Bundle | transform reachable module graph into output | all dynamic imports resolved, no external/native libs |
| Tree-shake | remove provably irrelevant code | remove all unneeded dependencies or preserve behavior with bad annotations |
| Minify/compress | reduce representation/transfer bytes | less memory or CPU |
| Link | combine code/objects and resolve symbols | universally static, portable binary |
| Containerize | capture environment and runtime files | tiny image, no host/kernel dependence |
| Reproducible build | defined artifacts identical with specified inputs | hermeticity, safety or correct functionality by itself |

## Selective packaging precedents
- npm package files/pack rules [R3-005](https://docs.npmjs.com/files/package.json/)/[R3-040](https://docs.npmjs.com/cli/pack/) and git export-ignore [R3-035](https://git-scm.com/book/en/v2/Customizing-Git-Git-Attributes) support curated output; use explicit allowlist and verify archive. Never rely solely on denylist to exclude secrets.
- pnpm deploy [R3-019](https://pnpm.io/pt/11.x/cli/deploy) (11.x rolling docs include later 11.26 behavior) and [R3-002](https://pnpm.io/13.x/cli/deploy) (newer docs) describe isolated dependency materialization. Local 11.25 fixture distinguishes execution from fresh source reinstall. Do not assume later docs apply to pinned installed version.
- esbuild [R3-014](https://esbuild.github.io/api/) performs conservative side-effect analysis and supports graph metadata. Rollup [R3-015](https://rollupjs.org/configuration-options) exposes module side-effect configuration. webpack [R3-016](https://webpack.js.org/guides/tree-shaking/) uses package sideEffects hints. Incorrect purity declarations may eliminate CSS, polyfills, registration or side-effectful imports. Compare same functional behavior, production configs and dynamic import chunks (including requests and parse cost). No JS bundler available/tested.
- Node conditional exports [R3-023](https://nodejs.org/api/packages.html) exposes entry points, not global security boundary. Externalization and environment-conditioned imports may alter actual graph. ESM and CJS/reflective lookup have different optimization constraints.
- GCC sections [R3-038](https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html) + GNU linker GC [R3-037](https://sourceware.org/binutils/docs/ld/Options.html): selected reachable sections can survive while unused input sections are discarded. Fixture here proves a small native example. It is not evidence for JS tree-shaking performance or all static links.
- Go linker [R3-034](https://go.dev/cmd/link/) combines package objects; cgo/dynamic host requirements need separate audit. .NET single-file [R3-031](https://learn.microsoft.com/en-us/dotnet/core/deploying/single-file/) may include runtime and can be trimmed when compatible. Bun/Deno compile [R3-032](https://bun.com/docs/compiler)/[R3-033](https://docs.deno.com/runtime/reference/cli/compile/) embed application/runtime; Node SEA [R3-017](https://nodejs.org/download/v8-canary/v27.0.0-v8-canary202608300bae00b618/docs/api/single-executable-applications.html) canary documents a changing feature set, not installed runtime behavior. A single file may be larger than source plus shared runtime; count shared and per-app costs.
- Python wheels [R3-042](https://packaging.python.org/en/latest/specifications/binary-distribution-format/) are built distribution archives; not necessarily stand-alone executable or compatible with all platforms. Dependency groups [R3-011](https://packaging.python.org/en/latest/specifications/dependency-groups/) aren't included as wheel package metadata.
- Docker multi-stage [R3-018](https://docs.docker.com/build/building/multi-stage) isolates build vs final stages. Artifact may still have OS/library/image costs; avoid forcing Docker for A. Sensitive values should not be embedded via ARG/ENV [R3-046](https://docs.docker.com/reference/build-checks/secrets-used-in-arg-or-env/).

## Reproducibility tiers (proposed terminology)
R0 plan deterministic for same input; R1 dependency reinstall with pinned native lock/toolchain and accessible artifacts; R2 relocated source rebuild independent of original workspace; R3 runnable release on declared target; R4 bit-identical specified artifacts per reproducible-builds definition [R3-027](https://reproducible-builds.org/docs/definition/). R2/R3 are distinct axes, not proof of each other. Hermetic build design [R3-012](https://docs.bazel.build/versions/main/hermeticity.html) aims to remove ambient dependencies; offline install with prepopulated cache differs from fully self-contained distribution. No claim of R4 here.

## Measurements: separate meanings of weight
| Metric | Suggested method | Caveat |
|---|---|---|
| unique resolved identities | native lock graph, version/peer context | direct count not footprint |
| apparent bytes vs allocated unique disk | stat/filesystem metrics, dedup inode or platform-supported metrics | hardlink/CoW/FS sparse data |
| clean/warm install | fixed caches, network bytes, wall/CPU time | network mirrors/cache variability |
| build | clean/incremental elapsed and peak RSS | compilation moves work, cache changes |
| packed source | raw archive bytes + contents + dependency closure | archive alone not install |
| deployed artifact | actual tree/archive, runtime prerequisites | native ABI/OS target |
| shipped browser assets | initial + lazy chunk raw/compressed bytes | cache, JS parse/hydration separately |
| runtime | startup, CPU/RSS/latency / correctness | different workload/targets incomparable |

Use laboratory protocol from Round 2; report raw repetitions and target conditions. Only byte/symbol observation on synthetic C fixture, no timing claims.

## Deployment and independent rebuild are different
A packaged application can run with its materialized dependencies even when the project manifest contains unresolved absolute paths. A source export should include native manifests/lockfile, local artifacts or pinned accessible sources, code, approved contract snapshot, role metadata and tooling instructions. Verify clean rebuild and launch after source workspace/store removed from original location. A runnable artifact should be tested without project CLI and without parent paths, with declared runtime available.

Vendor approved internal tarballs/wheels only when complete closure and licensing permits; prefer pinned registry artifacts for normal connected installations. Include hashes and verify before install when policy requires; relative local URLs, no private registry tokens. For fully offline handoff all closure plus required toolchain installation path must be available; fixture only tests one local package and preinstalled runtime. Avoid blanket vendoring of every global dependency.

## Candidate sequence
A first release: use normal source trees with no mandatory package dependency for static, pinned native toolchain for TS, reject unresolved exports, plan safe files. Later support separate source archive and target-specific deploy artifact. B: measure native selected-provider elimination vs equivalent alternative, compare generated validator and ordinary package. Do not develop a universal linker or package manager absent evidence.
