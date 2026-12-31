# Research methodology

## Focused initial sprint

Compare existing scaffolding, workspace tools, role conventions, portable outputs, governance and schema tooling. For each: problem, supported capabilities, architecture, limitations, relevant existing standards, dependency cost, fit against constitution, decision and confidence. Prefer official docs/source; distinguish claims from tested results. Clearly record gaps.

## Expanded foundational investigation (Round 2 onward)

Trace technology genealogy and historical constraints, specifications and platform primitives, framework responsibilities and cross-language roles. Distinguish original design records from modern docs; do not infer historical intent from current features. Assess remaining and shifted complexity, supported behavior, compatibility and implementation boundaries. Ask whether the least intervention suffices: retain → standardize → integrate → consolidate → reengineer → reconceptualize. A new framework/language is a hypothetical outcome only. Apply the same tests to our own work. Keep the practical MVP lane moving while deeper research continues. Evidence statuses: documentary, interpretation, hypothesis, locally tested, benchmarked; report confidence and gaps; full-source and license review before adoption.

## Decision outcomes

Adopt / integrate / extend / consolidate / create, or explicitly defer. Do not create replacements solely to reduce package counts.

## Accessibility and independence filter

Commercial systems are valid sources of architectural lessons, not automatic dependency recommendations. Record each candidate's role, license (where verified), required accounts, network and hosted-service requirements, mandatory fees, free-tier limitations, self-hosting options, offline capability, operational costs, data portability and replacement path. Distinguish independently runnable open-source tools from hosted free tiers, paid services and proprietary software. Unknowns remain unknown until verified. Required core capabilities must have a no-mandatory-fee, locally runnable path; optional hosted/paid integrations must not compromise independent builds. Compare methodologies regardless of price, but prefer open standards, appropriately licensed reuse or original implementations for adoption. Do not copy proprietary code or assume public documentation grants implementation reuse rights. Document evidence and trade-offs, not just package prices. The exact project distribution license remains a separate decision.

## Controlled experimentation

Pin reference versions, commands, environment, datasets, workloads, architecture, test cases and benchmark configuration. Measure installation size/time, direct and transitive dependencies, artifact size, build time, CPU/memory, throughput/latency, correctness and developer effort. Compare like-for-like, repeat, describe variance and disclose differences. Use isolated fixtures, no real credentials or client information.

## Report template

Hypothesis; existing solutions; requirements; implementation; test coverage; measurements and reproducibility; trade-offs; limitations; security; maintenance/license review; recommendation. Publish failures as well as successes; do not infer market demand or universal superiority from a single experiment.

## Supplementary observations

[Developer-owned human-centric engineering](supplementary/HUMAN-CENTRIC-ENGINEERING.md) and [verification/interface foundations](supplementary/VERIFICATION-AND-INTERFACE-FOUNDATIONS.md) are later discussion syntheses, not a ninth research round or adopted standards. Distinguish user intent, executable evidence, human review, and subjective style/real usability. Test manual and AI-assisted workflows only when relevant; do not claim unmeasured token savings or treat a generated test as an independent oracle.

[Agentic verification and feedback](supplementary/AGENTIC-VERIFICATION-AND-FEEDBACK.md) compares deterministic engineering environments and evaluation-driven coordination. Candidate architecture fitness checks and bounded comparative agent trials are deferred research, not an adopted standard or a new roadmap milestone.
