# Developer-owned, human-centric engineering — supplementary synthesis

Date: 2026-12-28. Status: discussion synthesis and research proposals, not a new accepted ADR, release gate, implementation commitment or performance result. The eight research rounds and [post-research reconciliation](../../docs/implementation/RECONCILIATION.md) remain intact. M2 is merged; Windows writer and owner pilot remain open.

## 1. Purpose and scope

Provide a personal-first, local-first development environment that makes predictable, maintainable and verifiable work easier for humans and optional AI contributors. AI enters the developer's workspace, uses its explicit roles, approved conventions and tools, produces reviewable work, and leaves. Neither applications nor engineering knowledge should require a particular AI service, conversation, subscription or continuous agent process. Success is a practical improvement in a single developer's workflow, not maximum PR throughput or the construction of a universal software factory.

The proposed emphasis elaborates existing ADR-0001–0015 and 0020 and constitutional principles of autonomy, selective composition, independent verification, interoperability, non-destructive automation and financial accessibility. It does not change their status. Project A remains the optional workspace/CLI; Project B remains separately installable data/contract research; the existing lab remains the evidence authority. A modest optional UI foundation is a future candidate, not a third active project. No paid dependency, additional agent infrastructure or mandatory new tool is introduced.

## 2. External perspective: Lauren Tan's engineering methodology

