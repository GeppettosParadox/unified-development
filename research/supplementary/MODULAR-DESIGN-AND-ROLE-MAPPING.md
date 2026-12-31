# Modular design and semantic role mapping — working convention proposal

Date: 2026-12-29. Status: proposed guidance, not a new accepted ADR, schema dialect, mandatory file layout, CLI implementation or release gate. Elaborates [constitution](../../docs/ENGINEERING-CONSTITUTION.md) principles 1, 4, 7–12 and [ADRs](../../docs/ARCHITECTURAL-DECISIONS.md) 0002, 0008, 0009, 0013 and 0017. Keep the existing core, milestones and approved profile boundaries unchanged.

## Objective

Make source discoverable and maintainable by humans and AI contributors. Organize by cohesive responsibility rather than coding language or arbitrary file length. A language extension identifies syntax, not architectural ownership. Prefer one understandable module over many trivial one-function modules; split when responsibilities, dependency direction, testability or reasons for change justify it.

## Shared logical roles

| Role | Owns | Must not own |
| --- | --- | --- |
| Entry/composition | Bootstrapping, configuration binding, wiring | Domain policies or storage implementation |
| Presentation | UI, interaction, local display state and accessibility | Authoritative business decisions or direct DB access |
| Workflow/application | Use-case sequencing, orchestration and policy invocation | Framework-specific UI or SQL details |
| Domain | Business rules, state transitions and pure computations | HTTP, UI, DB, external SDK calls |
| Contract | Published data/operation shapes and version references | Business invariants or duplicate independent schema authority |
| Transport | HTTP/client/server boundary and error translation | Persistence or duplicate domain behavior |
| Persistence | DB mapping, transactions and storage adapter | UI or arbitrary workflow policy |
| Provider adapter | External/local model or service-specific integration | Authority to execute unapproved actions |
| Verification | Independent expected outcomes, tests and fixtures | Production runtime dependencies on test tools |

These are possible semantic roles, not mandatory layers. Small applications may combine compatible responsibilities in a single module; only selected profile capabilities are materialized. A project may use feature-first groupings internally. Shared modules need genuine cross-feature reuse, not a catch-all utilities folder.

## Illustrative profile mappings (not descriptor syntax)

| Responsibility | React/TypeScript example | Python/FastAPI example |
| --- | --- | --- |
| Entry/composition | src/main.tsx, src/app/App.tsx | backend/main.py, application factory |
| Presentation | src/features/review/components/ReviewQueue.tsx | not applicable to API-only profile |
| Workflow | src/features/review/hooks/useReviewQueue.ts (UI workflow) | backend/services/review.py |
| Business rule | src/features/review/rules.ts (UI advisory only) | backend/domain/review.py (authoritative server rule) |
| Contract | src/shared/contracts/review.ts | backend/contracts.py |
| Transport | src/shared/api/client.ts | backend/routes/records.py |
| Persistence | optional browser-storage adapter if needed | backend/persistence/records.py |
| Provider | only if a frontend integration is required | backend/providers/fixture.py |
| Verification | colocated or designated test paths | tests/test_review.py |

Do not force conventions from one language/framework onto another. React, FastAPI, native tooling and existing projects retain their native requirements. A frontend may mirror advisory rules for UX but the server validates its own trust boundary; avoid silent divergence. Published cross-language contracts should eventually derive from the pinned logical authority with independently checked projections where supported; TS types alone do not perform runtime validation. Until the contract tooling is actually verified, retain explicit boundary validation and compare representations in tests.

## Placement decision procedure (human or agent)

1. Read project instructions, current state, declared profile, existing role mappings and relevant feature.
2. Identify the responsibility and owning feature; search for the existing implementation before creating another.
3. Choose the existing approved role path from the profile or explicit project mapping; use native framework conventions. If multiple roles match, choose ownership by reason to change and dependency direction.
4. Keep a small function with the cohesive owner unless a real split is justified. Extract shared code only for demonstrated cross-feature use; avoid global catch-all folders.
5. If no mapping fits, propose a path/role and rationale for review; do not invent a universal folder, silently move existing code, or change approved schema/architecture.
6. Use existing native tools to check imports, types, contracts and behavior. Record decisions, exceptions and actual verification, not merely generated source.

## Future enforcement, only after existing milestone gates

The proposed project role mapping (ADR-0017) is the natural candidate source of truth for a versioned profile's path/role information and allowed dependency directions. A mapping describes placement; it does not magically classify a function's intent. CLI scaffolding/inspection may resolve declared roles, while existing native lint/import checks and tests enforce objectively measurable rules where useful. Prefer established tools/adapters, no mandatory new package. Examples of candidate checks: mapped paths exist, forbidden direct imports, cycles across declared boundaries, duplicate/ambiguous role mappings, contract projection drift where applicable. Advisory diagnostics for cohesion; line counts indicate review candidates, never automatic failure. Test actual resolved imports, not just string paths; respect aliases and framework conventions. Missing mappings and uncertain classifications should be explicit diagnostics, not automatic moves.

AI receives the brief, role map and relevant files, not an entire repository by default. Humans see the same map and concise architecture guide. The project must remain understandable and runnable without the CLI, model, or orchestration provider. No token, speed or maintainability result claimed until measured.

## Candidate validation case

In an independent review-workflow prototype, preserve baseline behavior, separate feature UI and transport, service and persistence concerns when warranted; keep bounded contract and provider modules intact. Run existing regression checks, typecheck/native builds, UI interaction and accessibility checks where available, ensure API/schema/DB behavior is unchanged, verify no import cycles or forbidden dependency and record known limitations. A human should be able to locate a review rule, change it, explain its owner and rerun relevant tests. This is a candidate learning case, not evidence the refactor has been run or a new obligation for M3.

No code, dependencies, accepted ADRs, descriptor format, CLI writer or schema behavior changes are authorized by this document. Review before promoting any structural convention to enforced policy.

## Related supplementary exploration

[Optional design workbench companion](DESIGN-WORKBENCH-COMPANION.md) applies these conventions to a separately managed design workflow without expanding the core roadmap.
