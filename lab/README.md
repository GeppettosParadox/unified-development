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

## Proposed future extension

[Human-centric verification and interface research](../research/supplementary/VERIFICATION-AND-INTERFACE-FOUNDATIONS.md) outlines an incremental candidate browser/interaction fixture and shared evidence terminology. No new lab implementation or validation result yet; retain the independently authored expectation, synthetic fixtures, scope and reproducibility principles. Start from the owner trial and a bounded user workflow rather than creating a new testing platform.
