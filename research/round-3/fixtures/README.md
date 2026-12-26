# Round 3 reproducible local fixtures

Run from repository root:
```sh
node research/round-3/fixtures/generator.mjs
bash research/round-3/fixtures/export.sh
bash research/round-3/fixtures/linking.sh
```
Linux x86_64, 2026-12-26; Node v24.24.0, pnpm 11.25.0, GCC Debian 14.2.0-19, GNU ar/nm/linker. Bash and tar for package fixture. All use disposable files, no external packages/registry, scripts disabled for pnpm install; offline mode is not a network sandbox. No secret paths in committed outputs. No external dependency installs. Preexisting toolchains required; not tested on Windows/macOS.

## Generator
8 grouped assertions: deterministic dry run with no writes; static file selection; typed native execution prints 42; existing target preserved; bad names and unknown profile rejected; case collision rejected; symlink target unchanged; copied typed project runs after original workspace removed. No browser validation, actual static type check (tsc absent), adversarial filesystem race, rollback/atomic commit or general existing project support. Lab only.

## Export
Managed app prints shared. pnpm deploy --prod copies runtime provider, excludes dev/unused direct providers. Generated dependency is form r3-shared@file:///.../ws/packages/shared. Move workspace and store: deployed node index.js still runs. Then move node_modules and install with fresh store + frozen lock: expected failure ENOENT scanning original workspace path. This negative test is required to demonstrate distinction on pinned 11.25.0; if future versions behave differently, update characterization rather than force failure. Prepare relative file:vendor/r3-shared-1.0.0.tgz via pnpm pack, generate lock offline, relocate just code/manifest/lock/local artifact; frozen install offline into another fresh store, node --check and start pass. Local tarball read may be labeled downloaded by pnpm progress; no registry package needed. Only one toy dependency; no native/peer/transitive complexity.

## Linking
GCC compiles provider object into local static archive; one function used, another and 32 KiB synthetic data unused. Both outputs print 42. nm sees unused and unused_bytes in baseline, not selective output. File sizes observed: baseline 48,856 B; selective 15,912 B. Different compilers/linkers/environment may produce different byte sizes; no runtime performance conclusions. Re-run compares functionality and symbols, not exact file sizes.

## Results and limitations
All three recorded runs exited 0; the expected deployment fresh-install failure was observed and handled. No unexpected failures. No full framework test, no package manager speed benchmark, external security/license audit or bit-reproducibility claim. Lab scripts output temporary locations locally; never publish raw environment logs or private paths.
