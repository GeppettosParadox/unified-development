# Round 5 — Research laboratory and measurement methodology

Status: initial documentary and executable laboratory demonstration, not a production lab or adoption decision.

Purpose: measure whether a change eliminates accidental/redundant/historical complexity rather than merely hiding necessary complexity. Keep Project A usable independently of Project B. Do not infer superiority from package count or a synthetic microbenchmark.

- [Comparative methods and tools](METHODS-AND-TOOLS.md)
- [Laboratory architecture and evidence gates](LAB-PROPOSAL.md)
- [Measurement and reproducibility protocol](MEASUREMENT-PROTOCOL.md)
- [Dependency and developer experience analysis](DEPENDENCIES-AND-DX.md)
- [Synthesis and next steps](SYNTHESIS.md)
- [Source index](SOURCE-INDEX.json)
- [Executed fixtures and raw data](fixtures/README.md)

The local fixtures include a limited fixed-schema boolean validator versus the installed Python jsonschema reference, a deliberately broken candidate, and synthetic npm dependency inventory. No paid API, account, external service or mandatory cloud required to run. The Python reference requires jsonschema; npm requires a local Node/npm toolchain. No dependency added to Project A. The references are documentary leads with overlapping prior rounds; not exhaustive full-source or license audits.
