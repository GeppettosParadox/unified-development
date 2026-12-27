# Delivery roadmap — proposed, gates rather than dates

Do not treat all architectural possibilities as prerequisites for personal use. Core GitHub repo remains authoritative; roadmap, state and decision register hold truth. A lightweight portal may later render these approved facts, not introduce a second project manager.

## Work sequence
| Milestone | Deliverables | Depends on | Exit evidence / gate |
|---|---|---|---|
| M0 decision review | approve/refine candidate topology, first profile/package manager, descriptor and CLI grammar, local plan scope, release license timing | Round 8 review | selected ADRs recorded; unresolved choices explicitly block only relevant work |
| M1 static foundation | CLI entry, strict manifest, profile catalog, deterministic plan, exclusive create and member recovery, inspect/validate/status | M0 | G01/02/03/04/06/07 scope; static smoke, no implicit execution |
| M2 independent TS + source export | TS native lock/pinned compiler, native run, export allowlist & clean relocation | M1 | G05 plus G01–07; real tsc positives/negatives, Linux and Windows |
| M3 dogfood alpha | Sway first-use guide, read-only legacy adoption, recovery/wrong-path UX, owner feedback | M1/M2 | G07 owner pilot, unresolved issues logged; alpha label if release gates open |
| M4 v0.1 release | verified supported profiles, version/license/notice/supply-chain review, reproducible local instructions | M1–M3 | G01–G08 all required; no production contract certification |
| M5 contract vertical slice | minimal approved JSON subset, pinned projections, independent verifier, compatibility unknowns | M0 design; M2 native compiler; W04 | G09, no auto migration, review before adoption |
| M6 reference full-stack | small typed retrieval app with explicit operation views + SQLite; optional React/Drizzle only if appropriate | M5 and independent lab | W05 same behavior/security, no sensitive data |
| M7 B optimized candidate | established optimized then original candidate and repeatable measurements | W04 independent, then W05 | G10 independent promotion review, no automatic merge |
| M8 expand | selected profiles/adapters, optional portal, cross-language/other DB, agent integrations, lifecycle CI | justified specific need, relevant gates | each version scoped, rollback and review |

A lane M1–4 can advance without waiting for M6–7; B lab preparation may proceed parallel after approval, not require experimental runtime. M0 user review in this turn only; no coding started. Initial static use can be local labeled preview following necessary safety checks; public release gate separate. Time estimates after toolchain validation and real implementation decomposition; no promise of date.

## Acceptance gates
| ID | Gate | Mandatory evidence | Fail action |
|---|---|---|---|
| G01 | config/roles | valid/invalid version/shape, duplicate keys, role absent vs unsupported, deterministic plan | reject invalid or required unsupported |
| G02 | no side effects | plan/inspect/validate/adopt read-only; no exec/install/network; file sentinel checks | fail release |
| G03 | safe apply | fresh target, collision/traversal/case/reserved/link/reparse, stale plan, concurrent writes and interrupted recovery | fail safe, report recovery, no destructive cleanup |
| G04 | profile minimality | selected files/deps only, no empty dummy paths, no Project B runtime/paid service | simplify or block |
| G05 | independent build/export | browser static smoke; TS actual compiler + negative test, native lock/install/build/run after relocation without UD/root, secret sentinel, missing closure fail | block affected profile |
| G06 | governance boundary | metadata/pin drift handling, unsupported promotion/migration and no unauthorized baseline writes; no false production green | block operation/release |
| G07 | DX/platform | help/error/JSON/exit and no-color; Linux & Windows real checks, owner quickstart trial | fix/restrict documented support, no false claims |
| G08 | distribution | chosen license, notices/third-party/license review, pinned dependencies, integrity and install script policy, reproducible instructions, no private material | no public release |
| G09 | contract projection | dialect/subset approval, W04 actual tsc/reference/etc, directional compatibility and public fields, unsupported failure | no production projection |
| G10 | engine promotion | independent lab equivalence, security, reproducible material gain/cost/maintenance and approval/rollback | retain baseline; publish negative report |

## First implementation backlog (ordered)
A-01 approve decisions; A-02 tool/env inventory Node LTS/npm + tsc real availability, Windows test access; A-03 module/CLI skeleton and all-help/exit tests; A-04 strict config schema and safe input parser/path validation; A-05 static fragment + deterministic plan snapshot; A-06 explicit apply/new target/member journal, fault injection; A-07 inspect/validate/status and native discovery; A-08 static independent browser check; A-09 TS template/native lock/actual tsc/run; A-10 safe export and fresh rebuild offline if prerequisites/cache available (otherwise disclose network); A-11 adoption plan against legacy and secret sentinel; A-12 cross-platform and user task, fix/record; A-13 distribution review and tag only after evidence. B-01 lab contract & independent fixtures, B-02 pin/reference and compiled alternative, B-03 candidate design, B-04 conformance, B-05 measure, B-06 review or retain. Portal later from GitHub state, not blocker. No exact dates or release claims.
