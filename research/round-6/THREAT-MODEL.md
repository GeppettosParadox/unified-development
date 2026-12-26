# Threat model and trust boundaries — proposed

## Foundations

NIST SSDF (R6-nist-ssdf) organizes secure development practices throughout the lifecycle. CISA secure by design/default (R6-cisa) supports reducing the security burden on consumers; OWASP ASVS (R6-asvs) provides verifiable requirements for web applications; SAMM (R6-sammm) assesses maturity according to risk. These have different scopes. Adopt useful controls and map evidence, do not assert framework compliance or certification. NIST zero trust (R6-cap) motivates resource-level verification rather than implicit trust based on network location. No mandatory enterprise identity platform for a standalone static webpage.

### Assets and actors

Assets: project source and user files, global contract and policy versions, local configuration, dependency metadata/cache, signing/approval credentials, generated artifacts, build runner/host, databases and backups, telemetry and private research. Actors: owner, developer, collaborator, reviewer, CI identity, adapter/plugin, dependencies, untrusted user, coding agent and external content. A trusted owner can accidentally authorize a harmful action; the repo owner or OS administrator can override local controls. No claim of defense against a fully compromised host. External files, manifests, dependency scripts, generated outputs and model responses are data until explicitly approved for execution.

| Boundary | Threat or failure | First-line controls | Verification |
|---|---|---|---|
| Project manifest → CLI | malformed JSON, path escape, unexpected operations | bounded strict parser, duplicate keys rejected, known schema/profile, relative path subset | malformed/oversize/unsupported and traversal fixtures |
| CLI → filesystem | overwrite, case alias, links, concurrent rename, partial write | exclusive creation, descriptor-relative/no-follow where supported, revalidate, staged writes, recovery | Linux + Windows tests, fault injection, hostile concurrent mutations |
| CLI → process | unintended execution, argument injection, env leaks | explicit executable + argv, no shell interpolation, allowlisted env, timeouts/output budgets | negative tool and capability cases, cancellation |
| Profile/adapter → install | compromised source, scripts, mutable refs | pinned versions, reviewed registry/integrity, explicit install and build permissions | lock verification, offline test, script policy |
| Workspace → generated artifact | secret spill, draft contract leak, missing closure | explicit export allowlist, provenance, artifact inspection, no private paths | sentinel files and artifact unpack/rebuild |
| Browser → API | untrusted data, cross-site requests, oversized inputs | bounded parser, validation, context-specific output encoding, appropriate origin/session policy and TLS | negative HTTP/auth cases, browser tests |
| API → business resource | wrong identity, tenant or object; unauthorized property update | per-operation authorization at resource, default deny, explicit projections, owner/tenant checks | cross-user/tenant tests, no mass assignment |
| Service → data store | injection, constraint violation, privilege escalation | parameterized queries, DB identity scoped to role, DB constraints and transactions | query/integrity/auth checks, dialect tests |
| Draft → published contract | stale plan, forged approval, overwrite, incompatible release | separate reviewer, exact reviewed content/target, immutable version and pins, compatibility gates | revision/expiry/replay tests, external admission |
| CI → release/deploy | hostile fork, over-scoped token, untrusted artifact | isolated unprivileged CI, restricted trusted release job, identity/attestation verification | branch/CI configuration review, provenance tests |
| Agent → tools | manipulated requests, unauthorized network/file operations | untrusted text, strict structured proposal, external deterministic broker, OS isolation | mock broker + future actual sandbox/adversarial trials |
| Telemetry → export | secret/PII leakage, log injection, cardinality | allowlisted stable events, redaction, escaping, quotas and retention | synthetic sentinel scan, bounded log tests |

Threats prioritize likelihood and consequence per profile, not imaginary universal CVSS: P0 destructive workspace mutation, credential disclosure, privileged execution, global contract corruption; P1 unauthorized data access, supply chain tampering, data loss, compromised recovery; P2 excessive costs/logging, policy bypass, availability issues according to deployment. Re-evaluate rather than treating these as fixed rankings.

## Validation is not authorization

A canonical schema is shared authority for structure and selected constraints, not authorization, output encoding, safe SQL or infrastructure policy (R6-input, R6-auth, R6-api, R6-object-auth). Policy decisions and enforcement may be separate but the resource must actually enforce decisions. Prefer explicit request/response operation views rather than one unrestricted storage model. Authentication (identity proof), authorization (action on target), schema parsing/validation, business constraints, storage integrity and telemetry remain separately testable. The front end can provide feedback but cannot protect a server from a client that does not use it. Context-specific output encoding and parameterized queries still matter. CSRF depends on credential/session architecture; CSP is defense-in-depth, not a replacement for encoding; CORS controls browser access, not authentication. SSRF controls are necessary only for server-side fetch capability: deny implicit network, use constrained egress policy, validate destination and redirects at connection time, resolve DNS safely, block sensitive addresses through actual network enforcement, not string matching alone. No arbitrary URL fetching in first CLI.

## Appropriate security by profile

Static web: secure export, no secrets, safe assets and browser policies when served. No server authorization framework if no protected server resources. TS-node CLI: safe file/process/config boundaries and package integrity; no unnecessary web middleware. HTTP/API profile: authentication and resource-level authorization, bounded input/output, TLS at appropriate boundary, isolation, secret injection and data controls. Database profile: dedicated migration identity, review and restore evidence; no DB requirement for static site. Agent-enabled profile: broker, constrained credentials, egress and OS isolation or do not enable untrusted execution. Security invariants cannot be removed for speed. Independent controls can share definitions but not all share one trust root; preserve layered protections against one failing component.

## Security measurement

Track negative and positive cases, false positive/negative rates, unsupported/skips, coverage of required control IDs, incident recovery exercise, time to diagnose and remediation, minimal credentials/actions, attack-surface scope (interfaces; not a subjective number), startup/RSS/latency with controls on at equivalent behavior. Never benchmark disabled authorization against enabled as an equivalent production candidate. Use bounded representative payloads and explicitly test resource budgets. No security performance numbers measured this round.
