# Laboratory architecture — proposed

Applies self-similar governance at the level of an experiment, module or full app, without requiring every function to have its own lifecycle directories. Project B has no required runtime relationship to Project A.

## Logical roles (folder names and external API not approved)

| Role | Contents |
|---|---|
| contract | versioned capability/behavior, supported subset and exclusions, threat model, workload assumptions, units |
| baseline | conventional runnable app, pinned lockfile/toolchain, unchanged artifact and input hashes |
| candidates | individually replaceable variants, same contract; reference adapter independent of candidate internals |
| fixtures | explicit cases, generated inputs, regression corpus, expected outcomes, test data classification |
| adapters | common protocol for setup, execute, verify, teardown; target-specific measurement; capability flags |
| runner | plan, bounded subprocess invocation, correctness gate, paired measurement schedule, failure accounting |
| evidence | immutable run IDs, raw observations, environment, commands, source hashes, tool versions, errors, exclusions |
| analysis | descriptive and inferential analysis; comparisons by workload; diagnostics, trade-off matrix |
| decisions | experiment proposal, evidence links, independent review, status, rollout/rollback plan |

Physical topology must stay configurable as in ADR-0002. These are responsibilities, not an implementation requirement or a new CLI command contract.

## Experiment contract

Define before seeing results: research question, requirement, baseline, candidate(s), exact supported behavior/error model, input distribution, metrics with units/direction and target budgets, environment controls, stopping rule, planned comparisons, known trade-offs, security/cost/license conditions and acceptance criteria. Pin a baseline release and retain the original; update separately when a new reference is warranted. An independently optimized conventional variant should be included before claiming replacement benefits. Do not compare modified contracts as equivalent.

Suggested process: plan -> prepare -> conformance -> integration/adversarial -> measure -> analyze -> review -> optional trial -> recommended -> approved standard. New work never mutates pinned approved baselines. Failure at a required gate means no promoted performance claim; exploratory debugging data marked accordingly. Failures/timeouts/missing outputs are explicit, not dropped samples. Separate review of schema and database migrations. Promotion is human-approved; no automatic adoption from a score.

## Correctness dimensions

- example and boundary tests; actual type compiler checks where applicable
- reference comparison plus separately stated expected cases (reference itself can be wrong)
- pinned standards corpus, feature support report, not applicable vs unsupported vs fail
- properties (invariants, round trips, idempotence, determinism where specified), seeds, minimized/replayable counterexamples
- integration, concurrency, resource limits, error paths, malformed input, authorization and isolation
- mutation checks for test adequacy; fuzz selected boundary parsers; no proof from finite tests
- compatibility in both relevant directions and migration rollback/recovery where applicable
- compare visible semantics: accepted values, outputs, error categories, coercion, defaults, ordering, constraints, side effects. Matching boolean validity is not equivalent developer experience or security.

## Diagnostics and trace

Use stable stage IDs: prepare, resolve, generate, compile, parse, validate, authorize, persist, serialize, verify. Record run/variant/workload identifiers, stage start/duration/outcome, count/errors, parent correlation and optional resource counter. No secret data, personal paths, real user input or credentials; redact allowlisted attributes at capture. High-cardinality values and traces off by default for deployed projects. Measure instrumentation on/off separately; don't compare instrumented candidate to uninstrumented baseline. Align with OpenTelemetry naming when feasible, not mandatory SDK/collector.

## Failure modes and guardrails

No arbitrary shell from untrusted project manifests; trusted explicit adapter commands only, bounded timeout and resource use, disposable temp dirs and no real databases. Runner does not confer sandboxing just because it uses subprocesses; future network and filesystem isolation must be verified. No posting of sensitive traces, secrets, local paths or unreviewed artifacts. No automatic installs from untrusted registries. Do not let candidate code define its own acceptance criteria. Review runner and fixture changes separately from candidate improvements where practical.

## Prioritized workloads

P0: schema subset (current narrow fixture), real Ajv standalone + selected TS validation alternatives with tsc, generator new/repeated/invalid/adopt/export against actual local toolchains.
P1: typed end-to-end retrieval flow, baseline native HTTP JSON and a conventional React/Node/Drizzle profile; optional GraphQL alternative only when feature parity established; local SQLite plus separately provisioned PG; profile/driver activation, portable build, browser interaction.
P2: concurrency, failure injection, schema evolution, migration proposals, cross-language contracts, hardware-specific tests and opt-in agent workflows.

No production engine, authoritative architecture revision, signed provenance or security certification in this round.
