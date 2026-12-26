# Platform And Agentic — Round 1

Date: 2026-12-26. Evidence: first-party documentation or primary research; no local execution or performance tests. Strength/limitation/fit are analytical assessments, not vendor claims. Priority is research relevance, not quality rank.

## Backstage

- **Method:** Metadata stored alongside code, harvested into a central catalog; software templates scaffold components (https://backstage.io/docs/features/software-templates/software-templates-index/).
- **Strengths:** Catalog separates data from presentation; standardizes discovery and ownership.
- **Limitations/trade-offs to validate:** A portal framework is more infrastructure than personal workflow needs initially.
- **Application to our build:** Keep manifests with code and generate a lightweight view; avoid a mandatory portal runtime.
- **Scope:** Project A; High priority.
- **Primary source:** https://backstage.io/docs/next/features/software-catalog/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## DORA platform research

- **Method:** Survey research on developer platforms and outcomes; productivity and delivery trade-offs reported.
- **Strengths:** Supports measuring user outcomes and testing stability, not just adoption.
- **Limitations/trade-offs to validate:** Survey associations and broad platform definitions cannot establish causality or demand for this project.
- **Application to our build:** Pilot with owner; measure time-to-first-run, maintenance friction and delivery failures.
- **Scope:** Project A; High priority.
- **Primary source:** https://dora.dev/research/2024/dora-report/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## AGENTS.md

- **Method:** Predictable repository-local agent instructions.
- **Strengths:** Portable model for project conventions and build/test context.
- **Limitations/trade-offs to validate:** Instructions alone do not enforce behavior; code and CI must check invariants.
- **Application to our build:** Use existing file; scope instructions to repository/subproject without creating proprietary format.
- **Scope:** Project A; High priority.
- **Primary source:** https://agents.md/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## GitHub Spec Kit

- **Method:** Spec, plan, tasks, implementation as structured artifacts for coding agents.
- **Strengths:** Close precedent for our proposed iterative specification flow.
- **Limitations/trade-offs to validate:** Process artifacts can become stale; agent output still needs human review/tests.
- **Application to our build:** Reuse pattern rather than implement another full spec framework. Evaluate lightweight adoption.
- **Scope:** Project A; High priority.
- **Primary source:** https://github.github.com/spec-kit/index.html
- **Evidence state:** documented; no source audit, execution or comparative benchmark.
