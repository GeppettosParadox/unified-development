# Contract authority and lifecycle architecture

## Reconcile single root JSON with real ecosystems
Original vision: one root JSON truth. Keep that as logical truth for data contracts, not a document containing every package, identity, query, database migration and UI rule. Recommended evolution: small project may have one local canonical schema; managed workspace uses optional registry.json + immutable contract/version schema/projection files. Registry maps stable IDs/revisions to local path and digest/closure; local pin selects exact version. One writer/authority for each contract revision, not one giant file. Project-owned types that are not shared data contracts stay ordinary TS. Globals in project contain draft/experimental authority, not overwrite macro. Independent builds receive resolved pinned snapshot and generated artifacts; no runtime reads outside project, no shared mutable file dependency.

## Portable contract subset (recommend staged; pending ADR-0016)
Recommend JSON Schema 2020-12 (Round 4 comparison) as authoring dialect, explicitly supported projection profile contract-json-v0. Existing mature validator as reference. Start narrow: closed object with declared required/optional properties, string/boolean/null, bounded safe integer, string enum, homogeneous arrays only if conformance proven, nullable simple types, local refs only after closure tests. Constraints (length, numerical bound) may be runtime-only; generated types cannot imply all constraints. Document supported vs merely recognized annotations and exact defaults for additionalProperties, missing vs null, coercion, number representation, Unicode. Reject unsupported keyword for governed projection; no silently permissive types. Defer arbitrary composition, dynamic/remote refs, recursive schemas, patterns/formats, custom keywords, decimal representations and arbitrary transforms. Full standard validator may support more than projection subset. Test official conformance corpus (pinned applicable subset), independent expectations, actual tsc and generated output. Do not claim full JSON Schema compliance; record bounds and unsupported. No automatic network reference fetch, no executable custom keywords.

## Authority to projections
```text
logical JSON contract (immutable revision) + operation views + pinned generator
  -> type declaration (static checker)
  -> runtime input/output validator (trust boundaries)
  -> public API representation (explicit fields, status/transport outside shape)
  -> storage proposal (native schema, constraints, transactions retain authority)
  -> optional form/config metadata (UI semantics not inferred)
```
Request/response/storage views separate; explicit allowlist prevents accidental leakage. Client validation improves feedback; server checks remain necessary; authentication, authorization, business rules, database constraints, output encoding separate. Schema cannot replace GraphQL's execution or SQL query/planning or cache features. Shared source can reduce authored duplication; generated code is still codegen even if CLI manages it. Compiler remains responsible for program-wide static semantics. No actual TypeScript replacement justified.

## Modes vs environments
| Maturity | Base and authoring | Allowed | Refused |
|---|---|---|---|
| prototype | optional approved pinned base; local free exploration | local mocks, experimental explicitly unprojected shapes, suggestions | change approved baseline, implicit migration, unapproved release |
| draft | explicit base revision + candidate under project globals | compare, validate, generate review artifacts, isolated DB proposals | overwrite published version, apply real DB or deploy automatically |
| production (approved contract) | pin immutable reviewed revision | write ordinary implementation against approved contract, native build | silently redefine rules, unapproved artifacts in production admission |

Environment local/test/staging/production separate dimension; prototype never elevates permissions. Project may build native code without UD but external CI needs independent release policy; do not conflate governance with physical lock or guarantee. Prototype schema inference from TS/data is later **suggestion only**; observed examples cannot infer business constraints or exhaustive schema. Draft can introduce breaking changes deliberately, must report directional compatibility unknowns. No auto promotion based on tests.

## Promotion process (future)
1. Candidate records base, intent, owner, proposed revision, views, target consumers; verify exact base and local ref closure.
2. Validate supported dialect/features, generate deterministic artifacts with source/projection/tool options provenance. Identity digest uses explicitly chosen canonicalization and closure manifest; existing tested implementation for JCS if adopted, not custom sorted JSON as claim. Hash not authorship, authorization or compatibility.
3. Compare old producer -> new consumer and new producer -> old consumer where relevant. Closed object/add optional can break old readers; new enum can break exhaustive code; add required can break old producers. Check actual consumers and DB semantics; unknown requires review. SemVer label not proof. Explicit migration proposals only.
4. Human review binds exact content/version/scope and evidence. Publish new immutable revision; no automatic pin update. Project applies separate pin update plan. CI admission verifies approval provenance, pins, generated artifact drift and required tests independently; external controls needed.
5. DB execution independently authorized against target, schema + data preconditions, dialect, backup restore rehearsal, staged changes and rollback/forward fix; separate deployment decision. No automatic live change or direct model access to database.
6. Retain old revision so rollback is possible if compatible; data rollback may lose writes and must be reviewed separately.

## Example user workflow
Generate landing (no contract). Generate typed service for customer prototype, experiment local JSON and local mocks; pin consumer reference to approved customer/1.0.0 while exploring candidate 2.0.0. Draft adds nullable field, proposes public response view and DB changes separately. Review test results, decide new version. Existing landing/service remain pinned; explicitly update one project to 2.0.0, regenerate artifacts and run native tests; do not change live DB. If failed, keep prior pin. This describes target behavior, not available CLI commands today.

## First release boundary
Only metadata, optional local pin verification against trusted version, and explicit unsupported results. Full dialect/projection/promotion, database proposals and real admission are incremental future milestones. See [Round 4](../round-4/README.md) and [Round 6](../round-6/README.md) for evidence.
