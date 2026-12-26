# Tiny local demonstrations (not benchmarks)

Run `bash research/round-2/fixtures/check.sh` from repository root. Requires Node with native TypeScript stripping (tested v24.24.0), pnpm v11.25.0, Bash and tar. Temporary directory, no registry downloads, external dependencies or production project files. Offline install with lifecycle scripts disabled. No requirement to install these versions globally. Not tested on Windows/macOS.

## Observations
2026-12-26 execution environment: Linux shell, Node v24.24.0, pnpm 11.25.0. A TS assertion did not validate untrusted JSON: output `{"typedResult":"101","resultType":"string","runtimeGuard":false}`. Node stripped annotations; this is not a tsc static-check test (tsc not installed). TS assertion is not runtime evidence.

pnpm workspace installed local dependency offline, app printed 42. Packed tarball listed index.js and package.json; manifest rewrote workspace:* to 1.0.0 and did not include the shared package. A copied dependency-free standalone app ran and printed standalone-ok. This proves only the fixture; NOT that shared app can be exported and run standalone without resolving its dependency, and NOT a general offline guarantee. An export test must separately resolve internal dependency artifacts and test from outside workspace. No timing values are interpreted as benchmarks.
