# Round 3 synthesis

## Key findings
| Finding | Evidence | Implication |
|---|---|---|
| Shared disk storage, resolved graphs, shipped artifacts and actual runtime loads are different | documentary pnpm/natively resolved graph, bundler sources | measure dimensions separately, no dependency-count vanity goal |
| pnpm 11.25 deploy materializes runnable selected closure | local T: production app runs after original workspace/store moved; dev/unused absent | native deployment is useful, but verify target/runtime |
| deployed manifest retained an absolute workspace dependency | local T: clean frozen offline install failed ENOENT after original path moved | source rebuild and run artifact need distinct contracts; reject leaked host paths |
| relative vendored package can resolve after relocation from fresh store | local T: packed local dependency + lock + manifest + source builds and runs | candidate source export procedure; not proof of complete closure for complex apps |
| compiler/linker can eliminate unused sections | local T: GCC synthetic static archive link, 48,856 vs 15,912 bytes; both print 42, unused symbols absent after GC | provider elimination is measurable; no extrapolation to runtime or JS |
| simple static/typed scaffold can be dependency-free in lab | local T: 8 grouped checks | Project A can start with small explicit profiles; Node strips types, no tsc |
| native package manager semantics differ | D: Yarn, pnpm, npm, uv, Cargo, Go | annotate rather than replace resolver |

The C fixture reduction is 32,944 bytes (67.43% of baseline, rounded); intentionally oversized unused data. Both binaries link a local static provider archive; the operating system/C runtime may still be dynamic. This is artifact size only, not execution performance, production benefit or a JS benchmark.

## Recommendations
1. Define source export and runnable deployment separately. Relative vendored artifacts are optional, entire dependency closure and licenses must be checked.
2. Prefer selective construction over create-everything/remove-unused; avoid native solver duplication. Use versioned profiles, explicit selected providers; pnpm remains candidate and test baseline only.
3. Use root policy with project-local native manifests/contract references. Portable source must not rely on hidden macro paths.
4. Adopt capability-based dependency inventory with native graphs, actual artifact contents and measured resource cost. Record optional/provider scopes and exceptions.
5. Move Project A into narrow v0.1 design/implementation alongside Round 4 contract/data research. Do not wait for speculative universal engine. Preserve all security constraints and draft/production boundaries.

## Next steps / unresolved
- Profile and CLI spec (init/create/inspect/validate/status, export proposal), select real TypeScript checker and version, local Windows/native build verification.
- Test template-update behavior with an existing generator such as Copier; no automatic migration hooks; currently docs only.
- Compare JS production bundlers with equivalent side effects and dynamic imports, cross-manager cold/warm install and unique disk footprint; no installed external bundlers.
- Test transitive internal packages, peers, optional native dependencies, source tarball reproducibility, secret scanning and source/license obligations.
- Round 4: decide logical contract schema/subset via conformance, transport projection and database migration proposals. Project B stays experimental.
- Licensing/security review remains pending; no native tool selected as mandatory, no public release, benchmark claims limited to exact artifact bytes.

47 documentary records; 3 reproducible fixture scripts, one expected failure in deployment rebuild, no unexpected test failure in recorded runs. Current evidence is Linux x64 only and small fake examples.
