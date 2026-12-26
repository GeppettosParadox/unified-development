# Scaffolding Workspaces — Round 1

Date: 2026-12-26. Evidence: first-party documentation or primary research; no local execution or performance tests. Strength/limitation/fit are analytical assessments, not vendor claims. Priority is research relevance, not quality rank.

## Cookiecutter

- **Method:** Templated directory plus context variables and optional hooks; language-neutral output.
- **Strengths:** Simple portable source generation; mature conceptual model.
- **Limitations/trade-offs to validate:** Hooks can run arbitrary code; one-time generation alone does not provide a governed upgrade path.
- **Application to our build:** Adopt the separation of template data and rendering; investigate as adapter, not required runtime.
- **Scope:** Project A; High priority.
- **Primary source:** https://cookiecutter.readthedocs.io/en/stable/README.html
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Copier

- **Method:** Template versions, answers and diff-based updates to generated projects.
- **Strengths:** Addresses post-generation maintenance and keeps user edits in view.
- **Limitations/trade-offs to validate:** Update conflicts and changed answers require careful review; cannot assume safe automatic merges.
- **Application to our build:** Record template version and original selections; implement inspect/plan first, never overwrite user work.
- **Scope:** Project A; High priority.
- **Primary source:** https://copier.readthedocs.io/en/stable/updating/
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Yeoman

- **Method:** Generators compose other generators; developer or generator can select composition.
- **Strengths:** Explicit precedent for reusable scaffolding capabilities.
- **Limitations/trade-offs to validate:** Composition may create competing writes or order dependencies; assess tooling overhead before adopting.
- **Application to our build:** Use fragment dependency graph, detect path collisions, explicit plan.
- **Scope:** Project A; High priority.
- **Primary source:** https://yeoman.io/authoring/composability
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Nx

- **Method:** Project graph plus synchronization generators and CI checks; graph discovery from source and package settings.
- **Strengths:** Understands relationships, supports derived outputs and boundary policies.
- **Limitations/trade-offs to validate:** Adopting whole build system may be disproportionate for small or standalone projects.
- **Application to our build:** Use graph and drift concepts; optional adapter after simple manifest-based graph is validated.
- **Scope:** Project A; High priority.
- **Primary source:** https://nx.dev/docs/concepts/sync-generators
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Turborepo

- **Method:** Task relationships declared in configuration over package dependencies.
- **Strengths:** Scheduling and parallel execution without recreating task runner.
- **Limitations/trade-offs to validate:** JS/package-manager-centric assumptions; not an application template or schema authority.
- **Application to our build:** Keep task graph separate from contract and workspace graphs; defer caching optimization.
- **Scope:** Project A; Medium priority.
- **Primary source:** https://turborepo.dev/docs/crafting-your-repository/configuring-tasks
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## pnpm

- **Method:** Workspace packages, local dependency references and publication behavior.
- **Strengths:** Existing JS dependency tooling; no need to implement package manager.
- **Limitations/trade-offs to validate:** Local workspace linkage does not by itself prove external builds; versions and lockfiles matter.
- **Application to our build:** Use normal package declarations independently of framework; test exported project from a clean directory.
- **Scope:** Project A; High priority.
- **Primary source:** https://pnpm.io/workspaces
- **Evidence state:** documented; no source audit, execution or comparative benchmark.

## Bazel

- **Method:** Declared source/toolchain inputs and isolated builds.
- **Strengths:** Strong reference for controlling benchmark input variables.
- **Limitations/trade-offs to validate:** Hermetic tooling and rule setup may be excessive for MVP.
- **Application to our build:** Adopt reproducibility principles; defer mandatory Bazel integration.
- **Scope:** Project A+B; Medium priority.
- **Primary source:** https://bazel.build/basics/hermeticity
- **Evidence state:** documented; no source audit, execution or comparative benchmark.
