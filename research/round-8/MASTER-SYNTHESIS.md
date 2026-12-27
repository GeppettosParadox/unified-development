# Master synthesis and architectural thesis

## Thesis

A development ecosystem can standardize **responsibilities, authority, discovery, lifecycle and interoperability** without standardizing every implementation. A deliberately small, local-first control plane should compose just-needed native capabilities into predictable projects; shared contract authority should supply versioned definitions from which appropriate artifacts are built; an independent evidence plane should establish which improvements are safe and worth their cost. Projects should remain usable with their ordinary native tools if the control plane disappears.

This is an engineering hypothesis to verify, not a claim of invention or universal superiority. The product is not a runtime framework, general-purpose compiler, package manager, database engine, mandatory monorepo or AI coding platform. It is an optional development ecosystem plus a research program into foundational consolidation.

## Research story: evidence and implications
| Round | Established direction | Local evidence | Remaining risk/implication |
|---|---|---|---|
| [1](../ROUND-1-SYNTHESIS.md) | Scaffolding composition, native tool graphs, contract conformance and provenance are established patterns | Documentary only, 41 indexed entries | Existing products overlap; novelty/demand unproven; borrow the least sufficient intervention |
| [2](../round-2/SYNTHESIS.md) | Native primitives, independent compiler/runtime obligations, cross-language contracts and adapters | 63 entries; Node stripping and package demonstration, not type checking | Universal vocabulary not universal semantics; preserve native build |
| [3](../round-3/SYNTHESIS.md) | Select before materialize, separate runtime deployment from source export | 47 entries; 8 grouped generator checks, relocated packed toy source rebuild; pnpm deployed directory clean rebuild failed | No blanket portability promise; lock/closure and clean relocation mandatory |
| [4](../round-4/SYNTHESIS.md) | Separate logical shape, static types, runtime validation, operation views, storage/permissions | 49 entries; 22 validation cases, 9 HTTP cases, 4 DB constraint rejections + directional witnesses | Finite fixtures, not full conformance or real tsc; keep checks and boundaries separate |
| [5](../round-5/SYNTHESIS.md) | Measure correctness first, separate costs, compare optimized existing tools | 38 entries; 528 cases per run x2, 38 mutant mismatches, narrow measured workers; toy npm graph | Timing only narrow fixed schema, not equivalent general validator or app performance |
| [6](../round-6/SYNTHESIS.md) | Safety invariants, explicit plan/review, lifecycle not privileges, migration separate | 57 entries; 56 named defensive fixture checks | Simulated approval, no production sandbox, actual auth, real DB or Windows |
| [7](../round-7/SYNTHESIS.md) | Shared roles/diagnostics for humans and agents, native layouts | 59 entries; 12 discovery tasks, 17 CLI checks, repeat identical | Input bytes, not speed/tokens; no real human/agent study |
| 8 | Integrate these into an implementable design | Documentary reconciliation and document checks only | Approval, implementation and runtime verification still pending |

## Resolve apparent contradictions rather than hiding them

| Tension | Resolution | Failure signal |
|---|---|---|
| Universal vs specialized | Common role/protocol vocabulary; versioned native adapters, supported capability matrix | Adapter requires pretending SQL/NoSQL or language semantics identical |
| Master folder vs independent use | Workspace stores policy and contract refs; project materializes required local pinned artifacts | Build only works with root or CLI installed |
| Single source vs multiple files | One logical authority for each contract revision; one registry, local modules allowed; manifests and native lock own different facts | Two writable competing schema sources or duplicate dependency resolver |
| Prototype freedom vs production consistency | Overlay against read-only base; scoped modes separate from environment/access | Local mode switch grants write/deploy privileges |
| Fewer dependencies vs essential safety | Reuse definitions and specialization; retain enforcement at each trust boundary | Faster candidate drops checks or makes broader trust assumptions |
| One interface vs debuggability | Facade delegates to inspectable named components, structured stages | Cannot identify failure stage or independently test candidate |
| Fractal consistency vs ceremony | Repeat role/contract/test lifecycle at meaningful governance boundaries, not every function or directory | Nested manifests or duplicated schemas for trivial code |
| Standards vs flexibility | Opinionated defaults, explicit mapping and reasoned exceptions; invariants non-waivable | Convenience override turns off safety; native names broken |
| User-first vs open community | Small local tool first; public research and contribution path after license review | Hosted account, payment or proprietary runtime mandatory |
| Research depth vs shipping | Narrow first release with blocked unsupported features; continue deeper work beside it | Expanding scope before first independent build |
| Reduce package count vs reduce cost | Count responsibilities, resolved/transitive/install/shipped/runtime bytes separately and test DX | Single score or renamed bundled dependency hides cost |
| Static type vs runtime validation | Shared authoring source, distinct compile/runtime tests | TypeScript output presented as proof of trusted input |

## Alternatives and why this recommendation wins provisionally

| Architecture | Strength | Weakness | Recommendation |
|---|---|---|---|
| Master directory copied then pruned | Simple conceptual maximum | Unused files, deletion safety, conflicting combinations | Reject as implementation; retain conceptual role catalog, materialize only selected pieces |
| Pure templates with no manifest | Low cost, easy to eject | No durable explicit ecosystem membership or pins | Useful ablation baseline |
| Mandatory full-stack framework | High internal integration, streamlined context within supported stack | Lock-in, difficult adoption, portability and scope | Not compatible with agreed ADRs |
| All-in-one runtime engine | Can share internals and optimize across stages | High verification/maintenance burden, common failure domain | Research hypothesis only, no mandatory deployment runtime |
| Native tools behind local orchestrator | Preserves ecosystem strengths, minimizes first scope | Adapter maintenance, some duplicated underlying tooling | Recommended starting point |
| Central hosted control plane | Central coordination and access policy | Accounts/cost, offline failure, operational/security burden | Not necessary for core; optional future integration |

## The value proposition to test
Predictable projects in an ecosystem or standalone; explicit contracts and changes; fewer unnecessary dependencies and generated files; reproducible comparisons; easy exit; inspectable, justified defaults. It should be an improvement over native manual setup for Sway, not merely a wrapper that adds metadata. Compare native baseline vs UD-managed baseline before claiming value.

## Limits
No research proves that all frameworks can be unified, TypeScript can be removed, GraphQL is always unnecessary, an engine improves every application, or our product is unique. Some standards solve incompatible goals. New research is appropriate when a concrete unknown blocks a gate, not as a reason to indefinitely postpone delivery.
