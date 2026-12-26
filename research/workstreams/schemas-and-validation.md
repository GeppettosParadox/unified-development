# Schemas And Validation — Round 1

Date: 2026-12-26. Evidence: first-party documentation or primary research; no local execution or performance tests. Strength/limitation/fit are analytical assessments, not vendor claims. Priority is research relevance, not quality rank.

## JSON Schema

- **Method:** Declarative JSON assertions, references, and vocabulary; dialect explicitly identified.
- **Strengths:** Language-neutral contract candidate with established interoperability.
- **Limitations/trade-offs to validate:** Not a database model, API execution system, or general behavioral language. Compatibility is not automatic.
- **Application to our build:** Select a documented dialect/subset; separate schema payload, metadata, and projections.
- **Scope:** Project A+B; High priority.
- **Primary source:** https://json-schema.org/draft/2020-12
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## CUE

- **Method:** Configuration evaluation/validation; constraints can be combined by unification (https://cue.dev/docs/reference/stdlib/encoding-yaml/).
- **Strengths:** Useful precedent for compositional constraints and config validation.
- **Limitations/trade-offs to validate:** Different language and semantics; introducing a second authority can create drift.
- **Application to our build:** Research overlay conflict semantics; avoid new canonical language initially.
- **Scope:** Project A+B; Medium priority.
- **Primary source:** https://cue.dev/docs/reference/cli/eval/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Buf

- **Method:** Checks current Protobuf contract against earlier version; supports granular compatibility policies.
- **Strengths:** Strong precedent for baseline-based breaking-change detection.
- **Limitations/trade-offs to validate:** Specific to Protobuf and exact compatibility layer; JSON Schema cannot inherit its rules verbatim.
- **Application to our build:** Separate wire/source/behavior compatibility and semver policy; protect baseline.
- **Scope:** Project A+B; High priority.
- **Primary source:** https://buf.build/docs/breaking/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Pact

- **Method:** Consumer expectations verified against provider.
- **Strengths:** Captures integration behavior beyond shape alone. Rust core exposed to Python FFI is a relevant consolidation precedent.
- **Limitations/trade-offs to validate:** Contract examples do not exhaust all behaviors; requires provider verification and maintenance.
- **Application to our build:** Consider reference flow contract tests and shared native core only after profiling.
- **Scope:** Project A+B; High priority.
- **Primary source:** https://docs.pact.io/implementation_guides/python/docs/consumer
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Zod

- **Method:** TypeScript-authored schema, runtime parsing and inferred types; refinements/transforms.
- **Strengths:** Ergonomic TS-first contract and runtime validation.
- **Limitations/trade-offs to validate:** Runtime behaviors and transforms may exceed declarative JSON Schema; TS-specific representation.
- **Application to our build:** Benchmark functional parity on supported subset; do not remove until behavior is preserved.
- **Scope:** Project B; High priority.
- **Primary source:** https://zod.dev/basics
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Ajv

- **Method:** Compiles declarative JSON Schema or JTD into JS validators.
- **Strengths:** Directly addresses JSON-authority validation; mature candidate rather than custom validator.
- **Limitations/trade-offs to validate:** Compile/setup cost, dialect/options and validator behavior matter; evaluate standalone output separately.
- **Application to our build:** Candidate adapter/base reference. Define approved dialect and validation policy before testing.
- **Scope:** Project A+B; High priority.
- **Primary source:** https://ajv.js.org/guide/getting-started
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## TypeBox

- **Method:** TypeScript type construction aligned with JSON Schema; static resolution.
- **Strengths:** Potential bridge between runtime descriptions and compile-time types.
- **Limitations/trade-offs to validate:** TS-first authoring isn't identical to inferring arbitrary types from on-disk JSON; assess schema translation boundaries.
- **Application to our build:** Investigate as adapter/experimental comparison without changing canonical authority.
- **Scope:** Project B; High priority.
- **Primary source:** https://github.com/sinclairzx81/typebox/blob/main/readme.md
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Valibot

- **Method:** Modular runtime schema library with type-safe API.
- **Strengths:** Selective functionality and claimed small dependency footprint align with modularity.
- **Limitations/trade-offs to validate:** Bundle-size claims depend on workload/options; parse/transform semantics differ.
- **Application to our build:** Compare production bundle and functional subset; don't assume size advantage universally.
- **Scope:** Project B; High priority.
- **Primary source:** https://valibot.dev/guides/introduction/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Bowtie

- **Method:** Coordinates different JSON Schema validators and reports compliance.
- **Strengths:** Direct precedent for shared cross-implementation test harness.
- **Limitations/trade-offs to validate:** Conformance tests only cover defined schema behavior, not overall application robustness.
- **Application to our build:** Reuse public conformance approach/test vectors subject to licensing; build project-specific cases only.
- **Scope:** Project B; High priority.
- **Primary source:** https://docs.bowtie.report/en/stable/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.
