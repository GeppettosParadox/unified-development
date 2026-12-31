# Architecture decision register

Status: foundation draft capturing conversation agreements. Technical mechanisms below remain proposals unless specifically listed as agreed.

| ID | Status | Decision | Rationale |
| --- | --- | --- | --- |
| ADR-0001 | Agreed | Optional, opinionated tool ecosystem | Standardized defaults without mandatory runtime lock-in |
| ADR-0002 | Agreed | Canonical naming and roles for generated projects; configurable mappings for existing ones | Predictability without forcing framework-dependent files to move |
| ADR-0003 | Agreed | Managed and independently buildable projects | Personal workspace, companies and client handoffs |
| ADR-0004 | Agreed | Use established tools through adapters; actively investigate consolidation | Avoid needless reinvention without forbidding better solutions |
| ADR-0005 | Agreed | Support new and existing projects; non-destructive adoption | Lower adoption friction |
| ADR-0006 | Agreed | Project A and Project B are separate but complementary | Stable tooling must survive experimental failures |
| ADR-0007 | Agreed | Compare controlled reference builds and experimental variants | Reproducible evidence rather than speculation |
| ADR-0008 | Agreed | Necessity-driven flexibility; flag redundant responsibilities | Extensions should address an identifiable gap |
| ADR-0009 | Agreed | Canonical JSON-based logical contract authority; published versions pinned | Shared truth across multiple technologies |
| ADR-0010 | Agreed | Prototype/draft/production maturity, protected approved baselines | Exploration must not damage production |
| ADR-0011 | Agreed | Database migration proposals explicitly reviewed before application | Separate schema approval from database execution |
| ADR-0012 | Agreed | Versioned progressive adoption backed by technical reports | Standards continually refine without destabilizing existing builds |
| ADR-0013 | Agreed | Inspectable, modular, independently verified components | Contributors can compare or replace modules |
| ADR-0014 | Agreed | GitHub source of truth; lightweight visual portal | Minimize redundant project tracking |
| ADR-0015 | Agreed | Personal-first implementation; open development where safe | Real usage drives validation |
| ADR-0016 | Agreed — bounded development baseline (2026-12-31) | JSON Schema Draft 2020-12 bounded extended profile; exact numeric tokens, local acyclic references, bounded resources and interoperability restrictions. | Adopt local established validator with independent evidence; not full dialect/production admission. |
| ADR-0017 | Proposed | Explicit project manifest with role mappings and selected capabilities | Validate against existing tooling during research |
| ADR-0018 | Proposed | Research harness with isolated implementation variants | Define contract, fixtures, measurements and gates |
| ADR-0019 | Proposed | Reference app: static site, then small typed full-stack retrieval flow | Start small and establish functional comparability |

| ADR-0020 | Agreed | Free-to-use, personal-first, local-first core; no mandatory paid services or proprietary hosted dependencies | Accessible to individuals and potential community users; commercial comparisons are research, not procurement decisions |

| ADR-0021 | Agreed | Lossless decimal-string directory identities in all public CLI mutation plans; staged version retirement and fresh review | Native NTFS evidence showed unsafe numeric identity values; canonical operation-specific versions prevent precision loss and stale approval reuse |

### ADR-0021 implementation boundary (2026-12-29)

Owner approved promoting the experimental format to the central public CLI plan format. Init/create/register v3 and export v2 replace numeric v2/v1 respectively; prior plans are never applicable under the new CLI. Explicit version diagnostics and rejection-only predecessor digest recognition support transition; older or changed approvals require regeneration and review. Keep public write gating independent of version admission, with Windows/macOS still blocked. No project/workspace descriptor schema, recovery journal version, JSON result envelope, generated project or dependency change. See [verification and trade-offs](implementation/M3-PLAN-VERSIONING-REPORT.md). This approval does not extend to Windows writer enablement or production release.

| ADR-0022 | Agreed — experimental scope only | Prototype a Windows-only read-only native-preflight bridge using installed PowerShell and native handle metadata; keep public Windows writes disabled | M3.6 showed Node exact fixture IDs matched native IDs, but Node statfs and lstat did not establish the required native type/tag/case-policy facts |

### ADR-0022 experimental boundary (2026-12-29)

