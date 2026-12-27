# Evidence traceability and unresolved gaps

## Corpus inventory
354 entries across 41 + 63 + 47 + 49 + 38 + 57 + 59. Exact URL string comparison yields 334 distinct URL strings, 18 repeated string groups and 20 duplicate occurrences beyond first. This is not a distinct publication count; translations, tracking parameters, mirrors, versions and sections can describe the same source. No round 8 external source additions or claim of re-reading all primary documents in full. Seven source indexes, summaries and relevant design documents were reconciled; [traceability JSON](TRACEABILITY.json) records evidence links and gate IDs.

## Trace from agreed principles to implementation
| Agreed ADRs | Related blueprint | Evidence / test gap |
|---|---|---|
| 0001/0002/0003/0004/0005 | architecture, Project A, O01/02 | R1–3/7; native relocation and mapping maintenance actual proof pending |
| 0006/0007/0008/0012/0013 | Project B, lab, opportunities | R2–5; reference equivalence, security and real benchmarks pending |
| 0009/0010/0011 | contract lifecycle, G06/G09 | R4/6; actual tsc, schema subset, immutable authority and DB approval unimplemented |
| 0014/0015/0020 | roadmap and accessibility | R1/7; owner pilot and distribution/license pending |

Proposed ADRs 0016 (schema dialect/subset), 0017 (manifest), 0018 (harness), 0019 (reference app) remain proposed. D01–D14 provide review topics, not new accepted ADR IDs.

## Evidence ranking
Documented source/standard -> interpreted design implication -> explicit hypothesis -> narrow local proof -> representative controlled benchmark -> independent review/adoption. Not all results fit a single linear rank; security and usability require distinct evidence. Use precise scope and provenance, not numerical confidence scores. Prior fixtures are local prototypes, not equivalent production implementations. Round 8 document verifier checks links/counts/IDs and references only; no runtime conformance.

## High-priority gaps and disposition
| Gap | Blocks | Next verification |
|---|---|---|
| Node/tsc/native package manager availability and exact pins | M2, v0.1 | actual version probe, native lock, positive/negative compiler |
| Windows paths, symlinks/reparse, concurrency and recovery | release | real OS harness and fault tests, not string checks alone |
| real clean independent exports | M2 | source relocation, native lock closure, sentinel and fresh store |
| user workflow friction | M3 | Sway first-run and legacy task, native baseline |
| full supported subset and projection compiler | M5 | official suite, independent fixtures, tsc |
| compatibility completeness, immutable review and external CI | governed promotion | native producer/consumer witnesses, approval provenance, external admission |
| real DB syntax/concurrency/recovery | future DB profile | isolated provider-specific tests; reviewed migration |
| general validator comparisons and representative workloads | engine adoption | W04/05 including optimized existing tool |
| actual AI trials / token/cost/latency, privacy | agent claims | W09 with consent, local optional provider, equal inputs |
| licensing/security audit/real provenance | public distribution | verify exact license/deps, safe release workflow |
| market demand/novelty | community positioning, not first use | user interviews/comparatives if desired; no monetization assumption |
| cross-language adapters, frameworks | later profiles | prove second-language native workflow and portability, no sweeping universal promise |

This is the conclusion of the initial research cycle, not completion of architecture, product, marketplace or verification.
