# M2 — native React/TypeScript workflow and independent source export

Date: 2026-12-27. Status: local Linux alpha implemented and tested; proposed for review. Windows write gate remains open, so M2 cross-platform acceptance is not complete. No public package release.

## Scope

- Project A's profile catalog now defines static-web revision 0 and react-ts revision 1 with explicit capabilities and semantic roles. No mandatory framework/engine runtime. The same reviewed plan/apply mechanism creates standalone or workspace-managed projects; typed projects need no per-project CLI dependency.
- React profile: two runtime dependencies (react and react-dom 19.3.1), four direct development dependencies (TypeScript 5.9.3, Vite 8.4.6, @types/react 19.3.4, @types/react-dom 19.3.0). No React plugin, extra component library, validator, API or database dependency. Vite handles the minimal JSX entry with its native pipeline. Lock v3 retains exact resolutions and integrity, including optional platform entries; 49 non-root lock entries, 22 packages installed in the Linux template run. Do not confuse lock graph count with browser bundle weight.
- CLI itself still has zero runtime dependencies; adds two exact development dependencies (TypeScript 5.9.3 and @types/node 24.19.5) for native typechecks. npm lock used for these too.
- Source export uses a fresh target outside the source; reviewed digest, bounded text, source and target identity, hashes, explicit exclusions, no auto execution. Canonical fixed profile closure, not a general project migrator. Unknown files fail closed; generated native config must match exactly. No embedded secret scan or arbitrary import closure analysis; no production authority or schema promotion.

## Verification

| Check | Evidence |
| --- | --- |
| CLI functional regression | 49/49 grouped tests on Linux, including 38 M1/M0 groups and 11 M2 groups; no failures or skips |
| CLI native tsc | npm ci --ignore-scripts --offline; npm run typecheck succeeded |
| React native positive and negative | actual tsc 5.9.3; working source passed; deliberate number-to-string assignment rejected TS2322, then restored |
| Native production build | npm ci --ignore-scripts; Vite build succeeded on generated project |
| Independent export | exact source files copied into separately allocated temporary directory, no cache/build output, source removed; fresh npm ci --offline and native build succeeded |
| HTTP preview and browser | actual localhost preview returned success; Chromium 158.0.8127.0 rendered expected heading for static HTML and relocated React build; container-only no-sandbox, via local DevTools protocol |
| Independent customer fixture | 26/26, byte-identical M0/M1 output |
| Dependency advisory check | npm audit against initial Vite 7.3.1 lock reported critical Vite and low esbuild advisories; replaced pin, repeated audit: 0 reported for Vite 8.4.6 final lock and 0 for CLI dev lock. Point-in-time advisory check only; not a full security/license audit |
| Windows/macOS | not run; write/apply denied on non-Linux pending native filesystem and recovery tests |

Environment: Node 24.24.0, npm 11.21.3, Linux. Browser wrapper initially failed (missing executable); temporary npm-installed @sparticuz/chromium 158.0.1 supplied the executable outside the CLI/project, and real browser checks passed using CDP. First dump-dom approach did not work with that headless shell; final native smoke uses CDP. npm registry was available for exact pins and cache warming; final project integration explicitly ran offline using the warmed cache. No mandatory paid service; no dependency install, subprocess or network calls by CLI commands. Benchmarks, license and comprehensive supply-chain review not performed.

## Next and limitations

Linux trusted-directory model from M1 remains; no hostile concurrent rename isolation or power-loss guarantee. Windows/macOS writer is not implemented/verified; do not infer compatibility from TypeScript or platform lock metadata. G05 native Linux and G04 minimality evidence improved; G07 Windows and user dogfood remain open, G08 release remains blocked. Export refuses custom role mapping, unknown/additional files and native-config drift (even textual formatting changes); no broad existing-project export, secret scan, database or Project B engine. Native profile version pins and choices are implementation-specific, not new architecture policy.

After M2 review, prioritize Windows actual tests/writer design and M3 owner trial; parallel conventional customer retrieval reference and B contract tooling when ready. Reproduce from CLI folder: npm ci --ignore-scripts --no-audit --no-fund; npm run typecheck; npm test; npm run test:native with a real Chromium binary. See [CLI guide](../../projects/development-ecosystem/cli/README.md) for explicit offline and browser settings.
