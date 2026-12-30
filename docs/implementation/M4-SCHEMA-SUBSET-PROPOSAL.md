# M4.1 — proposed canonical schema dialect and initial admissible subset

2026-12-30 Pacific. Based on main `4451c04615851a1dcca25502539fdc4f4acb25c3` (merged PR #32). Owner selected M3.14 Option A (ADR-0024), not a new schema policy. ADR-0009 establishes JSON logical authority; ADR-0016 remains **proposed**. M4 naming and exact candidate limits are working engineering choices for review.

## Problem and approach

The original shared authority vision needs a language-neutral validation contract, not another full validator or dependence on an experimental engine. The existing independent customer fixture already specifies JSON Schema Draft 2020-12 with labeled cases and pinned Python jsonschema 4.26.0. Use that as the first executable reference; do not rewrite it, migrate current workspace/project/plan formats, or ship Python as a project runtime.

- Recommended candidate: Draft 2020-12, explicit supported subset, reject unsupported features at schema admission, validate accepted schema/instances with established implementation.
- Alternative: entire Draft 2020-12 initially — broader interoperability but unsupported projections and dynamic/remote resolution can create unverified behavior.
- Alternative: proprietary schema language — not justified; adds new semantics and duplicate tooling.

The experiment tests **schema admission**, not a custom instance validator. The installed reference implementation still performs meta-schema and instance validation. The lab code is isolated and does not enter CLI or generated projects. No network or package installation; no $ref or $id support in this initial bounded experiment.

## Initial candidate (not the final architectural standard)

| Feature | Candidate admission |
| --- | --- |
| Dialect | Explicit Draft 2020-12, root object |
| Object | Explicit properties, required list subset, additionalProperties false; nested closed objects |
| Scalars | String, boolean, null; exact nullable string declaration ["string","null"] |
| String constraints | minLength/maxLength nonnegative integers through 65536, explicit string-only nonduplicate enum |
| Unsupported | Arrays, numeric types, other unions, refs/defs, identifiers, format/default/pattern, composition, conditional and arbitrary keywords; explicit rejection instead of silently ignoring |
| Schema parsing | UTF-8 only, reject duplicate/escaped duplicate keys, malformed/non-finite JSON and isolated surrogates |
| Resource policy | 64 KiB schema bytes, depth 16 below root, at most 256 schema nodes; candidate bounds only, not limits on arbitrary instances or security sandbox |

These restrictions are intentionally narrow: integers/decimal precision policy, arrays, references and reusable modules, annotations, expression/format semantics, compatibility and projection need a second evidence increment before admitting them. Booleans/null and nested closed objects are exercised; only the established customer fixture is the independent labeled workload. No cross-language equivalent validator or production deployment demonstrated.

## Executable verification

Run from repository root:

```sh
python lab/conformance/test_schema_subset.py -v
python lab/conformance/check_customer.py | cmp - lab/conformance/results.json
```

Python reference dependency jsonschema 4.26.0 already installed. Five unittest groups passed (26 original customer-labeled subcases, nested positive/negative controls, unsupported keywords including remote reference, malformed shape, duplicate key/encoding/number/resource bounds). Original independent oracle output remained byte-identical. No new dependency, runtime CLI behavior, generated project, filesystem policy or current manifest/plan version modified. No native Windows schema run or cross-language/TypeScript projection claim; unchanged M3 regression evidence is not a fresh test run.

## M4 sequence and acceptance

1. Dialect/subset: review this candidate and agree an initial profile of supported features. Extend the experiment for actual reference workloads, e.g. arrays and explicit safe numeric semantics, before runtime adoption. An approved dialect is not approval for all features.
2. Authority/versioning: define local canonical location, stable contract ID/version and content hash, immutable approved baseline, explicit publish/pin policy; distinguish contract, descriptor and plan versions.
3. Global/local inheritance: define explicit contract references/overlays and precedence; no implicit merge that changes pinned behavior or ambiguous duplicate authority.
4. Cross-project relationship: independent consumers resolve pinned local snapshots; detect drift, missing references and incompatible updates; do not require a workspace runtime to run.
5. CLI integration: inspect/validate/plan changes, explicit reviewed changes, no implicit writes/network, retain platform safety; add version transition only when payload semantics change.
6. Verification: independent positive/negative data and multi-project fixtures, cross-language consistency, portability and rebuild checks; decide adoption, not a compiler/engine expansion.

Material decisions (dialect, admitted numeric/reference semantics, authority location, pin/compatibility rules, inheritance, runtime package) require owner review. Current code is only a proposal scaffold and executable policy experiment; no second canonical schema source, no replacement of existing CLI metadata validator, no migration or production release. Owner dogfood trial remains separately pending.
