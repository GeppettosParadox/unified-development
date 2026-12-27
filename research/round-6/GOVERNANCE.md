# Governance and capability policy — proposal

## Layers, authority and precedence

1. **Invariants**: no unauthorized file overwrite or privilege escalation, no unapproved published contract mutation, no automatic migration, no secret publication, no untrusted code execution by inspection. A preference or prototype does not waive them.
2. **Approved policy**: workspace/profile versioned requirements (e.g. pinned contract, native tooling, test gates, naming, acceptable dependency source). Scoped exceptions only when permitted, with reviewer, reason, exact scope, expiry and mitigation. A safety invariant cannot be bypassed by a waiver.
3. **Conventions**: defaults and diagnostics, configurable role mappings, valid technology/business reasons. Existing adoption reports first; no destructive normalization.
4. **Preferences**: local formatting, editor, optional technologies, optional visual tools; no unnecessary policy ceremony.

Default deny for sensitive actions, explicit scope. Approved policy can restrict, not silently expand OS permissions, user intent or resource authority. Resolve conflicts explicitly. Policy version and decision reason recorded; uncertainty/unsupported enforcement must block sensitive operation, not imply compliance. Absence of optional tools may be acceptable for inspection but not for an action whose gate requires them. Local mode is not deployment permission.

| Mode | Contract work | Workspace actions | Operations that stay separate |
|---|---|---|---|
| Prototype | exploratory local schemas, read-only approved baseline | safe create/plan, disposable experiments | real credentials, publication, database changes, untrusted execution |
| Draft | candidate contract + explicit base, compare and test | approved plan/apply on scoped workspace | promotion, migration, deploy each require distinct action and approval |
| Approved/production contract | pinned immutable version; consumers can build locally | ordinary implementation and safe read-only checks | live deploy and data changes governed by external CI/resource controls |

### Policy interface, not a universal security engine

Suggested decision request: trusted principal/session, action, resource ID + resolved scope, workspace/profile, policy version, contract revision, environment, requested capabilities, evidence/plan digest. Result: allow/deny/require-review, code, reason, missing evidence, valid scope and expiry. Identity and target derived by enforcement boundary, never trusted from untrusted payload. Audit uses safe identifiers only. Policy decision point (PDP) can be local/in-process; enforcement point (PEP) is responsible for actual effect and revalidation. Avoid mandatory central service and fallback allow on policy error. For a single-owner CLI use small declarative manifest validation + explicit plan/apply; for complex runtime access use established policy engine or native framework, not the CLI as runtime authority.

| Approach | Strength | Limitation | Recommendation |
|---|---|---|---|
| Native code + strict typed configuration | low dependency, offline, narrow explicit behavior | ad hoc rules can drift, not general RBAC/ABAC | initial CLI invariants only |
| OPA/Rego (R6-opa/R6-rego) | independent policy evaluation and policy tests | separate language/runtime; input and enforcement trust still critical | candidate adapter for larger deployments |
| Cedar (R6-cedar) | identity/action/resource policy model | must integrate trustworthy entity data and resource enforcement | evaluate only if runtime authorization profile needs it |
| Git protections/CODEOWNERS (R6-branch) | independent review and protected ref controls | plan availability, administrator bypass and review quality vary | optional hosted control; also local review procedures |
| OS access controls | actual filesystem/network/process restrictions | platform-specific, not semantic awareness | independent lower-level enforcement |

No new policy language required for v0.1. Don't build a custom generic authorization engine without equivalent safety evidence.

## Plan / review / apply contract

Plan is read-only: list exact operation, relative targets, native commands as executable + argv (not shell strings), content/artifact hashes, source and current target state, scope, capabilities, policy/profile revision, actor, expected effect, warnings and rollback/recovery. Keep absolute private paths and raw contents out of published log. Approval binds exact plan digest, trusted actor/reviewer, workspace/target, environment, permitted actions, expiry and single-use operation ID. Approval for contract publication does not approve database execution or deployment. For solo owner review may be explicit interactive confirmation if no second reviewer is possible; record that limitation, never fake independent review. Automated tests cannot provide human consent.

Apply: resolve actual target with trusted identity, inspect state again, refuse stale/changed plans, enforce resources independently, reserve replay ID atomically, use exclusive writes / transaction / safe staging as applicable, record completion/failure and preserve recovery state; no fallback broadening privileges. Review failures are distinct from execution failure; retry requires a defined idempotence/approval policy. A digest from user input is not trusted approval. Persistent, atomic approvals and signed provenance require separate design. Artifact signed by approved identity still must meet version policy.

## Diagnostics

Stable codes suggested: PATH_UNSUPPORTED, COLLISION, CAPABILITY_DENIED, PLAN_CHANGED, REVIEW_REQUIRED, APPROVAL_EXPIRED, APPROVAL_REPLAYED, STALE_BASE, CONTRACT_UNAPPROVED, MIGRATION_REVIEW_REQUIRED, INTEGRITY_MISMATCH, TRUST_UNKNOWN, UNSUPPORTED_ENFORCEMENT. Human-readable next action without raw secret or private path. Machine status reason separate from maturity. Plan/apply output distinguishes what was inspected, checked, skipped and not supported. No new accepted ADR; approval required for formal mechanism.
