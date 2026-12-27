# Project A — initial CLI preview (private, 0.0.1)

This is the first implementation slice, not the v0.1 release. Run with Node 24 via native TypeScript stripping (erasable TS syntax). Actual tsc checking remains required before release; it was unavailable during this slice. No runtime dependencies, install, build, network or workspace writes. The tool emits plans only. No apply command, adoption writes, database access, production approval or npm publication.

From this directory:
```sh
node src/cli.ts --help
node src/cli.ts init demo --plan --json
node src/cli.ts create demo --profile static-web --plan --json
node --test test/*.test.mjs
```

The plan is an illustrative standalone static project plan; membership transaction handling and managed creation await the writer milestone. A plan contains relative output paths and complete text, with a deterministic hash of the plan payload, not authorization. No source file or target is written. Inspect/validate/status read a specifically selected root descriptor only and report metadata validity, never runtime compliance. Unknown fields and duplicate keys rejected; no arbitrary plugin loading. File links rejected for descriptor itself; parent path/race protection and hostile filesystem isolation not established. Native user must explicitly select a trusted root. Only a small role map subset, no actual role file checks or contract pin checking. Output is version 1; JSON requested results are JSON-only except argument errors on stderr. Exit 0 success, 1 validation/unsupported policy, 2 bad arguments/config, 3 I/O. Apply always rejected. No automatic profile install. Static profile only in this preview. Typed profile pending actual native compiler and lock.

See [reconciliation](../../../docs/implementation/RECONCILIATION.md) and [Round 8](../../../research/round-8/README.md). No license selected for distribution; package marked private.