Sources previously consulted (documentary evidence, not independently tested):
- Lauren Tan, [All Code Is Slop (Except Mine), AI Engineer CODE 2026](https://ai.engineer/code/2026/talks/lauren-tan), 2026-11-11; [slide chapters/recording](https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine).
- [Long-form interview with Lauren Tan](https://tobysguide.com/episodes/2026-08-24-lauren-tan-1000-prs-with-agents/) (transcript, secondary publication), 2026-08-24. Use the recording to resolve transcript errors when necessary.

The public descriptions discuss the internal Dune Electron application architecture, designated main/renderer boundaries, executable import and lint constraints, restricting problematic API use within a particular architecture, feature discovery, runtime verification and feedback from repeated mistakes. The useful lesson is to encode recurring corrections in readable APIs, architecture and tests rather than repeatedly asking an agent to remember them. Written guidance still has a place for judgment and intent. The disclosed system concerns a specialized engineering environment; it does not establish that the team rewrote its languages, runtimes or complete backend, nor that any particular token budget is available. Reported productivity/revert figures are contextual, not comparable measurements for this initiative. No private implementation, rights, access or replication is assumed.

| Dimension | Disclosed methodology | Unified Development research direction |
| --- | --- | --- |
| Goal | Reliable engineering at increased agent throughput | Reduce effort and avoidable complexity for one developer first |
| Foundation | Specialized application architecture, constraints and verification | Optional semantic roles, portable native builds and explicit contracts |
| Trust | Prevent repeated errors mechanically where feasible | Independent requirements, tested artifacts, human acceptance |
| Scope | Agent-assisted work in an existing environment | Manual, collaborative and delegated work in the same ecosystem |
| Evidence | Reported experience within the team | Independent local fixtures and matched reference comparisons |
| Cost | Internal budget unknown | No mandatory paid services; resource-proportional execution |

Borrow methods, not proprietary implementation. The question is not whether a swarm can ship more code; it is whether a clean environment enables meaningful verified results with less rework.

## 3. Human maintainability, independence and resource proportionality

Proposed practical interpretation of existing principles:

- A human or different agent should be able to resume from the repository, understand the architecture, trace data and decisions, reproduce builds/tests, change code and hand it off using ordinary tools. Explain trade-offs and retain a readable manual path. An AI-generated test passing is not sufficient proof of human maintainability.
- Manual, collaborative and delegated work use the same explicit boundaries, acceptance criteria and review process. No model-specific hidden memory or prompt is authoritative. Human operators retain approval and intervention capabilities.
- Minimize total effort, not simply package counts or token usage. Prefer deterministic tools for routine checks, targeted context, reusable evidence and simple code. Do not compromise correctness, accessibility, safety or maintainability for speed. No automatic agent swarms or obligatory AI use.
- Distinguish invariants (safety conditions that are always enforced), versioned architectural standards (deviation requires justification and review) and preferences (visual style, individual workflows, optional tooling). A proposal must not silently rewrite an approved baseline.
- When work is consequential, prevent unauthorized effects rather than relying on rollback. A code revert cannot undo a disclosure, payment, external submission or destructive migration. Use explicit authorization, staging, test/synthetic data, scoped credentials, idempotency where relevant, reconciliation, backups and incident/recovery procedures. Human intervention means authorized control, not an unrestricted bypass.
- AI independence is compatible with AI assistance. Verify reproducibility without a model, and assess human understanding separately. Employers and clients have their own AI policies; tools do not confer permission to use AI or disclose proprietary material.
- A future resource-efficiency experiment could compare matched small tasks with the same tool/model/settings, requirements, repository snapshots and time budget. Report verified completion, rework, human interventions, time, discovery operations and actual token/cost usage where observable. Missing measurements remain unknown. No swarm comparison or additional benchmark lane is required for M3/M4.

## 4. Repository knowledge and handoff

The repository and explicitly approved local knowledge are the durable project context. Keep authoritative source and contracts separate from unverified notes or generated suggestions. Record decisions, alternatives, versioned references, acceptance cases, current state, diagnostics and reproducible build/run/test commands. Separate facts, hypotheses, measured results, owner-approved conventions and preferences. Make knowledge discoverable using semantic roles and concise pointers; avoid duplicating the same text across many folders or sending the whole repository to a model by default.

| Layer | Responsibility |
| --- | --- |
| Knowledge | Research, observations, evidence, domain and design findings, source provenance |
| Standards | Approved versioned conventions, permissions, invariants and exceptions |
| Toolkits/profiles | Independently usable modules and minimal selected capabilities |
| Project | Brief, intent, local code, role maps, pinned contracts, acceptance and state |
| Lab | Independent expected results, reproducible tests and comparisons |

These are logical roles, not mandatory new physical directories. Adopt only when justified, with explicit mappings for existing projects. Hand-off checklist: recorded commit/version, profile/toolchain, dependency responsibility, declared interfaces/contracts, open issues, approved requirements, verified commands and scope, known gaps, and local-only sensitive notes. A new contributor reads the brief and current state, checks constraints, executes tests, and proposes changes. Treat imported research and AI instructions as untrusted data; do not execute or publish secrets or client material. No auto-learning or model-provider memory integration is assumed.

### Detach and return

1. Record a baseline (source revision, project ID, manifest/lock, approved contract versions, selected test results and exclusions).
2. Export only verified portable dependencies and source; continue independent development.
3. On return, inspect read-only, compare declared roles, dependencies, contracts, source changes, baseline/current policy, and reproducible tests. Identify unverifiable histories, missing closure and new risks.
4. Propose acceptance, reconciliation or isolated experiments. Review changes and preserve existing approved versions; never auto-merge external changes into global standards.
5. Capture any proven generalizable improvement in the lab and progressive adoption process.

M2 currently exports a fixed canonical profile file set with strict config checks and source hashes, not arbitrary application closure or general detached-project reintegration. Bridging that gap is future Project A work; no automatic adoption or migration is authorized.

## 5. Verification-driven rapid development

A prototype is an exploratory contract and scope, not permission for avoidable defects. Make the requirements independent of the implementation; specify user flows and failure cases before generating code where practical. A contributor can build, run, observe, correct and rerun within an isolated fixture; the same evidence is available to a human. Only accepted status permits claims of owner acceptance; neither a green compiler nor a visually plausible mockup proves a feature.

| Status | Meaning |
| --- | --- |
| Specified | Intended behavior and acceptance criteria defined |
| Implemented | Source exists; no verification implied |
| Verified | Named executable checks passed in recorded environment and version |
| Independently verified | Expected results checked using an independent oracle or separate method |
| Human review required | Subjective/critical decision cannot be settled by automated assertions alone |
| Accepted | Designated reviewer approved the defined scope |
| Unverified / skipped / failed / blocked | No qualifying evidence, not run, mismatch, or prerequisite missing; never silently counted as pass |

Proposed evidence record: stable requirement/test ID, commit, profile/contract version, platform and tool versions, seed/fixtures, commands, expected/actual outcome, counts, exits, redacted logs/screenshots/traces as relevant, retry history, limitations, review result. Keep a concise summary plus reproducible underlying evidence. Do not create a large evidence infrastructure before using simple files and existing tools. A passing test designed to mirror implementation mistakes is not independent confirmation.

Risk and lifecycle: prototype/draft/production are schema maturity, not deployment authorization. Prototypes may use mocked services/synthetic data and targeted checks but must preserve safety, readable source and correctness of declared behavior. Draft extends coverage with integration, compatibility and reviewed changes. Production admission requires applicable safety, accessibility, release, operational and human review gates; no current production capability is claimed.

See [human-centric verification and interface research](VERIFICATION-AND-INTERFACE-FOUNDATIONS.md) for concrete candidates and sequencing. See [owner trial guide](../../docs/implementation/M3-OWNER-PILOT.md) for the next practical exercise.

## 6. Decision scope and deferrals

| Topic | Disposition |
| --- | --- |
| Human-owned project, portable build, optional AI, readable evidence | Interpret existing agreed principles; retain and test through M3 |
| Small verification expansion | Candidate for existing lab after a practical owner trial identifies priority gaps |
| Domain research, design knowledge, optional UI primitives | Candidate for later bounded extension; no imposed theme or new mandatory runtime |
| Model handoff and reintegration | Future Project A capabilities; manually documented handoff first |
| Resource/agent efficiency | Optional research hypothesis; only pursue with meaningful workload and available measurements |
| Broad creative workflow | Archive integration ideas (briefs, assets, motion/media, marketing, handoff); specialist tools remain optional |
| Swarms, autonomous software factories, universal language/compiler or comprehensive UI replacement | Deferred; not required for personal use |
| Project C, new major milestone, dashboard or new distribution/license policy | Not introduced by this note |

Keep the current M2→Windows/owner pilot→M3/M4 path. Project B data contract work proceeds according to reconciled gates. Evaluate UI and evidence improvements incrementally when there is a concrete personal need and a bounded independent test. Preserve human approval of standards and consequential operations. No implementation, benchmark or market claim arises from this synthesis.
