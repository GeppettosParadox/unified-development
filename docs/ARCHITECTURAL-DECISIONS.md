# Architecture decision register

Status: foundation draft capturing conversation agreements. Technical mechanisms below remain proposals unless specifically listed as agreed.

| ID | Status | Decision | Rationale |
| --- | --- | --- | --- |
| ADR-0001 | Agreed | Optional, opinionated tool ecosystem | Standardized defaults without mandatory runtime lock-in |
| ADR-0002 | Agreed | Canonical naming and roles for generated projects; configurable mappings for existing ones | Predictability without forcing framework-dependent files to move |
| ADR-0003 | Agreed | Managed and independently buildable projects | Personal workspace, companies and client handoffs |
| ADR-0004 | Agreed | Use established tools through adapters; actively investigate consolidation | Avoid needless reinvention without forbidding better solutions |
| ADR-0005 | Agreed | Support new and existing projects; non-destructive adoption | Lower adoption friction |
| ADR-0006 | Agreed | Project A and Project B are separate but complementary | Stable tooling must survive experimental failures |
| ADR-0007 | Agreed | Compare controlled reference builds and experimental variants | Reproducible evidence rather than speculation |
| ADR-0008 | Agreed | Necessity-driven flexibility; flag redundant responsibilities | Extensions should address an identifiable gap |
| ADR-0009 | Agreed | Canonical JSON-based logical contract authority; published versions pinned | Shared truth across multiple technologies |
| ADR-0010 | Agreed | Prototype/draft/production maturity, protected approved baselines | Exploration must not damage production |
| ADR-0011 | Agreed | Database migration proposals explicitly reviewed before application | Separate schema approval from database execution |
| ADR-0012 | Agreed | Versioned progressive adoption backed by technical reports | Standards continually refine without destabilizing existing builds |
| ADR-0013 | Agreed | Inspectable, modular, independently verified components | Contributors can compare or replace modules |
| ADR-0014 | Agreed | GitHub source of truth; lightweight visual portal | Minimize redundant project tracking |
| ADR-0015 | Agreed | Personal-first implementation; open development where safe | Real usage drives validation |
| ADR-0016 | Proposed | JSON Schema dialect and supported subset | Determine interoperability/limits before implementation |
| ADR-0017 | Proposed | Explicit project manifest with role mappings and selected capabilities | Validate against existing tooling during research |
| ADR-0018 | Proposed | Research harness with isolated implementation variants | Define contract, fixtures, measurements and gates |
| ADR-0019 | Proposed | Reference app: static site, then small typed full-stack retrieval flow | Start small and establish functional comparability |

| ADR-0020 | Agreed | Free-to-use, personal-first, local-first core; no mandatory paid services or proprietary hosted dependencies | Accessible to individuals and potential community users; commercial comparisons are research, not procurement decisions |

## Decision rules

New architecture choices should document problem, context, alternatives, trade-offs, evidence, status and consequences. The narrow MVP may omit deferred features without rejecting the vision.


## Post-research implementation direction (owner agreed)

See [reconciliation](implementation/RECONCILIATION.md). React/TypeScript/Node/npm; synthetic customer reference; SQLite initially and PostgreSQL later; standalone modular npm toolkit plus optional Project A workspace CLI. Project B's first useful toolkit focuses on data contracts, validation, type projection and typed communication; server state and compiler alternatives are later experiments. These selection decisions are recorded here without changing the original ADR identifiers/statuses (detailed schema, descriptor, harness and reference mechanisms remain proposed). Individual package versions, release license and promotion require separate verification/approval.
