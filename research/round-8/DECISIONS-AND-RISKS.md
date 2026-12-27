# Decision and risk register

No accepted ADR changed. Approval of research PR means document incorporation, not approval of the candidate mechanisms. Constitution and existing ADRs remain in force. Owner may approve recommendations as a set or modify selectively; record approved choices in separate ADR update before implementation. The following choices are recommendations, not imposed decisions.

| ID | Recommendation | Alternatives and trade-off | Decision / reopen |
|---|---|---|---|
| D01 | Optional local CLI + native data plane + independent lab | mandatory framework/hosted platform has integration benefits but costs/lock-in | agrees with ADR-0001/3/6/20; reaffirm |
| D02 | Workspace.json, explicit membership, project.json roles; native conventions | auto discovery less metadata but ambiguous; exact layout brittle | proposed ADR-0017; approve names/membership/recovery or revise |
| D03 | Two separate profiles static-web and typescript-node | full React/API stack useful but larger upfront; single profile small but poor typed utility | proposed ADR-0019 refinement; approve |
| D04 | Node LTS/TypeScript CLI, npm first, native tsc, pin versions after availability verification | pnpm familiar with workspace/export strengths; runtime stripping not checker; alternative CLI language possible | proposed, user preference npm vs pnpm especially relevant |
| D05 | Strict versioned JSON descriptors, bounded parser, role map; no custom DSL | YAML friendly but parser/semantics different; convention-only simpler but absent explicit identity | proposed; formal schema and parser selection |
| D06 | For new create/apply exact plan identity, no overwrite, membership journal | interactive confirmation simpler; invisible replan dangerous | proposed safety mechanism; test cross-platform before release |
| D07 | Contract registry JSON + immutable versions, optional local single file | one giant root file simple for tiny ecosystem; partitioning reduces conflicts but refs require closure | agreed logical authority, proposed serialization/storage |
| D08 | JSON Schema 2020-12 restricted projection subset, existing validator-first | JTD simpler, Zod/TypeBox TS-centric, protobuf different wire semantics | ADR-0016 proposed; approve subset/semantics not full implementation |
| D09 | Lifecycle metadata only initial; real promotion/CI later, DB proposal review separate | full implementation more useful but dangerous without verified checks | agreed maturity/review principles, proposed scope |
| D10 | Reference + optimized existing + original candidate independent lab | only compare library vs toy custom unfair; include native-only DX baseline | ADR-0018 proposed operational mechanism |
| D11 | No required paid service, software distribution license chosen before public release | permissive license (MIT/Apache-2.0 candidates) vs copyleft goals; third-party terms still apply | accessibility agreed, actual license needs owner decision and review; no licensing claim |
| D12 | CLI name ud provisional, JSON output format v1, exit 0/1/2/3 | rename before public distribution if collision or preference; machine output stable contract | proposed; check tool availability/name conflicts |
| D13 | GitHub PRs/state/derived dashboard later | separate project manager unnecessary | agreed GitHub, portal design/publication separately approved |
| D14 | Real agent workflows optional, no agent runtime or plugins initially | powerful but high trust/integration cost | proposed scope, reopen with workload and sandbox proof |

## Risk register (qualitative, not measured probabilities)
| Risk | Severity if realized / indicator | Mitigation / test | Responsible role |
|---|---|---|---|
| R01 universal abstraction loses native semantics | high, unsupported features silently treated compatible | adapter capability matrix, fail closed; W04/05 | profile/contract maintainer |
| R02 project A scope creep | high, no independent build despite research | M1–4 scope freeze, defer novel engine; review new requirement | owner |
| R03 hidden coupling to macro/UD | high, relocation fails | clean source build/export G05; no root imports | A maintainer |
| R04 unsafe write/secret spill | critical, target collision or sensitive file included | G02/G03/G05 sentinels, scoped recovery and path checks | security/release reviewer |
| R05 schema source incorrectly universal | high, static/validation/DB mismatch | operation views, native constraints, directional compatibility, unsupported failure | contract maintainer |
| R06 premature engine adoption / biased benchmark | high, faster toy not equivalent | G10 independent gates, existing optimized ref, all failures/variance | lab reviewer |
| R07 duplicated config/role metadata drift | medium, native change contradicts stale map | explicit authority, generation/provenance, native baseline comparison W03 | A maintainer |
| R08 privilege or false production status | critical, mode treated as auth | separate environment/maturity/action and enforcement, G06 | security reviewer |
| R09 supply chain/scripts/licensing | high, compromised artifacts/unlicensed copy | source provenance, explicit installs, actual license/notice review G08 | release reviewer |
| R10 tooling inaccessible | high, mandatory cloud/payment or host incompatibility | local path and explicit prerequisites; Windows/Linux G07 | owner + A maintainer |
| R11 key-person maintenance | medium/high, new engine requires perpetual maintenance | keep native path, document trade-offs, community after license | owner |
| R12 premature abstraction complexity | high, wrapper more effort than native | A/B native comparisons, remove unused layers, usability pilot W08 | owner/lab |
| R13 false independent review | high, self-review mislabeled | explicit solo approval limitations, independent tests, external review when available | owner |
| R14 AI guidance used as enforcement | critical, prompt bypass | read-only metadata only; no untrusted execution, later actual broker/sandbox | security reviewer |
| R15 source count mistaken for proof | medium, unsupported claims | index overlap audit, evidence levels and limitations | research reviewer |

## Decisions requested first (minimal owner review)
1. Approve candidate topology and two first profiles; keep native naming and independent build.
2. Approve initial TypeScript/Node CLI and choose npm or pnpm for first profile (recommend npm minimal conventional path; existing pnpm preference acceptable).
3. Approve v0.1 boundary: safe scaffold, inspect/adopt plan, status/validate, source export; lifecycle metadata only, no production claims.
4. Approve saved/reviewed plan and explicit member list safety scope; technical details tested before release.
5. Confirm contract/lab direction for next milestone (JSON Schema restricted subset, existing optimized reference then experimental). No need implement first release.
6. Discuss project license before public distribution (not a constraint on private local development). Owner may choose to defer actual license decision until distribution stage; preserve existing repo status.

No new decisions final. Reopen if owner preferences or actual evidence invalidate recommendations. Open issues include toolchain availability, path races/Windows reparse tests, actual native lock/relocation, conformance, data compatibility, actual local model/user trials, real licensing and security review. Do not label blockers closed.
