# Local laboratory demonstrations

Executed 2026-12-26 on shared Linux x86_64, Python 3.12.16, jsonschema 4.26.0, npm 11.21.3 (Node 24.24.0 observed). No new external package was installed for the Python experiment. Reproduce with those versions already present, from this directory (normal Python, not -O):

```shell
python lab.py --output local-results.json
python dependency-graph.py > local-dependency-results.json
```

Do not overwrite checked-in observations. No account or paid service. Python needs the reference jsonschema dependency installed separately; the companion synthetic npm graph uses temporary local tarballs and an offline install, no network fetches requested, ignores lifecycle scripts. No general sandbox/network enforcement assertion.

## Lab fixture

528 case instances (16 explicit, 512 seeded generated, possible repeated values). Boolean acceptance of a fixed object with required name, integer age from 0–120 and boolean active; no extra keys. Reference is installed Draft202012Validator; candidate is handwritten specialized logic, **not a schema generator/general-purpose validator**. Both agreed with separate expected labels and each other across the corpus. Negative control accepts boolean ages as integers and failed 38 cases, was not timed. Three workload classes (valid-only, invalid-only, mixed); seven paired fresh processes per class, randomized order within pair with fixed seed, 3 untimed warmup batches, 10 timed batches per process. Preflight performed no timing before required correctness gate. Each worker re-checks its expected outcomes, verifies output digest across variants and consumes sum of output values. Batch time divided by operations, not request latency. Process wall includes startup, local IPC, correctness, warmup and timing; initialization includes reference import/schema check and construction; not apples-to-apples full CLI startup. RSS is high-water mark including interpreter and dependencies; not per-op allocation. Script and fixture digests are deterministic identifiers, not signed provenance.

Two completed executions (42 timed workers each, 84 total, plus preflights) used identical corpus/script/schedule and same shared host. Both passed correctness checks. No independent machine replication; warmup stability, process affinity, frequency, competing load and container quotas not controlled. Fixed loop count yields very short candidate batches (timer/scheduling noise); sample sizes and repetitions insufficient for inferential conclusion. Inputs are Python objects, not parsed JSON bytes; no error diagnostics, schema compilation/generation, arbitrary schemas, strict parsing/security, authorization, references, formats, or wide dialect feature parity. Do not report this timing as an advantage over Zod/Ajv/TypeScript, nor as a production recommendation.

| Workload | Run 1 reference median ns/op | Run 1 candidate median ns/op | Run 1 median paired ratio ref/candidate | Run 2 reference median ns/op | Run 2 candidate median ns/op | Run 2 median paired ratio |
|---|---:|---:|---:|---:|---:|---:|
| valid | 17742.4 | 259.5 | 68.72 | 19096.6 | 277.6 | 66.08 |
| invalid | 14163.4 | 235.1 | 60.80 | 13334.1 | 197.4 | 62.54 |
| mixed | 15682.2 | 267.2 | 57.96 | 16571.5 | 260.9 | 59.46 |

Raw observations and descriptive statistics: lab-results.json (first run after implementing preflight separation) and lab-results-repeat.json. The first development run before separating preflight from timing was not included as an experiment result; no data selected by speed. Run 1 invalid-workload paired ratio varied from 22.89 to 97.68; enough to demonstrate why raw ranges and conditions matter, not evidence of a stable product-level speedup. Candidate omits general schema processing and diagnostics; the initial hypothesis is merely that a fixed contract can reduce per-call overhead. Proper next experiment compares an existing compiled validator and a candidate with feature and error parity, calibrated duration, multiple machines and actual app-level effects.

## Dependency graph fixture

dependency-graph.py packs three synthetic local packages; app declares left and right, each depends on shared leaf. Installs offline into disposable temp directory with npm, inspects npm ls and CycloneDX SBOM output. Observed: two direct dependencies, three unique name+version dependency pairs, four logical graph edges, one installed leaf copy, three fixture components found in SBOM. Local tarball paths and raw SBOM omitted from publication, only count/name summary retained in dependency-results.json. This illustrates graph vs physical copies, not real-world package weight, reachability, license audit or behavior across other package managers. Assertions passed; no actual user files changed.
