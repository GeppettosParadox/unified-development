# Lifecycle governance and compatibility

Proposal consistent with agreed ADR-0009/0010/0011; not a finalized storage format or approved promotion engine.

## Two axes, not one environment switch
Contract maturity: prototype → draft → approved production. Deployment environment: local/test/staging/production is separate. Project may be in exploratory mode against pinned production data contracts but never grant that mode ability to overwrite published contracts, write to live DB without authorization, or publish incompatible artifacts. Security and access controls always apply.

| Mode | Source behavior | Allowed output | Prohibited |
|---|---|---|---|
| prototype | local exploratory overlay; use imported approved schemas as references, may add experimental shapes | local mocks, local schema candidate, diagnostic suggestions | modifying published baselines, automatic global writes, production deployment approval |
| draft | explicit base revision + candidate overlay; compare, validate, test, plan schema projections and reviewed migrations | reviewable generated outputs, compatibility report, migration proposal | promoting or applying production changes automatically |
| production | consume pinned approved revision and verified generated artifacts; no mutations to approved contract | ordinary code/build against contract; approved deployment workflows | using unapproved draft artifacts, redefining global rules or bypassing trust-boundary checks |

Mode change is not a database operation. Prototype permits schema exploration, not accepting untrusted production data. Draft can be built/tested for local/staging exploration but production artifact admission rejects unapproved revisions. Scope policy local and CI; a local CLI alone cannot enforce external deployment, must integrate CI/deploy controls. Keep failure paths clear.

## Versioned storage candidate
```
workspace.json
globals/contracts/
  registry.json
  orders/1.0.0/schema.json
  orders/1.0.0/projections.json
projects/orders-ui/
  project.json               # pin id/revision/digest
  globals/contracts/draft/   # proposed changes scoped to project
  generated/contracts/       # derived, provenance manifest
```
Root registry is one logical authority; smaller workspace could start single JSON doc. Approved files immutable by workflow and protected review/CI, not by symbolic mode name. Reference closure includes schema/projection/dialect/options/tool version. Existing consumers pin immutable id+revision+digest; new revision doesn't silently update. Local overlays refer to base and change set; resolve conflicts explicitly; no merge-by-property across JSON Schema semantics unless proven; allOf isn't general merge. Use explicit whole candidate or validated patch, separate namespace and version; prevent alias collisions. Publish new revision, not in-place replacement; separate pointer/registry update and deployment.

## Identity, drift, compatibility and authenticity
- Canonical bytes: select well-tested RFC8785 JCS implementation (https://www.rfc-editor.org/rfc/rfc8785.html), verify I-JSON constraints incl. duplicate names, invalid Unicode, finite numbers before canonicalization. Pin algorithm and digest; hash complete referenced closure and projection config (deterministic ordered manifest, path-independent IDs). Fixture uses ASCII sorted Python JSON only, NOT JCS implementation.
- Digest detects content differences relative to trusted expected value; doesn't show author authenticity, compatibility or correctness. Sign/review protected refs later; CI checks generated artifact digest against pinned source + generator.
- Semantic version is a policy label, not proof; compatibility depends on consumer direction, operation, serializer and DB semantics. Buf categories (https://buf.build/docs/breaking/rules/) and Protobuf evolution (https://protobuf.dev/programming-guides/proto3/) demonstrate multiple notions. Pact consumer test (https://docs.pact.io/implementation_guides/python/docs/consumer) validates expected interactions, not complete schema containment.
- Unchanged hash doesn't prove compatible external behavior (business logic may change), changed hash can be harmless reformatting or semantics-preserving change under chosen canonical scheme. Separate drift, compatibility and review statuses.

## Directional compatibility examples
| Change | Old producers → new consumer | New producers → old consumer | Other considerations |
|---|---|---|---|
| add required field | breaks if old producer omits | depends old unknown field handling | backfill/build |
| add optional field to closed shape | old values valid new schema | new field rejected by old consumers | request/response contract separate |
| allow new enum value | accepts old enum | old rejects new value | UI exhaustive handling |
| tighten numeric range | old value may invalid | new subset may accepted | existing DB rows |
| rename field | typically breaks | typically breaks | explicit transition adapter |
| add private storage field | no public change if projection stable | same | migration review |
| annotation-only change | validation may unchanged | validation may unchanged | UI/defaults may change |

Witness fixtures: old valid payload misses new required optional note; new pending enum valid new but rejected old. These are counterexamples, not complete compatibility checker. For proposed supported subset can implement conservative known changes + unknown/review; no claiming universal decision procedure. Test actual consumer/contract operations, not just JSON shape. Draft may intentionally break; record new major version/migration plan.

## Promotion plan (proposed)
1. Record base revision, candidate, actor, intended consumers and change rationale; no modify baseline.
2. Validate dialect/subset, resolve allowed refs offline, generate deterministic projections and provenance, compare old/new.
3. Run shape/directional consumer fixtures, static checks, relevant integrations, data migration proposal where applicable. Report unknown compatibility and security risks.
4. Review explicit contract version, digest, scope and approvals; release immutable new revision and audit log in Git. Do not write production DB, deploy, or update existing consumer pins automatically.
5. Consumers explicitly adopt via reviewed plan; if migration necessary, separate reviewed execution targeting exact DB. Keep prior revision for compatibility and recovery.
6. CI production admission: pinned approved version, matching generated output digest, no unsupported/draft artifacts, required conformance and tests. No external mandatory SaaS. Prototype/draft command cannot bypass deployment authorization.

## Diagnostics and waivers
Structured stable codes (e.g. CONTRACT_UNSUPPORTED, CONTRACT_DRIFT, CONTRACT_UNAPPROVED, COMPAT_UNKNOWN, MIGRATION_REVIEW_REQUIRED), path/contract id/revision/phase and human-readable remedy. Redact raw values. Explicit scoped expiry exceptions for conventions; cannot waive authorization/data safety or overwrite immutable baselines. No automatic waiver creation. File history is useful but not tamper-proof if attacker controls repository. Full audit/security review deferred.

## Local experiment
Deep copy approved schema snapshot and digest, edit draft, verify baseline hash unchanged; tamper approved candidate copy and detect mismatch. No signing, persistent registry or actual promotion. Production design must independently enforce immutability/access controls; hash alone is insufficient.
