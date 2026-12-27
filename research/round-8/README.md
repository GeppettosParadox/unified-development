# Round 8 — Architectural synthesis and implementation blueprint

Date: 2026-12-26. Status: proposed architecture for review, not accepted ADRs or implementation.

This round completes the planned initial research pass (not all research). It synthesizes the seven merged rounds, the constitution, both charters and the existing v0.1 proposal. It is a decision-oriented review, not a new market survey. All 354 previously indexed entries were inventoried (334 distinct literal source URLs; not necessarily distinct publications). Prior documentary and fixture evidence is reused with its original limitations. No new external performance or security claims.

## Read in this order

1. [Master synthesis and thesis](MASTER-SYNTHESIS.md) — why, evidence, contradictions and alternative architectures.
2. [Master architecture blueprint](ARCHITECTURE-BLUEPRINT.md) — workspace/project/component topology and authority.
3. [Project A: proposed v0.1 delivery contract](PROJECT-A-v0.1.md) — narrow, locally usable release.
4. [Contract and lifecycle blueprint](CONTRACT-LIFECYCLE.md) — shared JSON authority, pins, overlays and review.
5. [Project B: engine research blueprint](PROJECT-B.md) — modular candidates, boundaries, replacement strategy.
6. [Unified laboratory plan](LAB-AND-PROMOTION.md) — comparison, test workloads, diagnostics and adoption.
7. [Consolidation opportunity register](OPPORTUNITIES.md) — what to keep, unify, test or avoid.
8. [Delivery sequence and acceptance](DELIVERY-ROADMAP.md) — tasks, dependencies and gates.
9. [Decision and risk register](DECISIONS-AND-RISKS.md) — choices for owner approval, trade-offs and reopening triggers.
10. [Evidence traceability](EVIDENCE-TRACEABILITY.md) and [machine-readable traceability](TRACEABILITY.json).
11. [Document verification and limitations](verification/README.md).

Core recommendation: one predictable, optional control plane for development; native application data planes; separate independent evidence plane. Controlled sharing, not runtime inheritance by directory ancestry. Project A must work without Project B. No mandate for a new language, framework, proprietary hosted service or dependency replacement. No code, policy or license approved merely by merging research.

The Round 4 proposal remains historical and valid as a proposal; this is a refined candidate, superseding it only after explicit approval. Approved architectural decisions remain authoritative.
