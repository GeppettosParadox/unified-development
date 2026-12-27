# Research knowledge base

Round 1 is an evidence-indexed documentary survey covering 41 technologies, standards and research references across 6 workstream reports. It is not an exhaustive market scan or completed technical audit.

- [Round 1 synthesis](ROUND-1-SYNTHESIS.md)
- [Project A comparative gap analysis](comparisons/PROJECT-A-GAP-ANALYSIS.md)
- [Responsibility map](responsibility-maps/FOUNDATIONAL-RESPONSIBILITIES.md)
- [Machine-readable research index](RESEARCH-INDEX.json)
- [Methodology](RESEARCH-METHODOLOGY.md)

- [scaffolding-workspaces](workstreams/scaffolding-workspaces.md)
- [platform-and-agentic](workstreams/platform-and-agentic.md)
- [schemas-and-validation](workstreams/schemas-and-validation.md)
- [persistence-and-transport](workstreams/persistence-and-transport.md)
- [integrated-build-tools](workstreams/integrated-build-tools.md)
- [verification-and-provenance](workstreams/verification-and-provenance.md)

Evidence statuses: documented (primary source), source-inspected, independently tested, benchmarked, hypothesis. None of these entries claim independent tests in Round 1. Re-evaluate versions, licensing, security and compatibility before adoption.

## Round 2 — Expanded foundational research

- [Round 2 entry point](round-2/README.md)
- [Synthesis and opportunity register](round-2/SYNTHESIS.md)
- [Lab and knowledge gaps](round-2/LAB-AND-KNOWLEDGE-GAPS.md)
- [63-document indexed bibliography](round-2/SOURCE-INDEX.json)
- [Reproducible local demonstrations](round-2/fixtures/README.md)

Initial documentary round with two narrow local fixture demonstrations; no performance benchmarks or implementation audits. Includes technology genealogy, language/platform fundamentals, framework alternatives and cross-language modularity.

## Round 3 — Dependency architecture, packaging and export

- [Round 3 entry point](round-3/README.md)
- [Synthesis](round-3/SYNTHESIS.md)
- [Dependency architecture](round-3/DEPENDENCY-ARCHITECTURE.md)
- [Packaging and distribution](round-3/PACKAGING-AND-DISTRIBUTION.md)
- [Project A generator/export proposal](round-3/PROJECT-A-GENERATOR-AND-EXPORT.md)
- [Local reproducible fixtures](round-3/fixtures/README.md)
- [47-document source index](round-3/SOURCE-INDEX.json)

Three local fixture scripts; 8 grouped generator checks passed, expected failed clean rebuild of pnpm deployed artifact, relocated vendored source rebuild passed, synthetic native link size comparison. No cross-manager or runtime performance benchmark.

## Round 4 — Schema, data and communication

- [Round 4 entry point](round-4/README.md)
- [Schema and projection architecture](round-4/SCHEMA-AND-PROJECTIONS.md)
- [Transport/data/persistence](round-4/DATA-AND-COMMUNICATION.md)
- [Lifecycle and compatibility](round-4/LIFECYCLE-AND-COMPATIBILITY.md)
- [Synthesis](round-4/SYNTHESIS.md)
- [Fixtures](round-4/fixtures/README.md)
- [49-document source index](round-4/SOURCE-INDEX.json)
- [Project A v0.1 proposed specification](../projects/development-ecosystem/SPEC-v0.1-PROPOSAL.md)

Two local scripts, 22 reference/candidate validator cases and 9 HTTP cases matched expected outcomes, four DB constraint rejections and additional governance/compatibility checks. No full conformance, production security, tsc or performance benchmark.

## Round 5 — Laboratory and measurement

- [Round 5 entry point](round-5/README.md)
- [Comparative methods and tools](round-5/METHODS-AND-TOOLS.md)
- [Lab proposal](round-5/LAB-PROPOSAL.md)
- [Measurement protocol](round-5/MEASUREMENT-PROTOCOL.md)
- [Dependency and developer experience analysis](round-5/DEPENDENCIES-AND-DX.md)
- [Synthesis](round-5/SYNTHESIS.md)
- [38-document source index](round-5/SOURCE-INDEX.json)
- [Fixtures and raw results](round-5/fixtures/README.md)

Two local fixture types, two exploratory validator timing runs (528 cases each, 38 negative-control failures rejected before timing, 84 timed workers total), synthetic offline npm graph and SBOM comparison. No general validator superiority, statistically rigorous production benchmark or complete conformance/security/license audit. 238 cumulative indexed entries including overlaps.

## Round 6 — Security, governance and evolution

- [Round 6 entry point](round-6/README.md)
- [Threat model](round-6/THREAT-MODEL.md)
- [Governance and capability policy](round-6/GOVERNANCE.md)
- [Supply chain and secrets](round-6/SUPPLY-CHAIN.md)
- [Data evolution and recovery](round-6/DATA-EVOLUTION.md)
- [Agent and adapter isolation](round-6/AGENTS-AND-ISOLATION.md)
- [Synthesis and release gates](round-6/SYNTHESIS.md)
- [57-document source index](round-6/SOURCE-INDEX.json)
- [Fixtures and results](round-6/fixtures/README.md)

Three disposable local scripts, 56 named checks matched expected outcomes (34 workspace and mock approval, 13 SQLite migration/recovery, 9 OpenSSL artifact signature and version checks). No live security audit, agent sandbox or production database operation, actual identity/approval, Windows test or license audit. 295 cumulative indexed entries including overlaps.


## Round 7 — Human and agent developer experience

- [Round 7 entry point](round-7/README.md)
- [Synthesis](round-7/SYNTHESIS.md)
- [Developer experience](round-7/DEVELOPER-EXPERIENCE.md)
- [Project information architecture](round-7/PROJECT-INFORMATION-ARCHITECTURE.md)
- [CLI interaction](round-7/CLI-INTERACTION.md)
- [Agent interoperability](round-7/AGENT-INTEROPERABILITY.md)
- [Evaluation protocol](round-7/EVALUATION-PROTOCOL.md)
- [59-document source index](round-7/SOURCE-INDEX.json)
- [Fixtures and raw results](round-7/fixtures/README.md)

12 synthetic role discovery tasks completed across three layouts, 17 CLI checks passed, repeat results identical. No actual human or agent experiment, token/runtime latency benchmark, real repository or Windows validation. 354 cumulative indexed entries including overlaps.


## Round 8 — Architectural synthesis and implementation blueprint

- [Round 8 entry point](round-8/README.md)
- [Master synthesis](round-8/MASTER-SYNTHESIS.md)
- [Architecture blueprint](round-8/ARCHITECTURE-BLUEPRINT.md)
- [Project A v0.1 proposal](round-8/PROJECT-A-v0.1.md)
- [Contract lifecycle](round-8/CONTRACT-LIFECYCLE.md)
- [Project B blueprint](round-8/PROJECT-B.md)
- [Lab and promotion](round-8/LAB-AND-PROMOTION.md)
- [17 consolidation opportunities](round-8/OPPORTUNITIES.md)
- [Delivery roadmap](round-8/DELIVERY-ROADMAP.md)
- [Decisions and risks](round-8/DECISIONS-AND-RISKS.md)
- [Traceability](round-8/EVIDENCE-TRACEABILITY.md) and [document verification](round-8/verification/README.md)

No new external source entries. Seven indexes total 354 entries, 334 distinct literal URL strings (not unique publications). 14 proposed decisions, 10 unverified gates, 10 planned workloads; 28 document links checked. Document integrity pass, not runtime verification. Owner approval of the first implementation decisions remains pending.
