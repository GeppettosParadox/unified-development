# Agentic verification and feedback — supplementary research

Date: 2026-12-31. Status: documentary comparison and candidate research only; not an adopted standard, new milestone, implementation, dependency, or benchmark. Preserve the current master roadmap, accepted ADRs and M4 handover gates.

Related: [Engineering constitution](../../docs/ENGINEERING-CONSTITUTION.md), [ADR register](../../docs/ARCHITECTURAL-DECISIONS.md), [current state](../../PROJECT-STATE.md), [research methodology](../RESEARCH-METHODOLOGY.md), [verification/interface foundations](VERIFICATION-AND-INTERFACE-FOUNDATIONS.md), [Project A charter](../../projects/development-ecosystem/CHARTER.md), [Project B charter](../../projects/foundational-engine/CHARTER.md).

## Research question

How do deterministic engineering environments and evaluation-driven agentic loops complement the existing optional CLI, canonical schema authority and separate Xyla infrastructure? Which practices already exist, which gaps are real, and which improvements are worth testing without extending the current roadmap?

## External methodologies (documentary evidence)

- Lauren Tan (@poteto), [All Code Is Slop (Except Mine), AI Engineer, 2026-11-14](https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine) ([original talk](https://www.youtube.com/watch?v=O_zcc6Xl12g)); [Matt Pocock interview](https://www.youtube.com/watch?v=MN9dGgmLyso). Prioritizes better codebase architecture, deterministic constraints, types/lints/tests, runtime and targeted formal verification, then minimal prose instructions and human review. The useful lesson is to move recurring objective corrections into enforceable mechanisms when justified. The talk's reported PR volume and revert rate are speaker-reported observations in a particular environment, not independent evidence of correctness, quality or transferable productivity. No pstack installation or license review performed.
- Alexandr Wang (Meta), [YC interview, This is a Once-in-a-Civilization Opportunity](https://www.youtube.com/watch?v=sJ4VJWycX9M) ([secondary transcript](https://www.searchlore.ai/pub/alexandr-wang-this-is-a-once-in-a-civilization-opportunity)). Discusses agent coordination, repetitive feedback loops and suitable evaluation metrics as sources of productivity. His claimed internal examples of agent swarms outperforming large engineering teams do not disclose a reproducible workload or baseline here; do not use them as a numerical performance target.
- Synthesis (our interpretation, not a claim about either organization's internal architecture): Tan emphasizes reducing the space of invalid behavior; Wang emphasizes iteration toward a measurable outcome. These are complementary. A deterministic gate can reject some invalid outputs; it cannot establish that the chosen goal, test or metric captures user intent, security or full correctness.

## Mapping to the current project

| Area | Existing bounded evidence or decision | Gap / caution |
| --- | --- | --- |
| Architectural predictability | ADR-0001–0008 and 0013, modular role maps and independent generated builds | General import/layer enforcement not established; avoid imposing a universal folder hierarchy |
| Canonical schema | ADR-0016 and 0026, bounded Draft 2020-12 validator, exact local pins and reviewed materialization | Schema conformity is not authorization, semantic correctness or automatic compatibility |
| Deterministic operations | Reviewed plans, exact hashes, declared capabilities, explicit refusals and manual recovery fixtures | No blanket filesystem/security guarantee; public Windows/macOS writes remain blocked |
| Verification | Independent customer oracle, CLI regressions, disposable Linux/Windows fixture evidence and relocated build | Representative application behavior, accessibility, human usability and complete production conformance remain open |
| Human oversight | ADR-0010/0011/0012/0025/0026, separate review, protected baselines and explicit publication | Do not replace review for consequential mutations, approvals, releases or policy changes with sampling or a model-generated score |
| Agent guidance | AGENTS.md, constitution, project state and documented decisions | Prose is valuable for intent, judgment and tradeoffs but not enforceable authority |
| Agentic loops | Separate Xyla infrastructure, planned disposable benchmark; optional handover | No confirmed general multi-agent throughput or unattended production delivery; test before supervised contribution |

Conceptual division of responsibility: Project A supplies optional practical tooling and reviewed operations. Project B independently investigates alternatives and validates potential improvements against controlled baselines. Xyla is a separate optional execution/orchestration environment that may consume declared capabilities and diagnostics. Do not make A or B dependent on Xyla, a particular model, pstack, a cloud runtime, or a paid API. Existing projects must remain independently usable by human developers.

## Candidate research, not immediate implementation

1. **Architecture fitness checks.** Identify one repeated, objectively testable dependency-boundary violation. Start with existing compiler/lint/import tooling; add a narrow rule only when it improves the existing workflow. Compare false positives, diagnostic usefulness, maintenance burden and time.
2. **Instruction-to-enforcement review.** Classify recurring guidance as invariant (always enforced), convention (configurable, approved policy), or preference/judgment (document only). For enforceable issues use a small deterministic check or regression test, not another long prompt. Avoid duplicate validators and rules; keep human rationale alongside executable constraints.
3. **Feature-level verification.** Link declared intent and acceptance criteria to independent positive, negative, integration and applicable UI behavior checks. Deliberately break candidate behavior to test the oracle. A successful build or schema check alone is insufficient.
4. **Bounded agent feedback.** Define task, capability scope, versioned inputs, independent oracle, time/token/compute/retry budgets, stop/ask conditions and evidence artifact. Agent may propose and revise inside a disposable environment; it cannot change policy, reviewer identity, trust anchors, its own permissions, or the acceptance oracle to obtain a passing score. Prevent automatic publication or production mutation.
5. **Risk-based review.** Routine reversible low-consequence work may use automation plus targeted human inspection after evidence; schema authority, deployment, access, secret handling, irreversible actions and governance changes retain explicit independent human approval. Determine review policy by risk, not target PR count. Formal verification is optional for narrowly justified state/transition invariants, not a blanket requirement.

## Proposed benchmark (deferred to existing Xyla/lab research)

Hypothesis: for identical bounded work, enforceable checks plus a limited feedback loop reduce rework and review burden relative to prose-only instructions without harming correctness. No results yet.

- Use an existing synthetic reference task, immutable fixture and independent oracle with deliberate negative cases; freeze acceptance criteria before execution.
- Compare manual baseline, one agent with the existing workflow, one agent with a candidate deterministic check, and only later a bounded parallel-agent group if warranted. Keep task, inputs, baseline, permitted tools and resource budget comparable; record hardware/model/version, concurrency and configuration. Do not use real client code/data or production permissions.
- Record success against independent acceptance criteria, unexpected changes/regressions, failed checks, retries, rework time, human review time, elapsed time, token usage where measurable, compute/resource overhead and artifacts. Separate cold/warm runs, include repeats and failures. Evaluate quality before speed; if metrics are unavailable say so rather than estimate. Do not optimize raw PR count or allow agents to change the metric.
- Compare the full cost of added tooling and maintenance to actual savings; do not introduce new dependencies or mandatory paid services without evidence and approval. License and source review required before any third-party code reuse.
- Promotion: research proposal -> isolated experiment -> evidence review -> explicit approval -> optional adoption -> later standard only if justified. Refer to existing research methodology and constitution. Failed or inconclusive experiments are retained.

Example (unrun): introduce a forbidden import from a shared module into a feature-specific module in a disposable typed fixture. Confirm independent acceptance rejects it; compare whether an existing linter rule catches it with actionable diagnostics before review. Confirm legitimate public-interface imports still pass. Do not enforce on unrelated profiles, change directory policy or modify existing production roots without separate approval.

## Decision and next action

Retain the established roadmap, CLI contract and filesystem boundaries. Document these methodologies as research inputs, not a new framework or a competing architecture. Continue the agreed M4 handover and Xyla infrastructure/benchmark workstreams independently. Consider one small fitness-check experiment only after recurring need is observed and the existing gates allow it. No new runtime code, policy, dependency, release, benchmark or security capability was implemented or verified by this note. No secret, private operational identifier or provider-specific configuration belongs here.
