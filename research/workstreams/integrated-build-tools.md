# Integrated Build Tools — Round 1

Date: 2026-12-26. Evidence: first-party documentation or primary research; no local execution or performance tests. Strength/limitation/fit are analytical assessments, not vendor claims. Priority is research relevance, not quality rank.

## Wasp

- **Method:** Spec-driven compiler coordinating frontend, server, and deployment.
- **Strengths:** Relevant example of integrating stack responsibilities.
- **Limitations/trade-offs to validate:** Opinionated stack and compiler coupling; generated artifacts need portability analysis.
- **Application to our build:** Study spec-to-artifact pipeline, not necessarily adopt full runtime.
- **Scope:** Project B; High priority.
- **Primary source:** https://wasp.sh/docs
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Encore

- **Method:** Typed declarations and application analysis connect infrastructure and services; typed API validation precedent https://encore.dev/docs/ts/primitives/defining-apis.
- **Strengths:** Strong example of automation based on semantic model and integrated diagnostics.
- **Limitations/trade-offs to validate:** Infrastructure automation has different scope than local project governance; examine version and hosting dependencies.
- **Application to our build:** Investigate for candidate comparison; prefer explicit capability metadata before full static analysis.
- **Scope:** Project B; High priority.
- **Primary source:** https://encore.dev/docs/understanding-encore
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Bun

- **Method:** Combines JS runtime, package manager, bundler and testing into single tool.
- **Strengths:** Concrete proof that several developer-facing tools can be consolidated.
- **Limitations/trade-offs to validate:** Compatibility, task coverage and runtime/size claims must be measured against equivalent workloads.
- **Application to our build:** Study modular internal architecture; optional alternative profile, not mandatory runtime.
- **Scope:** Project B; Medium priority.
- **Primary source:** https://bun.sh/docs
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Deno

- **Method:** Built-in testing, linting, formatting and CI commands.
- **Strengths:** Another example of consolidated developer experience.
- **Limitations/trade-offs to validate:** Compatibility and tooling context differ from Node; test rather than assume replacement.
- **Application to our build:** Benchmark toolchain variants after conventional baseline.
- **Scope:** Project B; Medium priority.
- **Primary source:** https://docs.deno.com/runtime/reference/continuous_integration/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Biome

- **Method:** Lint diagnostics and configurable rules; formatter/lint consolidation candidate.
- **Strengths:** Illustrates diagnostic rationale and actionable fix guidance.
- **Limitations/trade-offs to validate:** Rule parity and ecosystem coverage vary; do not drop needed lint rules.
- **Application to our build:** Consider optional profile, compare required rules and formatter results.
- **Scope:** Project A+B; Medium priority.
- **Primary source:** https://next.biomejs.dev/guides/linter/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Vite

- **Method:** Dev/build workflow based on changing web primitives and plugin architecture.
- **Strengths:** Example of rethinking obsolete technical constraints while preserving extensibility.
- **Limitations/trade-offs to validate:** Not a universal application compiler; actual version/tools must be pinned.
- **Application to our build:** Use ordinary profile tooling if needed; defer custom compiler.
- **Scope:** Project A+B; Medium priority.
- **Primary source:** https://vite.dev/guide/why.html
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Dagger

- **Method:** Code-defined pipeline artifacts and sandboxed dependency graph.
- **Strengths:** Relevant precedent for reusable checks, local/CI parity and integrated execution diagnostics.
- **Limitations/trade-offs to validate:** Container engine and operational complexity may exceed MVP need.
- **Application to our build:** Investigate reproducible benchmark harness later; simple scripts first.
- **Scope:** Project B; Medium priority.
- **Primary source:** https://docs.dagger.io/getting-started/introduction/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.
