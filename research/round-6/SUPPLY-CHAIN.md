# Supply chain, provenance and secrets

## Separate the questions

Manifest says intended dependency; lockfile says resolution; installed graph and SBOM say inventory; vulnerability advisory says known potential issue; VEX expresses applicability assessment; package checksum detects content change relative to trusted expectation; signature binds exact content to a verified key/identity; attestation describes build origin under a trust policy; reproducible build compares outputs. None independently proves safety, runtime reachability, authorization or license compatibility. Pin versions and full artifact hashes as appropriate, verify expected registry/source + identity. Allow reviewed update channels; stale signed releases can remain dangerous. No automatic remote update or custom updater in first CLI (R6-slsa, R6-slsa-levels, R6-sigstore, R6-tuf, R6-cyclone, R6-rfc).

| Method/tool | Strength | Blind spots/costs | Proposed use |
|---|---|---|---|
| npm ci with reviewed lock and scripts policy (R6-npm) | reproducible resolution from lock, refuses mismatches | scripts disabled may break legitimate native builds; explicit run still executes | native adapter, explicit install only |
| pnpm build approvals (R6-pnpm, 11.x docs) | narrow approval of dependency builds | version-specific behavior, not host sandbox | evaluate exact version later; no blanket approval |
| OSV-Scanner / Dependency-Check (R6-osv/R6-sca) | known vulnerability signals from inventory | data freshness, ecosystem coverage, false positives/negatives; not malicious code detector | optional check, report unknown/offline/stale DB, no auto upgrades |
| OpenSSF Scorecard (R6-scorecard) | repository hygiene/risk indicators | practices not guarantee, hosted repo/permissions context | dependency review input, not sole gate |
| CycloneDX VEX (R6-cyclone) | product-specific vulnerability disposition | needs evidence, review and expiry, not blanket ignore | triage rationale |
| Sigstore/Cosign (R6-sigstore) | signed artifacts and identity/bundle verification | trust roots, identity policy, freshness and network/offline bundle requirements | existing tool before custom signing |
| SLSA (R6-slsa) | source/build assurance taxonomy | self-reported data not verified trusted build, levels require controls | provenance design reference; no claimed level |
| TUF (R6-tuf) | update threat model and freshness/rollback protections | keys/thresholds/metadata lifecycle operational cost | study for future updater, not mandatory for local use |
| SPDX (R6-license) | standard license identifiers/expressions | inventory not legal clearance; inspect exact package license and notice | separate license gate before distribution |
| Gitleaks/GitHub secret scanning (R6-gitleaks/R6-secret-scope) | detects known patterns | incomplete patterns, false positives, hosted feature availability | optional local scanner + review; no dependency on paid service |

## Lifecycle and CI

- Use reviewed package profiles with exact native lock; no implicit registry traffic, package install, script execution, network fetch, or plugin activation on init/inspect/plan. Explicit install may require connectivity; offline cached install if available. Treat build tooling as executable code, including dev dependencies.
- Registry trust and integrity from reviewed source; don't trust unreviewed lock changes. Verify selected artifact includes only necessary capabilities, not merely fewer direct deps. Record SBOM, hashes, toolchain, build inputs, exceptions and scanner database age. No mandatory cloud APIs, subscriptions or hosted CI.
- Separate unprivileged fork/PR checks from privileged release; do not run contributor-controlled code using release secrets. Pin third-party actions to inspected commit SHAs, use least-privilege tokens, avoid shell interpolation of untrusted event fields, verify trust of artifacts crossing jobs. OIDC may reduce long-lived hosted credentials where supported but no mandatory cloud deployment (R6-github/R6-oidc). Do not change existing repository protections or workflows without approval; availability varies by plan.
- Release review: independent artifact rebuild/inspection, vulnerability triage, license/notices review, checksums, optional signed provenance, expected identity and policy verification, exact intended release, release logs and rollback strategy. A rollback must be explicitly authorized and within known-safe policy; not automatic installation of stale versions. No license selected by this research.

## Secret handling

Separate public contract from private config and secret references. Workspace metadata can declare credential role/required variable name, never literal credentials. Resolve secrets at runtime from user/OS-managed stores or platform-specific native secret mechanisms; choose minimal privileges, rotate/revoke, separate environments, no copying all environment variables into agents or subprocesses. Keep .env.example placeholder-only; Git ignore is prevention for untracked files, not removal from history (R6-gitignore). Prefer allowlist export and redact structured events before writing; don't assume regex catches all tokens, encoded data or logs. Audit event ID, actor ID, effect, target role, decision and safe reason; no raw request, token, password, private paths or sensitive build output. If credential exposed, revoke/rotate first, assess use, remediate history/published artifacts under separate review. Do not test with real secrets.

## Local provenance demonstration

OpenSSL generated disposable test keys and signed exact fixture manifest bytes. Verified trusted key, rejected changed manifest and wrong key; separately compared digest of synthetic artifact. A legitimately signed old revision was still cryptographically valid; separate minimum revision predicate rejected it. This is not integrated signature/attestation/update enforcement, persistent trust state or canonical JSON implementation. No private test keys retained. No network scans or actual dependency license audit.
