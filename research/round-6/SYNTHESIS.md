# Round 6 synthesis and release gate proposal

57 documentary references (295 cumulative indexed entries including overlap), three local fixture scripts, 56 named checks matching expected outcomes, supplementary preservation assertions. No security certification, actual deployed sandbox, network testing, actual user secrets, production DB, branch protection changes, full license/security audit or approved new ADR.

## Findings and optimization opportunities

1. A single logical policy definition may reduce duplicate configuration, but actual enforcement stays at filesystem, process, service and database boundary. Separation of decision and enforcement reduces coupling, not required defenses.
2. Secure-by-default profile composition: install security features relevant to activated capabilities; static projects need no obligatory web auth or database stack. Every profile preserves baseline safe file/config behavior. Prototype freedom is contract maturity, not elevated access.
3. A plan digest and reviewed scope reduce accidental drift but do not prove human authorization; trust identity, target, expiry/replay and current state at enforcement. Linux descriptor-relative writes reduce static path risk but not a general race-proof sandbox.
4. Dependency scripts, plugins, codegen and build tools are executable; no automatic execution on inspection. Use native tools through explicit adapters; no mandatory package scans online or cloud CI. Keep evidence status explicit.
5. Signature + expected trusted identity + content integrity + version/freshness + provenance are different checks. The local signature fixture shows a valid old signature remains valid; version policy must separately deny stale release. Reuse established tools; do not reinvent cryptography.
6. Schema approval is separate from irreversible data operation. Explicit reviewed migration scope, dialect preconditions, staged evolution and verified recovery. SQLite simulation validates narrow transaction behavior, not production.
7. AI guidance does not replace capability enforcement. A deterministic broker validates actual authorization; OS/resource isolation required for untrusted execution. No real agent tested.
8. Record security overhead as protective complexity; measure candidate against security-equivalent baseline, not with disabled safeguards. No new performance tests in this round.

## Prioritized gates for Project A v0.1 (proposal)

| Gate | Initial requirement | Current evidence / gap |
|---|---|---|
| G1 safe plan/inspect | no write/exec/install/network, strict manifest | strict parser fixture, actual CLI unimplemented |
| G2 safe apply | exclusive writes and protected target, collision/path/link rejection | Linux static fixture, need real Windows/reparse and concurrent/fault tests |
| G3 role and authority | explicit supported roles/operation + revision, no unapproved contract mutation | mocked approval checks; persistent review/CI not built |
| G4 independent build/export | explicit allowlist, no credentials, pinned native dependencies, actual compiler and clean relocation | earlier Round 3/4 narrow demos; native tsc, secret sentinel & packaging gaps |
| G5 migration/agent scope | no real DB mutation or untrusted execution in MVP, clear unsupported | design only, separate fixture not integration |
| G6 distribution | exact version/license/notice/dependency review, install scripts policy, verified artifact and documented support | research only, no production release |
| G7 usability | developer sees what action will do and why refused, tests for recovery | Round 7 research pending |

Next: review Project A v0.1 specification and security acceptance proposal; proceed with narrow static/TS scaffolder with native tools, no experimental runtime. Round 7 human and agent developer experience, Round 8 synthesis can run in parallel with implementation after profile approval. Not every future security mechanism prerequisite for local scaffold; features not implemented remain unavailable or reported unsupported. No new mandatory tool choice.
