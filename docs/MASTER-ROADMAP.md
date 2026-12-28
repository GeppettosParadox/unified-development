# Master roadmap

No delivery dates are commitments; scope and evidence determine progression.

| Phase | Deliverable | Status |
| --- | --- | --- |
| 1 | Foundation, constitution, charters, decisions | Merged |
| 2 | Foundational research and workspace topology | Rounds 1–8 and M0 merged; M1 merged, M2 Linux alpha merged |
| 3 | Canonical schema and lifecycle specification | Round 4 research merged; specification approval pending |
| 4 | Project A prototype: init/create/inspect/validate/status | M1 merged; M2 pinned React/TS profile, native build and export tested on Linux; merged; Windows pending |
| 5 | Usability testing and lightweight dashboard | Pending |
| 6 | Conventional reference builds and repeatable benchmarks | Independent customer shape oracle prepared; representative reference pending |
| 7 | Project B conformance harness and first candidate | Independent fixture oracle prepared; engine candidate pending |
| 8 | Adopt validated improvements into versioned profiles | Pending |

Cross-cutting: dependency architecture, adapters, security, diagnostics, public documentation and contribution guide.

First usable delivery: Project A v0.1.0. Research is time-boxed for initial decisions; deeper work continues in parallel. The roadmap is a guide, not a promise to finish every phase before personal use.

## Research lane (parallel to development phases)

1. Technology landscape (merged).
2. Genealogy, foundational primitives, frameworks, cross-language architecture (initial pass merged; open gaps).
3. Dependency/packaging architecture and narrow Project A generator/export fixtures (initial pass merged; full verification pending).
4. Schema, data, transport and communication (initial pass merged; conformance and design review pending).
5. Laboratory and benchmark implementation (initial pass merged; representative benchmarks and lab implementation pending).
6. Security, governance and evolution (initial pass merged; implementation/security review pending).
7. Human and agent developer experience (initial pass merged; human/agent trials pending).
8. Cross-domain synthesis and remaining gaps (merged; reconciled initial stack and priorities).

This research roadmap is provisional; the first usable delivery need not wait for all eight rounds. See [Round 2](../research/round-2/README.md), [Round 3](../research/round-3/README.md), [Round 4](../research/round-4/README.md) and [Project A v0.1 proposal](../projects/development-ecosystem/SPEC-v0.1-PROPOSAL.md).

See [Round 5](../research/round-5/README.md) for the proposed evidence protocol and exploratory results.

See [Round 6](../research/round-6/README.md) for the threat model, proposed release gates and isolated defensive demonstrations.


See [Round 7](../research/round-7/README.md) for semantic role discovery, CLI interaction, agent interoperability and proposed usability evaluation.


See [Round 8 master blueprint](../research/round-8/README.md) and [proposed delivery roadmap](../research/round-8/DELIVERY-ROADMAP.md). Initial research pass is ready for review. M0 merged, M1 merged, M2 native TS/source export tested on Linux and merged; Windows verification and [owner dogfood trial](implementation/M3-OWNER-PILOT.md) next, followed by release gates. No production implementation or approved new ADR yet.


Current development sequence: [reconciliation](implementation/RECONCILIATION.md) and [first slice report](implementation/FIRST-SLICE-REPORT.md). Project A remains optional workspace tooling; B standalone data toolkit starts with contract validation/type projection, then transport, optional state and persistence research. The independent customer reference and engine package can progress in parallel with A. [M1 report](implementation/M1-REPORT.md): Linux-only safe static apply within documented trusted-directory model. [M2 report](implementation/M2-REPORT.md): native tsc, React/TS build and independent canonical source export verified on Linux. Windows writes, owner dogfood, broader export and full-stack dependencies remain open; no npm publishing or public portal yet.

## Supplementary discussion (2026-12-28; proposed research, not a new phase)

[Human-centric engineering](../research/supplementary/HUMAN-CENTRIC-ENGINEERING.md) and [verification/interface foundations](../research/supplementary/VERIFICATION-AND-INTERFACE-FOUNDATIONS.md) preserve the developer-owned, AI-independent workflow, model handoff, evidence vocabulary, human-centric interaction verification, optional UI primitives and deferred ideas. Use the existing lab for any bounded future experiments and a personal-first workflow; don't add milestones, a mandatory toolkit or swarm architecture. Immediate M3/M4 priorities and Project B scope remain unchanged. No owner pilot or Windows acceptance yet.