Owner approved the isolated prototype, not a mandatory runtime dependency or public writer. The bridge uses bounded JSON over stdin, fixed script/executable arguments, native attribute handles and exact decimal identity comparisons; no configuration, ACL, volume, mount, execution-policy or installed-package changes. Prototype only in self-minted Windows writer fixtures with explicit opt-in; Linux/public CLI and default candidate path remain independent of PowerShell. Native queries qualify the proposed narrow fixed NTFS/no-reparse/case-insensitive cooperative boundary at preflight and selected commit checks, not hostile-path sandboxing or durability certification. A runtime adoption/performance choice and Windows public writer enablement remain separate decisions. See [prototype report](implementation/M3-WINDOWS-NATIVE-PREFLIGHT-REPORT.md).

### ADR-0022 follow-up experimental test authorization (2026-12-29)

Owner separately approved temporary directory-level ACL and case-mode experiments on self-minted disposable Windows fixtures only (M3.10). This limited authorization does not supersede the native bridge read-only boundary, permit elevation or global configuration/volume/mount changes, or authorize public Windows writes or runtime adoption. See [permission/case evidence](implementation/M3-WINDOWS-NATIVE-PERMISSION-CASE-REPORT.md).

| ADR-0023 | Agreed — internal selected-root pilot only | Add a distinct opt-in Windows writer admission path for an explicitly selected empty disposable fixed local NTFS directory; keep the existing self-minted fixture and public Windows write guard | Broaden experimental evidence responsibly without accepting arbitrary workspace writes |

### ADR-0023 boundary (2026-12-29)

Owner approved option B of the [admission proposal](implementation/M3-WINDOWS-WRITER-ADMISSION-PROPOSAL.md). The internal synchronous API requires an exact absolute local path with a deliberately recognizable `ud-win-pilot-<lowercase token>` basename and explicit acknowledgment `empty-disposable-local-ntfs`. Native fixed NTFS and ancestor/type/case/reparse/identity checks precede Node directory inspection; exact root identity is pinned and output is retained. Reuse the established reviewed-plan writer, operation-level native preflight and conservative recovery; do not expose the raw writer via the pilot facade or enable a CLI flag. Do not admit occupied roots, automatically clean or reopen selected roots, or alter ACLs, storage, host settings or existing projects. Owner acceptance, physical alternate storage testing, mandatory runtime adoption, public Windows writes, schema semantics, and release decisions are separate. Cooperative scope only; not a hostile-concurrency security boundary or power-loss certification.

| ADR-0024 | Agreed — delivery priority only | Accept bounded M3 experimental filesystem evidence (M3.14 Option A), preserve the Linux-only public writer and proceed to canonical schema architecture | Avoid indefinite filesystem scope expansion while retaining explicit unsupported classes and separate public-write approval |

### ADR-0024 boundary (2026-12-30)

Owner selected Option A of the [M3.14 acceptance decision packet](implementation/M3-WINDOWS-ACCEPTANCE-REVIEW.md). The Windows writer remains internal and experimental under ADR-0022/0023; no public writable occupied-workspace contract, runtime helper adoption, unsupported storage verification, macOS support or production readiness is implied. Owner-observed trial remains unperformed/pending, not waived or counted as automated evidence. Canonical schema milestone may proceed independently. ADR-0016/0017 remain proposed; this choice does not approve a dialect, subset, schema layout, package dependency, or contract lifecycle policy.

| ADR-0025 | Agreed — verification and publication principle | Automate local Linux/Windows schema and registry checks; require explicit reviewed publication, protect approved baselines, keep registry local-first | Cross-platform parity and immutable authority without mandatory hosted services or automatic publication |

### ADR-0025 boundary (2026-12-30)

Owner agreed to incorporate the two M4.2 refinements following review: automated Windows schema validation and automated registry publication checks. Verification is repeatable and independent of hosted services; publication requires review and prior authority verification. No automatic publish, public Windows write enablement, mandatory Python runtime, hosted registry, database, or new dependency requirement. Exact candidate layout, version/compatibility policy, hash/pin representation and runtime adoption remain proposals; use the existing extended schema lab profile for verification while ADR-0016 remains proposed. See [M4.2 registry model and parity evidence](implementation/M4-CONTRACT-REGISTRY-PROPOSAL.md).

