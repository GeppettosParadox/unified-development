# Project state — 2026-12-29

## Resume here

M3 merge audit: #17 and #18 merged into main; #19, #20, #22, #23 and #24 were merged into intermediate development branches. Latest consolidated tree includes their implementation and ADR-0021. Consolidation PR #25 has now merged into main (320256a); PR #26 native boundary evidence also merged into main (1c54b08); subsequent changes target main directly. Public Linux-only write guard remains; no Windows enablement or M3 acceptance.

Phase 1 and research Rounds 1–8 merged. Owner agreed to proceed with React/TypeScript/Node/npm, customer reference app and SQLite first, PostgreSQL later, modular npm toolkit and optional workspace CLI. Post-research reconciliation and first read-only CLI/lab foundation merged (PR #13). M1 local Linux static workflow merged (PR #14); M2 native React/TypeScript and source export tested on Linux and merged (PR #15); Windows writer/platform and owner trial remain open. No production implementation or release yet.

- [x] Two complementary projects and personal-first mission agreed
- [x] Shared philosophy, necessity-driven flexibility and progressive adoption agreed
- [x] GitHub repository initialized and connection verified
- [x] Draft foundational documentation prepared
- [x] Review/merge foundational documentation
- [x] Round 1 documentary landscape and preliminary gap analysis (41 indexed references)
- [x] Round 2 initial foundational documentary pass and two narrow local demonstrations
- [x] Round 3 initial documentary comparisons and narrow generator/export/linking fixtures
- [x] Round 4 initial contract/data/communication research, narrow local fixtures and v0.1 design proposal
- [x] Round 5 initial documentary lab pass and exploratory local experiments
- [x] Round 6 initial security/governance/evolution research and local defensive demonstrations
- [x] Round 7 initial human and agent developer experience research and local discovery/CLI demonstrations
- [x] Round 8 cross-domain synthesis, master blueprint and implementation proposals (document verification only)
- [x] Owner approved initial stack/reference/distribution direction; detailed mechanisms still subject to gates
- [x] First CLI plan/metadata preview and independent customer fixture oracle (Linux local tests)
- [x] Merge first development slice after review
- [x] M1 local Linux reviewed static generation, registration, and recovery tests
- [x] Review and merge M1 (PR #14)
- [x] M2 Linux typed profile, tsc, native build, independent source export, static/React browser smoke
- [x] Review and merge M2 (PR #15; Linux alpha, not cross-platform acceptance)
- [x] Supplementary discussion synthesis and proposed owner pilot prepared
- [x] Initial native Windows/Linux filesystem observations (eight each; not writer verification)
- [x] Native Windows read-only CLI regression, Linux abrupt-exit recovery regression (proposed M3 slice; no writer enablement)
- [x] Isolated native writer filesystem lab (experimental, 14/14 Linux and Windows; no writer enablement)
- [x] Strict internal filesystem adapter and actual Linux writer fault regression; native Windows capability and guard validated (proposed)
- [x] Native Windows directory flush feasibility: Node write-access flush and eleven synthetic checkpoints observed (not durability certification)
- [x] Actual Windows disposable candidate writer, lossless experimental identities and process-exit recovery checks (14/14 native candidate groups)
- [x] Owner approved public plan identity version upgrade; staged retirement/regeneration verified (#24 merged into candidate branch)
- [x] Windows native candidate boundary, read-only attribute refusal and manual archive/re-registration recovery verified
- [x] Windows native candidate npm/TypeScript/Vite build, independent offline relocated rebuild and local HTTP asset verified
- [x] M3.6 read-only native Windows boundary probe: fixed NTFS, known junction, case mode and exact IDs verified; 21/21 evidence classifier groups on both hosts
- [x] Owner approved isolated Windows-only experimental native-preflight bridge (ADR-0022, experimental scope only)
- [x] M3.7 opt-in native-preflight bridge proven on disposable Windows init/create/register/export; helper failure and actual native junction/ancestor refusal verified
- [x] M3.8 operation-level batching of isolated native preflight; paired same-host timing and regression evidence
- [ ] Broader filesystem boundary, native bridge admission policy/adoption review and separate approval for public writes
- [ ] M3 owner dogfood trial and review
- [ ] Production-grade lab/conformance harness and representative reference builds
- [ ] Finalize workspace topology and first stack profiles
- [ ] Implement and test Project A v0.1.0
- [ ] Configure GitHub Projects and publish an approved lightweight dashboard
- [ ] Establish reference builds and Project B research harness

## Next action

Review [post-research reconciliation](docs/implementation/RECONCILIATION.md), [first slice report](docs/implementation/FIRST-SLICE-REPORT.md), [CLI preview](projects/development-ecosystem/cli/README.md) and [laboratory foundation](lab/README.md). See [M1 report](docs/implementation/M1-REPORT.md). See [M2 report](docs/implementation/M2-REPORT.md). Next: review [strict filesystem adapter](docs/implementation/M3-FILESYSTEM-ADAPTER-REPORT.md), review [native Windows flush feasibility](docs/implementation/M3-WINDOWS-DURABILITY-PROBE-REPORT.md) and review [actual Windows candidate evidence](docs/implementation/M3-WINDOWS-WRITER-CANDIDATE-REPORT.md) and [approved plan versioning implementation](docs/implementation/M3-PLAN-VERSIONING-REPORT.md), and [merge consolidation, recovery and native build evidence](docs/implementation/M3-CONSOLIDATION-AND-NATIVE-VALIDATION-REPORT.md), and [native Windows boundary evidence](docs/implementation/M3-WINDOWS-BOUNDARY-EVIDENCE-REPORT.md), and [approved isolated preflight prototype](docs/implementation/M3-WINDOWS-NATIVE-PREFLIGHT-REPORT.md), and [operation-level batching evidence](docs/implementation/M3-WINDOWS-PREFLIGHT-BATCHING-REPORT.md), then validate the remaining Windows boundary, review [M3 native writer lab evidence](docs/implementation/M3-NATIVE-WRITER-LAB-REPORT.md), and review [M3 read-only and recovery evidence](docs/implementation/M3-READONLY-RECOVERY-REPORT.md) alongside merged PR #17; [first-use pilot guide](docs/implementation/M3-OWNER-PILOT.md) (Windows plans only; Linux native full trial), Windows native filesystem verification/writer design, M3 owner trial; independent full-stack reference and Project B contract work remain separate. Build conventional full-stack retrieval reference when exact dependencies can be installed and pinned. Project B standalone contract package starts against independent labeled workload, separate from A. No npm release before licensing and gates. No dashboard publication yet. [Supplementary synthesis](research/supplementary/HUMAN-CENTRIC-ENGINEERING.md) and [verification/interface proposals](research/supplementary/VERIFICATION-AND-INTERFACE-FOUNDATIONS.md) preserve the discussion without adding a project, changing accepted ADRs or expanding the immediate roadmap.

## Blockers and open decisions

M1 merged and M2 Linux native workflow verified locally, not production-ready. No production Project A/B implementation has been verified. Rounds 2–7 isolated research demonstrations passed their stated checks, including deliberate negative export, contract, DB and HTTP cases. Canonical schema format and subset, role mapping syntax, dependency profile definitions, CLI interfaces, license, and publication of source documents remain open. Raw prior specification documents have not been published; a summary is retained in this repo.

## Development log

2026-12-26: Baseline main initialized; foundational documentation authored on a separate branch. No runtime tests or benchmarks have been performed.

2026-12-26: Round 1 research branch documents 41 tools/standards/references, six workstream reports, a responsibility map, index and preliminary gap analysis. No implementations benchmarked or installed.

2026-12-26: Round 2 initial pass covers 63 indexed documents (some Round 1 overlap), four workstreams, 12 opportunities and a lab/gap register. Node v24.24.0 and pnpm v11.25.0 local fixture checks passed; no performance benchmark, framework installation tests or comprehensive implementation/license audits. Research review pending.

2026-12-26: Round 3 initial pass: 47 indexed documents (some overlap), three reproducible fixtures (8 grouped generator checks; expected failed fresh reinstall of pnpm deploy output; successful relocated relative-vendor rebuild; native GCC size/symbol comparison). No real framework or TypeScript compiler test, Windows verification, independent timing benchmark, license audit or production release. Review pending.

2026-12-26: Round 4 initial pass: 49 documentary references, two local executable fixtures (22 reference/candidate cases, nine HTTP cases, four DB constraint rejections, supplementary compatibility/coercion/projection/lifecycle checks) and Project A v0.1 proposal. No full conformance, tsc, production validation/authorization, security/license audit or performance benchmark. Review pending.

2026-12-26: Round 5 initial pass: 38 documentary references, proposed measurement/lab protocol, two local fixture types. Two same-host validator runs each had 528 labeled cases agree across generic reference/fixed-schema candidate, 38 deliberate mutant mismatches (not timed), 42 measured workers per run. Synthetic offline npm graph: two direct dependencies, three unique dependency name/version pairs, four edges and one physical leaf copy; SBOM cross-check passed. Raw timings exploratory and narrow; no full conformance, statistically mature benchmark, cross-platform test, full license/security audit, production harness or Project A implementation. Review pending.

2026-12-26: Round 6 initial pass: 57 documentary references, threat model, capability governance, supply chain, migration/recovery and agent isolation proposals. Three disposable local Python fixture scripts, 34 workspace/approval cases, 13 migration and recovery checks and 9 artifact signature/digest/version checks matched expectations (56 total). No real identity/approval, production sandbox, external scan, live migration or durable recovery, Windows, full license/security audit or production implementation. No new accepted ADR. Review pending.


2026-12-26: Round 7 initial pass: 59 indexed documentary references (354 cumulative including overlaps); 12 synthetic discovery tasks, 17 CLI checks passed; repeat output matched exactly. Role-map lookup read 9,309 bytes vs 45,977 early scan and 164,628 full scan. No human/agent trial, token/latency benchmark, real repository search comparison, Windows or production implementation. New recommendations remain proposals; review pending.


2026-12-26: Round 8 synthesis prepared: seven merged rounds' indexes verified, 354 entries / 334 literal distinct URL strings (not distinct publications), 14 proposed decision records, 10 unverified gates, 10 planned workloads, 6 evidence trace recommendations, 28 relative document links verified. 17 consolidation opportunities and candidate blueprints for A/B/lab; no extra sources, new runtime experiments, actual architecture approval, implementation or production release. Document verifier passed on local staged retrieved files. M0 owner review next.


2026-12-26: Post-research M0 reconciliation and first development slice: 19 Node CLI tests passed on Linux (type stripping, not actual tsc), 26 customer JSON output cases matched independent Python jsonschema 4.26.0 oracle, repeated oracle output identical. Node v24.24.0/npm 11.21.3; tsc unavailable, no external dependencies installed. Read-only init/create plans and descriptor metadata inspection/validation/status, no apply or membership mutation, contract admission, real app, engine, Windows or performance measurement. Reference stack and independent scenarios planned; implementation gates pending. Review branch only.

2026-12-27: M1 local Linux alpha: 38/38 Node test groups passed, 26/26 independent customer oracle cases reproduced byte-identically. Reviewed static init/create/register, explicit membership, staged manifest and manual recovery; no Windows/macOS writes, tsc, React/native build, actual export, engine or performance benchmark. Proposed for owner review; next M2 native tooling and independent source export.

2026-12-27: M2 Linux alpha: 49/49 CLI grouped tests passed; actual tsc 5.9.3 CLI and React profile, intentional TS2322 negative, Vite 8.4.6 native build, reviewed allowlist export and fresh offline npm ci/build after source removed, HTTP preview and Chromium static/React heading smoke. 26/26 independent customer oracle byte-identical. Initial Vite 7.3.1 advisory audit failed; repinned and audited final locks with zero reported advisories. Windows/macOS writes blocked, no native Windows test, arbitrary export closure, production certification or Project B engine; M2 review pending.

2026-12-28: M2 merge verified (PR #15), supplementary design/engineering discussion distilled into developer-owned AI-independent workflow, human maintainability/reversibility, knowledge handoff/reintegration, evidence-driven interaction verification and optional interface research. Proposed first-use guide distinguishes Windows read-only plans from Linux writes. Documentation-only change, no new tests, dependencies, accepted ADR, release or roadmap expansion; user trial not yet run.

2026-12-29: Initial native filesystem observations on Windows Node 24.22.1 and Linux Node 24.24.0 recorded in [probe report](docs/implementation/WINDOWS-FILESYSTEM-OBSERVATIONS.md). Windows returned EPERM replacing an open manifest, unlike Linux; case aliases also differed. Both probes ran eight synthetic observations, not full CLI or writer tests. Windows apply/export guard unchanged; recovery, broader path/reparse and owner pilot gates remain open. Proposed for review.

2026-12-29: Proposed M3 prerequisite implementation: exact-case registration, native export containment, explicit lock warning and nine new regression groups. Linux 58/58; native Windows 29 passed/29 platform skips/0 failed; Linux tsc passed; independent customer oracle 26/26 byte identical. Windows write guard and schema/plan formats unchanged. Abrupt child exits at Linux staging/commit preserve manual recovery evidence, not power-loss verification. PR #17 was separate and unmerged at the time of this test; now merged; Windows writer design/verification and human pilot outstanding. See [M3 report](docs/implementation/M3-READONLY-RECOVERY-REPORT.md).

2026-12-29: Proposed M3 native writer lab (independent synthetic fixtures, no CLI or schema change). 14/14 Linux and 14/14 native Windows; existing CLI 58/58 Linux and 29 pass/29 skip Windows, independent oracle byte-identical. Windows directory flush and held-open replacement returned EPERM, Linux succeeded; journal/stage persisted on Windows replacement refusal. No Windows production writer, power-loss certification, broad reparse/volume verification or owner acceptance. See [M3 native writer lab report](docs/implementation/M3-NATIVE-WRITER-LAB-REPORT.md).

2026-12-29: Proposed strict internal filesystem adapter. Required directory flush preflight blocks mutation if unavailable; phase/code diagnostics preserve prior recovery rules. Linux CLI 71/71, Windows 32 pass/39 intentional skips, independent lab 14/14 both, Linux tsc and 26/26 byte-identical oracle. Native Windows directory opened but fsync returned EPERM; required Linux flags absent, usability false. No Windows write enablement or changed recovery guarantee. See [adapter report](docs/implementation/M3-FILESYSTEM-ADAPTER-REPORT.md).

2026-12-29: Proposed native Windows directory flush feasibility evidence. Win32 regular-file control and four directory write-access variants succeeded; read-only flush failed with Win32 5. Node O_WRONLY/O_RDWR directory flush succeeded on tested fixed NTFS volume; O_RDONLY returned EPERM. Eleven Node synthetic directory flush checkpoints completed, no dependency or production code change. Linux CLI 71/71, lab 14/14, independent oracle 26/26 byte-identical; Windows CLI 32 pass/39 skip, 0 fail. Actual writer, broader path/reparse handling, power-loss durability and owner approval remain open. See [probe report](docs/implementation/M3-WINDOWS-DURABILITY-PROBE-REPORT.md).

2026-12-29: Actual Windows disposable candidate writer shares existing orchestration. Initial numeric-identity candidate passed 12 groups; subsequent fail-closed guard exposed unsafe numeric identities (10 failing groups); final lossless fixture-only version passed 14/14 Windows candidate groups. Full CLI 72 pass/13 skips on Linux and 46 pass/39 skips on native Windows, 0 fail; independent lab 14/14 both, Linux tsc and independent 26/26 oracle byte-identical. Public plan and descriptor formats unchanged; public writes remain Linux-only. Owner decision on public plan identity versioning, broader native safety verification, persistence limits and M3 owner trial remain open. See [candidate report](docs/implementation/M3-WINDOWS-WRITER-CANDIDATE-REPORT.md).

2026-12-29: Owner approved public lossless plan identities and staged version retirement (ADR-0021). Init/create/register v3, export v2 on every platform; prior versions rejected with regeneration guidance, compatibility fingerprint rejection-only; descriptor/journal/envelope versions unchanged. Linux CLI 78 pass/13 skips, Windows 50 pass/41 skips, 0 fail, including 14/14 Windows candidate groups; independent lab 14/14 both, Linux tsc and 26/26 oracle byte-identical. Actual previous CLI init digest refused before mutation, regenerated current plan applied on Linux. Public Windows/macOS writes still blocked; M3 boundary validation and human pilot pending. See [plan versioning report](docs/implementation/M3-PLAN-VERSIONING-REPORT.md).

2026-12-29: M3 merge reconciliation: all seven prerequisite PRs closed/merged, but #19–#24 (excluding #21) targeted intermediate branches. Cumulative tree merges cleanly with main; missing PROJECT-STATE checklist/log restored from history. Shared stage-byte guard and exact Windows fixture root spelling added; native readonly refusal and manual archive/fresh registration verified. CLI 79 pass/16 skip Linux and 53 pass/42 skip Windows, 0 fail; independent lab 14/14 both and oracle 26/26 byte-identical. Windows CLI tsc passed (Linux offline dependency cache incomplete); all 6 native smoke checkpoints including independently relocated offline rebuild and localhost HTTP passed. Main-target consolidation PR pending; no public Windows writes, power-loss guarantee or M3 owner acceptance. See [report](docs/implementation/M3-CONSOLIDATION-AND-NATIVE-VALIDATION-REPORT.md).

2026-12-29: PR #25 merged into main (320256a), consolidation complete. M3.6 independent native Windows probe compared ordinary root/directory/file and known junction; native fixed NTFS and case flags zero, Node statfs type 0 and no native tag, exact Node bigint inode identities match native low 64 bits 4/4 (high bits zero); same native volume/device confirmed. Final laboratory observation gate eligible for the controlled fixture only; 21/21 policy groups passed both hosts, Linux 79/16 skip and Windows 53/42 skip CLI unchanged, independent writer lab 14/14 both, oracle 26/26 byte-identical. No production code or settings changed. Public Windows guard remains. Owner decision needed for proposed isolated optional native-preflight bridge prototype; no authorization to enable public writes. See [boundary report](docs/implementation/M3-WINDOWS-BOUNDARY-EVIDENCE-REPORT.md).

2026-12-29: Owner approved ADR-0022 isolated Windows native preflight experiment; local fixed NTFS, full ancestor queries, strict nonce-bound protocol and exact identity comparison, preflight and membership replacement recheck. Final 116 CLI groups: Linux 96 pass/20 skip, native Windows 73 pass/43 skip, no failures; 35/35 lab checks each, native Windows tsc pass, oracle 26/26 byte-identical. New native-preflight tests 20 pass/1 skip Windows; missing helper before write and after stage, direct actual junction/incomplete ancestor refusals verified. Two native successful four-operation samples 9 calls/80 rows, 7955 and 10920 ms aggregate; optimize/evaluate before any runtime adoption. Public writes Linux only; no host config or schema changes; M3 owner trial and additional gates remain open. See [preflight report](docs/implementation/M3-WINDOWS-NATIVE-PREFLIGHT-REPORT.md).

2026-12-29: M3.8 isolated native preflight batching reduces 9 to 6 helper calls and 80 to 57 checked rows in identical reviewed init/create/register/export workloads. Final Linux CLI 96 pass/22 skip, Windows 75 pass/43 skip, no failures; 35/35 independent labs each, Windows tsc pass, oracle 26/26 byte-identical. Four alternating native pairs: median native time 7758 → 5129.5 ms (33.9% reduction), whole workload 9096 → 6613 ms (27.3% reduction). Initial compiler failure TS2345 corrected (compare actual bigint endpoint identities, not paths); final revision reverified. No cross-operation cache, public Windows writes, schema or new dependency changes, M3 acceptance or new approval. See [batching report](docs/implementation/M3-WINDOWS-PREFLIGHT-BATCHING-REPORT.md).
