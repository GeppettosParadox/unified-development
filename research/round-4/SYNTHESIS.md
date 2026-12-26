# Round 4 synthesis

## Core findings
- JSON Schema is promising neutral shape authority. It is not a static type system, authorization policy, query engine or database migration language. Adopt only a verified subset and preserve projection boundaries.
- Distinguish logical contract, operation view, native representation, runtime enforcement and persistence mapping. Generate shared representations, not one unfiltered global record.
- Existing tools already support consolidation: Ajv compilation/standalone, Zod/TypeBox schema authoring+inference, tRPC inference, GraphQL Codegen. Candidate variants compare identical functionality; no need to reinvent unless measurable gap.
- Prototype/draft/production are contract maturity modes separated from environment and permissions. Protect immutable versions, approve new versions explicitly, pin consumers; separate migration review/action. Hash identity is not compatibility or authenticity.
- Actual type checker required even with generated TS text; static type does not prove runtime values. Do not label syntax checks as compiler tests.
- Prefer simple HTTP JSON reference initially; retain specialized GraphQL, caching, ORM, native database tooling when requirements justify.

## Observed local evidence
| Fixture | Result |
|---|---|
| independent reference vs generated validator | 22 of 22 agreed with expected outcome |
| unsupported keyword | rejected |
| Pydantic default vs strict | accepted/coerced numeric string vs rejected |
| duplicate JSON key | rejected by explicit Python parser hook |
| JSON Schema annotations | format without checker/readOnly not enforced; default did not mutate |
| compatibility | 2 directional breaking counterexamples |
| in-memory DB | 4 integrity violations rejected; public projection excluded private fields; separate ownership predicate; disposable DDL rollback passed |
| HTTP local | 9 of 9 expected responses; explicit response field allowlist; wrong user rejected despite valid shape |
| lifecycle | approved snapshot unchanged after draft edit, tampering detected with deterministic fixture digest |

Two scripts, all stated assertions passed; no independent timing or memory benchmark, no actual TypeScript compilation, no remote DB, no real auth, no full conformance suite. No external packages installed; preexisting Python packages used for independent comparison. Candidate code and digest restricted, not a production validator or RFC8785 implementation.

## Recommendation for next work
- Review proposed Project A v0.1 spec, then implement narrow CLI/manifest validation with actual TypeScript checker and cross-platform testing. No mandatory Project B runtime.
- Round 5 builds conformance/benchmark harness, pins existing implementations, records raw results and compares controlled reference. Start with schema subset, transport, package footprint, generator/portable export. No performance claims from these fixtures.
- Round 6 formalize governance/security/CI and lifecycle enforcement. Round 7 developer/agent UX; Round 8 synthesis. Revisit proposed choices as evidence warrants.
- Open gaps: actual tsc, JSON Schema suite/Bowtie, Ajv standalone and generated type projection parity, parser numeric/Unicode edges, compatibility completeness, auth/security review, real database dialect/concurrency/migration tests, Windows, license audit and target packaging.

49 documentary references, including overlaps with prior rounds. No final adoption, no new accepted ADR, no production release.
