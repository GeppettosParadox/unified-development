# M4.1 — proposed canonical schema dialect and initial admissible subset

2026-12-30 Pacific. Based on main `4451c04615851a1dcca25502539fdc4f4acb25c3` (merged PR #32). Owner selected M3.14 Option A (ADR-0024), not a new schema policy. ADR-0009 establishes JSON logical authority; ADR-0016 remains **proposed**. M4 naming and exact candidate limits are working engineering choices for review.

## Problem and approach

The original shared authority vision needs a language-neutral validation contract, not another full validator or dependence on an experimental engine. The existing independent customer fixture already specifies JSON Schema Draft 2020-12 with labeled cases and pinned Python jsonschema 4.26.0. Use that as the first executable reference; do not rewrite it, migrate current workspace/project/plan formats, or ship Python as a project runtime.

- Recommended candidate: Draft 2020-12, explicit supported subset, reject unsupported features at schema admission, validate accepted schema/instances with established implementation.
- Alternative: entire Draft 2020-12 initially — broader interoperability but unsupported projections and dynamic/remote resolution can create unverified behavior.
- Alternative: proprietary schema language — not justified; adds new semantics and duplicate tooling.

The experiment tests **schema admission**, not a custom instance validator. The installed reference implementation still performs meta-schema and instance validation. The lab code is isolated and does not enter CLI or generated projects. No network or package installation; the original narrow mode still refuses $ref and $id. The extended experimental mode below admits only bounded same-document references.

## Initial candidate (retained as baseline, not the final architectural standard)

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

## Second evidence increment — arrays, integers and local references

Tested revision `d9bcb7a5e98885c95ff0e7ed1831a6f4dd764ae5`. An explicit `extended=True` mode keeps the original narrow experiment and its five tests intact. The extended proposal supports the original features plus:

| Feature | Candidate rule |
| --- | --- |
| Arrays | Homogeneous `items` schema, explicit `maxItems` ≤ 1024, optional minItems (default 0); no tuple, contains or uniqueness semantics |
| Integers | Explicit inclusive minimum/maximum, within ±9007199254740991; bool not integer; no arbitrary floating point or numeric coercion |
| Numeric wire policy | Strict base-10 integer token before conversion; reject decimals, exponents, negative zero, overflow/underflow and unsafe integers. This is a proposed application input policy, **stricter than JSON Schema itself** (e.g. JSON Schema accepts 1.0 as integer). |
| Exact IDs and decimals | Strings remain strings without rounding; existing lossless filesystem identifier policy unchanged. Arbitrary decimal string validation/arithmetic, unit/scale, DB storage and projection still unimplemented. |
| Local references | Root-only `$defs` with simple ASCII keys, reference-only nodes `#/$defs/name`; reject missing refs, cycles, remote/file refs, anchors, relative paths, encoded pointers, $id and reference siblings. All definitions checked even if unused; count expanded occurrences under existing depth/node budget. |

A synthetic customer-order fixture exercises an array of reusable line objects, bounded quantity and a second use of the same definition; this is not a reference full-stack application. Meta-schema/instance validation is still delegated to the installed pinned library, not a reimplemented validator. The extended Python parser and the Node numeric-source probe share 18 explicit wire cases. Node uses JSON.parse reviver source context to reject numeric lexemes before accepting the already parsed Number. Ordinary parsing demonstrably collapses adjacent unsafe integers and rounds 9007199254740991.1 into a safe integer; a post-parse safe-integer check is insufficient. Exact strings remain distinct. The Node probe is numeric-only, not a production parser: duplicate keys, UTF-8, other value policies, and full instance validation still need a JS adapter and independent conformance. Python schema admission is not a production validator, and its schema byte bound does not constitute a security or general instance-resource guarantee.

### Results

| Check | Observed |
| --- | --- |
| Linux Python 3 / pinned jsonschema 4.26.0 original admission | 5 groups pass |
| Linux extended admission | 5 groups pass; same 26 customer labels, order cases, numeric labels, negative array/reference/bounds controls |
| Linux Node 24.24.0 numeric probe | 19 pass (18 labels + precision-loss observation) |
| Native Windows Node 24.22.1 numeric probe | 19 pass (same exact revision, disposable clone) |
| Linux independent customer oracle | Byte-identical 26-case reference |
| Windows Python reference | Not run: Python accessible but jsonschema package absent; no installation or host changes |

All executed test groups passed. The Windows reference availability check returned PackageNotFoundError, not a failed schema validation test. Local tested blobs matched GitHub blob identities. No new dependencies, CLI changes, schema migrations, production validation or complete cross-language conformance claim.

### Recommendation for ADR-0016 review

Adopt Draft 2020-12 as the proposed canonical dialect with the **bounded extended profile** above, initially for development contracts only. Use exact string identifiers and an explicit numeric wire policy; do not imply all JSON Schema features or all valid mathematical integer representations are admitted. Treat this as a proposed application-level profile rather than a new schema language. Local acyclic definitions provide reuse without filesystem/network discovery. External/cross-contract references, versioned pins, inheritance, and portability must be addressed by M4.2–M4.4 before CLI integration. A separate decision is required on JS runtime validator/strict decoder, actual instance limits and decimal domain policy; no mandatory Python runtime. No immediate production adoption until those gates.

**Owner decision requested:** approve the dialect and bounded extended subset as the next engineering baseline, or retain the narrower original subset. Approval does not enable public Windows writes, replace existing metadata validators, authorize migration, or finalize remaining contract policy.

## M4 sequence and acceptance

1. Dialect/subset: review this candidate and agree an initial profile of supported features. The two bounded experiments are complete; the proposed extended profile remains subject to owner review and later runtime adoption tests. An approved dialect is not approval for all features.
2. Authority/versioning: define local canonical location, stable contract ID/version and content hash, immutable approved baseline, explicit publish/pin policy; distinguish contract, descriptor and plan versions.
3. Global/local inheritance: define explicit contract references/overlays and precedence; no implicit merge that changes pinned behavior or ambiguous duplicate authority.
4. Cross-project relationship: independent consumers resolve pinned local snapshots; detect drift, missing references and incompatible updates; do not require a workspace runtime to run.
5. CLI integration: inspect/validate/plan changes, explicit reviewed changes, no implicit writes/network, retain platform safety; add version transition only when payload semantics change.
6. Verification: independent positive/negative data and multi-project fixtures, cross-language consistency, portability and rebuild checks; decide adoption, not a compiler/engine expansion.

Material decisions (dialect, admitted numeric/reference semantics, authority location, pin/compatibility rules, inheritance, runtime package) require owner review. Current code is only a proposal scaffold and executable policy experiment; no second canonical schema source, no replacement of existing CLI metadata validator, no migration or production release. Owner dogfood trial remains separately pending.
