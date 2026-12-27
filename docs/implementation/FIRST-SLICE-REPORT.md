# First development slice — verification report

2026-12-26. Scope: reconciliation, read-only Project A CLI preview, independent customer output schema oracle. No production release or npm publication.

| Check | Result |
|---|---|
| Node | v24.24.0 |
| npm | 11.21.3 |
| TypeScript compiler | unavailable (tsc not found); native type stripping only |
| npm cache list | no cached entries returned; no package installation attempted |
| CLI test | 19 test groups passed, 0 failed, 0 skipped, Linux |
| Customer fixture oracle | 26 expected labels matched Python jsonschema 4.26.0 Draft202012Validator |
| Oracle repeat | identical results bytes |
| Windows | not tested |
| Browser / React / full-stack / native tsc | not tested |
| Runtime performance | not benchmarked |

Commands:
```sh
cd projects/development-ecosystem/cli
npm test
cd ../../..
python lab/conformance/check_customer.py
```
Tests create temporary directories, preserve sentinels, reject writes/apply and exercise metadata errors; the CLI reads only a selected descriptor and does not execute native tools. Adversarial fixtures cover duplicate escaped keys, malformed/oversize/deep JSON, UTF-8, relative role path traversal, Windows-name string checks (not Windows OS), symbolic-link descriptor and unknown versions. No actual role file verification, path-race sandbox, authoritative member update, apply, adoption or export. CLI is not typechecked: Node can execute erasable TS without validating its static typing. The package is marked private. No external network or npm installs; actual conventional reference requires real dependencies and tested version pins.

Next: obtain native compiler and reference stack toolchain, finish safe apply + membership transaction and Windows checks; in parallel implement conventional retrieval slice when dependencies available. First engine package only against independently pinned contract/operation cases. Do not bypass compiler, license or security gates. Dashboard remains future lightweight view of GitHub state.
