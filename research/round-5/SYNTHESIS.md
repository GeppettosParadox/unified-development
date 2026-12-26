# Round 5 synthesis

38 documentary references, two executed fixture types, local laboratory architecture and measurement proposal. Across Rounds 1–5: 238 indexed entries (overlap exists, not 238 distinct sources). Neither a full scientific study nor comprehensive tool/source/license audit.

## Findings

- Measure complexity rather than package count. Dependency counts differ according to declaration, resolution, install, shipment and runtime usage. Synthetic npm example confirms 2 direct / 3 unique package versions / 4 edges / 1 shared leaf copy.
- Correctness is a gate, not a metric traded off with speed. 528 labeled cases agreed between generic reference and fixed-schema handwritten Python candidate in two runs; negative mutant missed 38 and was refused timing on both. Finite corpus only. Differential tests need independent expected outputs.
- Specialization can be cheap for a narrowly declared fixed object: paired timing median ratios ~58–69 in run 1 and ~59–66 in run 2, with substantial spread. Not equivalent general validator functionality, no competitor-ranking claims. Raw records and limitations retained; no improvement adopted. Calibrate timings and compare with existing compiled alternatives before pursuing a custom engine.
- Measurement levels differ: install/build/runtime/deployment/UX. A fast validator that increases initialization, payload or maintenance burden may be worse for a given workload. Profile before choosing replacement.
- Repeatability of correctness and identical artifact generation are not performance reproducibility or signed provenance. Record environment, all results, units and constraints.
- Human/AI ergonomics deserve direct task evaluations and repeatable outcomes; avoid treating tokens or lines as productivity. Reuse stable roles and stage vocabulary, not rigid recursive file structures.

## Recommendation

Adopt no new mandatory tools on the strength of this round. Consider the proposed methodology for ADR-0018 after review. Start Project A v0.1 with small standard profiles and existing tools, no Project B dependency; add actual tsc, Windows, independently buildable export and safe adoption checks. First real Project B lab: use pinned JSON Schema suite/Bowtie, Ajv standalone vs equivalent conventional validated TypeScript flow and experimental implementation; pin feature/error semantics, reference locks, realistic workloads and resource controls. Compare actual app rather than infer full-app impact from microbenchmarks. Next research Round 6 security/governance/evolution (before production publication), Round 7 human/agent DX, Round 8 synthesis; can continue alongside the MVP. No new accepted ADR, no general validator or engine, no full conformance, production-grade sandbox, real HTTP load test, cross-platform validation, formal statistical inference or complete license/security audit. User review remains necessary for significant architecture, profile, license and adoption decisions.