| ADR-0026 | Agreed — authority and pin policy; gated development CLI materialization | Macro workspace sole publishing authority for managed contracts; each micro project explicitly pins one immutable contract ID/version/SHA-256 and retains exact local bytes. Review upgrades; no implicit latest, compatibility inference, overlays, schema migration or ambiguous recovery. | Preserve shared logical authority without requiring macro workspace at runtime. |

### ADR-0026 boundary (2026-12-30)

Owner approved the recommended minimal architecture after the M4.2 process-exit and contention report. The existing Draft 2020-12 bounded extended lab profile is the working development candidate; ADR-0016 remains proposed for runtime adoption (exact dialect profile, validator adapter, instance/decimal policy not inferred from approval of authority topology). Use the existing manifest v1 reserved `contractPins` list for the opt-in read-only check only; one pin per contract ID, exact bounded version and lowercase hash. Minimal path convention: `<workspace>/contract-registry/registry.json` and `<workspace>/contract-registry/contracts/<id>/<version>/schema.json`, project-local `contracts/<id>/<version>/schema.json`. Explicit workspace selection and declared membership are required for macro checks; standalone checks read only local pins and do not discover parent workspaces or publish. No new manifest or public mutation plan version, no automatic pin attach/upgrade/materialization, no enabled pin-aware registration/export yet. Existing commands reject nonempty pins until their gated integration. Compatibility is not established by version numbers; a new version needs separate review and consumer adoption, not a rewrite. Hashes establish byte integrity relative to trusted pins, not authentication or schema admission. Recovery remains manual and separate; no public Windows writes or mandatory runtime Python. See [M4.3 read-only contract pin evidence](implementation/M4-CONTRACT-PIN-RESOLUTION-REPORT.md).

### ADR-0016 / ADR-0026 implementation boundary (2026-12-31)

Owner explicitly approved the M4 bounded extended profile for development and evaluation/integration of an established local Node validator. The prior proposed/read-only boundaries above are historical; the current opt-in development CLI uses Ajv 8.21.0 (MIT; exact npm lock), Draft 2020-12, no network, coercion, defaults, property removal or custom validation engine. The policy/lexical guard preserves safe integer tokens, decimal-string identifiers, closed object schemas, bounded arrays, acyclic local definitions and resource restrictions. Known Ajv interoperability disparity for an explicit `__proto__` schema property is refused rather than misvalidated; this is an adapter admission limitation, not a claim of complete canonical dialect support.

Governed create/register bind the reviewed registry index SHA-256 and exact version pins; export binds a separately retained project descriptor SHA-256. Full registry closure and schema admission, project-local exact bytes and staged membership verification retain existing filesystem/recovery boundaries. Current plan versions are init/export 3, create/register 4; descriptor and journal versions unchanged. Older plans must be regenerated. Trust anchors originate independently of mutable inputs and must be retained by the approving caller; hashes are not signatures, a registry anchor alone does not approve a project's specific selection, and no automatic approval/publication/upgrade/compatibility inference is introduced. Instance validation requires the project digest; managed verification additionally uses explicit workspace and registry digest. Public Windows/macOS writes and automated recovery remain disabled. No Xyla-specific dependency or Project B runtime.

See [M4 CLI integration readiness](implementation/M4-CLI-SCHEMA-INTEGRATION-READINESS.md).

## Decision rules

New architecture choices should document problem, context, alternatives, trade-offs, evidence, status and consequences. The narrow MVP may omit deferred features without rejecting the vision.


## Post-research implementation direction (owner agreed)

See [reconciliation](implementation/RECONCILIATION.md). React/TypeScript/Node/npm; synthetic customer reference; SQLite initially and PostgreSQL later; standalone modular npm toolkit plus optional Project A workspace CLI. Project B's first useful toolkit focuses on data contracts, validation, type projection and typed communication; server state and compiler alternatives are later experiments. These selection decisions are recorded here without changing the original ADR identifiers/statuses (detailed schema, descriptor, harness and reference mechanisms remain proposed). Individual package versions, release license and promotion require separate verification/approval.
