# Independent laboratory — foundation

This lane defines requirements and expected results independently of candidate code. No production code imported into the oracle. Use synthetic data only, isolated local execution. No real database, credentials, server, hosted services or experimental performance claims in this first slice.

- [Reference application requirements](specifications/CUSTOMER-REFERENCE-v0.md)
- [Customer contract](fixtures/customer.schema.json)
- [Labeled cases](fixtures/customer-cases.json)
- [First independent oracle](conformance/check_customer.py)
- [Recorded result](conformance/results.json)

Run `python lab/conformance/check_customer.py` from repository root (Python 3.12 with jsonschema==4.26.0, already present during the run; no installation was performed). The oracle verifies the pinned narrow schema and independently authored expected cases. It is not the Node candidate, a complete JSON Schema suite, or a real application reference. Subsequent work adds equivalent reference, optimized and experimental applications only when native dependencies are available and pinned.

## Native filesystem writer experiment

Run `node --test lab/conformance/writer-verification.test.cjs` with Node 24. Independent synthetic filesystem fixtures exercise native process interruption, staging, contention and preservation on temporary directories; no user-supplied paths, CLI implementation imports, dependencies or Windows CLI write enablement. [M3 native writer lab report](../docs/implementation/M3-NATIVE-WRITER-LAB-REPORT.md) records Linux and native Windows outcomes and limitations.

## Native Windows flush feasibility

Native Windows only: run `windows-durability-probe.ps1` via PowerShell from `lab/conformance`, and `node lab/conformance/windows-node-directory-probe.cjs` from repo root. The first is an isolated Win32 observation, the second verifies Node-only access mode and synthetic checkpoint ordering. [Native Windows durability probe report](../docs/implementation/M3-WINDOWS-DURABILITY-PROBE-REPORT.md) records the fixed NTFS results, supported conclusions and open safety gates. No public writer enablement, privileged/volume operation or runtime dependency.

## Native Windows boundary evidence

Run `node --test lab/conformance/windows-boundary-evidence.test.cjs` with Node 24 on either platform. Native Windows only: execute `windows-boundary-probe.ps1` via the existing PowerShell environment. It creates a temporary directory, file and junction and compares independent Win32 handle queries to Node's read-only stat observations. Classifier tests include missing/inconsistent and unsupported evidence, never writer authorization. [Boundary report](../docs/implementation/M3-WINDOWS-BOUNDARY-EVIDENCE-REPORT.md) records the fixed NTFS evidence and proposed next experiment. No host permissions, ACL, case mode, volume or execution-policy changes and no production dependency.

## Proposed future extension

[Human-centric verification and interface research](../research/supplementary/VERIFICATION-AND-INTERFACE-FOUNDATIONS.md) outlines an incremental candidate browser/interaction fixture and shared evidence terminology. No new lab implementation or validation result yet; retain the independently authored expectation, synthetic fixtures, scope and reproducibility principles. Start from the owner trial and a bounded user workflow rather than creating a new testing platform.

## M4.1 candidate schema subset

Run `python lab/conformance/test_schema_subset.py -v` with the already pinned jsonschema 4.26.0 reference environment. Lab-only admission restricts Draft 2020-12 vocabulary before delegating meta-schema/instance validation to the existing implementation. No external references, network, production import or new package; the independent customer oracle remains unchanged. See [candidate scope and decision gate](../docs/implementation/M4-SCHEMA-SUBSET-PROPOSAL.md).

Extended M4.1 lab: `python lab/conformance/test_schema_extended.py -v` and `node --test lab/conformance/schema-integer-wire.test.mjs` (Node 24). The latter is a numeric-token probe using the shared labeled wire fixture; it is not a complete JS schema validator. Standalone synthetic order contract exercises arrays and local acyclic definitions. Python reference remains pinned and optional for the lab only.

## M4.2 registry and platform verification

Use `python -B lab/conformance/run_schema_checks.py` with Node 24 and the pinned test-only `requirements-schema-test.txt` environment. To provision a disposable environment explicitly, create a Python venv and install the six exact versions using its Python pip (`--only-binary=:all: --no-deps -r lab/conformance/requirements-schema-test.txt`, followed by `python -m pip check` inside the venv). Runner performs no install and no real-workspace publication. Model registry operations are byte snapshots; the Linux-only integration tests perform reviewed writes in self-minted disposable temporary directories using the existing gated writer. On other hosts those 15 tests explicitly skip, while the portable model and hash checks still run. No new CLI command. See [registry proposal/evidence](../docs/implementation/M4-CONTRACT-REGISTRY-PROPOSAL.md).

See [Linux disposable publication fixture evidence](../docs/implementation/M4-REGISTRY-PUBLICATION-FIXTURE-REPORT.md) for the original seven test groups, failure checkpoints and open recovery/authority gates. See also [process-exit, contention and recovery fixture evidence](../docs/implementation/M4-REGISTRY-RECOVERY-FIXTURE-REPORT.md) for eight more Linux-only test groups and the final portable runner matrix.


## M4 handover fixtures (H1–H4)

Separate synthetic trusted-controller receipt/claim, reviewed Node-only registry append, controlled CLI subprocess and actual process-death verification. Run the four `*.test.mjs` files listed in the [handover report](../docs/implementation/M4-HANDOVER-REPORT.md) with Node 24; Linux-only fixture writes, native Windows denial and portable output tests. Explicit optional `UD_HANDOVER_BUILD=1` independently builds a disposable exported React project. These are laboratory candidates, not public operations or actual secure authority deployment. Core CLI unaffected; no Xyla runtime dependency.
