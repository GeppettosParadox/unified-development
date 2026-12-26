# Round 1 — Landscape discovery and synthesis

Date: 2026-12-26. 41 indexed references; 6 grouped reports. Scope covers the twelve proposed workstreams through overlapping grouped reports; preliminary and non-exhaustive.

## Executive findings

1. Generation is only the start: Copier template updates and Nx sync generators show the importance of detecting divergence and managing derived artifacts. Record origin/version and plan changes; never overwrite blindly.
2. Compose capabilities before writing files; Yeoman provides precedent for generator composition. Resolve dependency closure, conflict detection and ownership explicitly. Do not install all potential drivers then remove them.
3. Distinguish workspace membership, runtime/build dependencies, contract consumption and task graphs; Nx and Turborepo show why graphs matter. Initial declared graph can be small, with native tooling used for actual dependency resolution.
4. Existing JSON Schema validation tooling (Ajv) and Bowtie conformance infrastructure are closer to our original schema objective than a bespoke flat schema guard. Adopt existing semantic test fixtures where permitted, benchmark only against equivalent behavior.
5. Compatibility depends on consumption layer: Buf uses several policy categories for Protobuf; Pact verifies consumer expectations. Neither a hash nor JSON shape alone proves compatibility. Report version policy independently of compatibility.
6. Wasp, Encore, Bun and Deno are real precedents for integrating tooling, even if scope differs. Novelty is unproven. Start by removing duplicated configuration/definitions and measuring the full cost of any replacement, not by assuming that fewer imports means faster software.
7. Backstage's metadata-near-source approach supports a headless catalog and derived visual dashboard. GitHub Issues/roadmap remain authoritative; the static portal reads approved snapshots instead of maintaining separate state.
8. AGENTS.md and Spec Kit show standardized agent context and staged outputs already exist. Prefer these patterns and executable validation to a proprietary AI instruction format.
9. SLSA/SPDX/Dev Containers/Bazel illustrate provenance, inventories and reproducibility. Use them as reference points; minimal first release does not need elaborate infrastructure.

## Recommended next decisions (provisional)

- Implement a small local-first orchestration layer whose own manifest, lifecycle rules and capability resolution are the distinctive responsibilities. Delegate package manager, compiler, build and deployment operations.
- Adopt canonical naming defaults for generated projects, explicit role path mappings for existing ones, safe relative paths and no file modification on inspection.
- First profiles: static web and minimal TypeScript; generated builds have their own manifest and normal toolchain. Verify isolated-build portability rather than assert it.
- Avoid dynamic hook execution in initial generator. Use allowlisted local fragments and write plans; enforce no-overwrite and path containment. Map existing projects non-destructively.
- Keep approved schema versions immutable; prototype/draft overlay experimentation must not modify a production baseline. Establish minimal schema dialect and supported keywords separately before engine implementation.
- Treat runtime validation, authorization, persistence constraints and business logic as distinct checks. No direct database connection from untrusted frontend, and no automatic DB changes.

## Knowledge gaps and next rounds

Round 2: deeper comparison of Cookiecutter/Copier/Yeoman/Nx, test fixture and portability demonstrations, assess setup burden against the tiny local-first generator. Verify pnpm/workspace export, profile compatibility, Windows and Linux behavior. Round 3: formalize topology and minimal profiles with decision records, explicitly scope what v0.1 does and does not enforce. Round 4+: source inspection, dependency graphs and conformance/benchmark design for selected validator/transport/persistence candidates; licensing and security review for any adopted implementation.

## Limitations

No market-size, adoption or performance claims about our specific product. DORA is a survey-based context source only. No installations, code audits, source license adjudication, live benchmarks or tests were performed; individual report limitations are hypotheses to validate. Current docs can change; pin actual package/spec versions when testing. Not all candidates in the original inventory were evaluated; remaining topics include Port, Humanitec, Rush, Jsonnet, Apollo GraphOS, Confluent, alternative code generators, TanStack Query, and additional developer platforms/standards. Search scope was chosen to inform the immediate project, not rank the entire ecosystem.
