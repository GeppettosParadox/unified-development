# M4-H0–H5 engineering handover report (2026-12-31)

**Classification: verified bounded synthetic handover candidate, not a real deployment or autonomous writer.** Owner authorized routine implementation/testing in PRs, not expansion of real security authority. M4 master roadmap and ADRs unchanged. PR #37 merged at `448ee605f19fee9a5b07a19558ed34cf4ad71180`; supplementary H0 roadmap PR #38 merged at `327dd5920685aaed5e67ec5f1ee9e3ed239d7ecd` during implementation; later H1–H5 commits submitted in follow-up PR #39. Code under final handover test `bc736b96b68f4e717d3e24f2161ff2a5b9dff5ce`. Full unchanged CLI regression at `0c4a7d3c58302145869d66d5970efc4ee627cfeb` on Windows; final lab-only receipt tightening separately rerun on exact final source. Linux source for relevant core/lab paths checked against exact GitHub blobs; no core source/dependency or host configuration changes. Previous M4 evidence remains authoritative for public CLI capabilities.

## Gate disposition

| Gate | Acceptance | Evidence and status |
| --- | --- | --- |
| H0 | Reconcile main and preserve master roadmap | Verified PR #37 merged, original master roadmap byte unchanged in PRs #38 and #39 |
| H1 | Independently retained approval prototype | Passed bounded Linux fixture: separate receipt, one-use durable claim, exact operation/version/path/anchors, replay/expiry/tamper and actor separation labels. Actual independently authenticated OS identity/approval store not deployed. |
| H2 | Reviewed append-only local publication prototype | Passed bounded Linux fixture: prior anchor and admitted exact bytes, shared writer/lock, explicit approval; immutable versions; stale, duplicate, extra, invalid, interrupted and contending attempts refuse. No public registry publisher or real publication enabled. |
| H3 | Controlled provider-independent execution | Passed bounded Linux fixture: fixed executable/argv, limited commands/paths, output/time limits, independent anchor, fresh plan+claim; create/register/validate/export. No generic shell, provider integration or security sandbox. |
| H4 | Fresh acceptance, interruption and independent build | Passed targeted candidate and unchanged full core regressions; three precisely marked actual child process deaths; independently built relocated export. Native Windows denies fixture writer; actual Windows governed writes remain disabled. |
| H5 | Reproducible handover packet | This report plus roadmap, per-gate reports, command contract and separate benchmark/approval prerequisites. Pending ordinary PR review; no claim of autonomous Xyla execution. |

[H1 receipt](M4-H1-APPROVAL-FIXTURE-REPORT.md), [H2 receipt](M4-H2-REGISTRY-FIXTURE-REPORT.md), [H3 receipt](M4-H3-CONTROLLED-CLI-REPORT.md). H4 tightened exact descriptor anchor: creation computes digest of reviewed generated descriptor, registration binds reviewed descriptor hash, export binds independent source descriptor SHA. Broker compares result to reviewed descriptor and independently reads target descriptor; export files/exclusions receipt must match reviewed plan. Test-only expected receipt anchor is supplied by trusted controller, not request. No actual security permissions changed.

## H4 executable verification receipts

| Suite | Linux | Native Windows |
| --- | --- | --- |
| CLI compiler typecheck | Pass | Pass |
| Full unchanged CLI `npm test` (196 tests per host) | 163 pass / 33 platform skips / 0 fail (54.79 s) | 150 pass / 46 platform skips / 0 fail (84.62 s, exact predecessor; core unchanged) |
| Independent existing schema/registry lab runner | 51 pass / 0 fail; independent customer oracle exact match; Node portion 85.50 s | Not rerun this increment; historic Windows evidence retained |
| H1–H4 final exact candidate (17 tests per host) | 15 pass / 2 non-Linux-only skips / 0 fail (25.67 s with build) | 3 pass / 14 Linux-only skips / 0 fail (0.47 s) |
| Explicit relocated React project build | `npm ci --ignore-scripts --no-audit --no-fund`, then `npm run build`; dist/index.html exists; original macro moved away | Not run; governed writes are disabled |

Linux Node v24.24.0, locked CLI dependencies previously installed in isolated workspace; native Windows exact checked-out code with locked dependencies in existing test-only temporary clone. No install into host/global configuration. Windows result for full core and first handover sweep from 0c4a7d3, final handover rerun at bc736b9. Earlier targeting: H1 4 pass/1 skip, H1+H2 9 pass/2 skip, H3 3 pass, distinct H4 process-death 3 pass. These are overlapping groups, not additive coverage. Earlier H3 pass did not enable build; H4 explicit build did. No current failures. Linux build is ordinary pinned npm installation; not offline install certification.

Actual process death: isolated child processes emitted checkpoint receipt synchronously then SIGKILL at journal-durable (old authority), registry-staged (old authority plus retained schema/stage), and registry-committed (new authority). All retain lock/journal, deny a fresh plan, and reject replay of consumed receipt even after child death. Fresh synthetic root salvage from retained reviewed bytes for staged interruption proves original bytes/journal preserved until deliberate fixture teardown. Read-only classification of exact old/new demonstrated; unrecognized/tampered or ambiguous state remains manual, refuses operation. Independent prior M4.2 lab additionally exercises old/new/ambiguous classification and real ordered two-process contention; not generalized to hostile races/power loss. Candidate H2 contested attempt denied under shared workspace lock. No automatic unlock, rollback or recovery.

## Reproduce from an authorized isolated checkout

Use Node 24, ordinary locked dependencies, trusted local Linux temp directory, no user projects or secrets. In repository root:

```sh
cd projects/development-ecosystem/cli
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
cd ../../..
node --test lab/conformance/approval-fixture.test.mjs lab/conformance/registry-handover-fixture.test.mjs lab/conformance/cli-broker-fixture.test.mjs lab/conformance/handover-recovery.test.mjs
```

Set `UD_HANDOVER_BUILD=1` for the last command on Linux to explicitly install/build the disposable exported project. This can access the npm registry/cache; skip if no authorized dependency source. For independent schema/registry oracle, use the existing separately provisioned pinned Python lab environment and `python lab/conformance/run_schema_checks.py` (optional, not CLI runtime). The tests mint separate authorities and task roots, use synthetic IDs and clean them at teardown. Native Windows requires Node 24 and a local checkout, same test command without build flag; Linux-only scopes intentionally skip and refusal/decoder tests pass. Real repo paths, credentials, hardware logs and private plan data must not be committed.

### Controller invocation contract

The core's supported operations and stable alpha JSON envelope are documented in [M4 CLI integration readiness](M4-CLI-SCHEMA-INTEGRATION-READINESS.md). Use exact pinned CLI commit and lock, process exit plus JSON format/code, no parsing human diagnostics. H3 exposes only fixture functions, not public command flags or a server:
- `mintTaskRoot()` and `mintAuthority()` from lab modules mint separate disposable Linux task and approval roots. The trusted test controller initializes a synthetic workspace/empty registry explicitly.
- `planRegistryFixture(scope, priorDigest, id, version, schemaBytes)` produces a deterministic read-only publication plan. Trusted reviewer calls `reviewFixture(authority, scope, plan, {requester, reviewer})`; controller retains returned receipt reference/hash separately. `applyRegistryFixture` requires prior digest, reviewed plan and synthetic reviewer receipt, claims it once and writes only in minted task scope.
- `inspectFixture(scope, request, anchors)` supports capabilities, schema-admit/schema-validate, registry-check, contract-check and contract-validate. Project location is managed/exported; input filenames confined to inputs/ and inspected for links. Trusted controller, not requester, supplies approved registry/project anchors.
- `planFixture(scope, request, anchors)` supports governed create/register/export. Plan is read-only. Trusted reviewer selects exact plan version/digest. `executeFixture(scope, request, anchors, authority, requester, approval, reviewedDigest)` recomputes plan, checks approved receipt, consumes once, invokes reviewed CLI apply and verifies result. No shell, arbitrary flags or automatic retries.
- Request examples: `{operation:'create',projectId:'site',profile:'react-ts',pins:'pins.json'}`, `{operation:'contract-validate',location:'managed',projectId:'site',contractId:'customer',data:'good.json'}`, `{operation:'export',projectId:'site',destination:'copy'}`. These are fixtures, not a promised production API. Allowlist is exact; anchors passed separately. See test files for complete runnable examples, including wrong requests and actual crash outcomes.

If a plan/receipt fails, an approval is stale or a lock exists, stop the operation, preserve evidence, request new independent review as applicable. If timeout, nonzero or IO uncertainty after claim, never retry same receipt; inspect state manually. No agent-generated plan/receipt should be treated as permission. Keep approved anchors outside mutable root; SHA-256 integrity is not authentication. Actor labels are test identities, clock is local and untrusted against adversarial time/rollback; exclusive file/dir fsync is not power-loss certification. A same-UID hostile process can bypass fixture permissions/functions. Real deployment requires distinct independently controlled reviewer/runner identities, protected authority storage, OS sandbox/network/action allowlist, resource limits, credential scoping, review policy, and explicit owner approval. Do not deploy the fixture as a service or let an AI appoint itself reviewer. No live registry mutations, public publisher, auto-migrations, automatic recovery, public Windows/macOS writes or real repository creation enabled.

## Xyla handover prerequisites (separate infrastructure project)

No actual Xyla installation, integration, model benchmark or local agent performance measured here. Continue Xyla infrastructure independently. Before giving it this repository write responsibility, run controlled benchmark against disposable repositories with fixed starting source and independent tests. Compare ChatGPT baseline, one local agent, two agents, four if GPU/VRAM limits permit, and hybrid. Use identical task briefs/acceptance criteria/time limit; separate installation/setup and queue time from active work; test repeated trials, record hardware/model version, context, agent concurrency, seeds/settings where applicable. Measure verified tasks/hour, time to accepted result, failures/test pass, interventions/retries, GPU/VRAM/RAM/CPU and contention. Do not equate tokens/sec to accepted engineering output. Store raw hardware/private telemetry locally; publish sanitized summaries, script and fixtures in independently identified Xyla repo. Record links/results here, not duplicate authorities.

Then rehearse a supervised routine PR in a disposable checkout, without access to main, user projects, published authority or production. Owner reviews benchmark and approves real identity/sandbox/approval policy before expanding permissions. Actual persistent authority deployment and real contract publishing remain consequential decisions, not implicit permission from this lab. Resume normal Unified Development master roadmap after supervised handover review, with all original Project A/B, Windows owner trial, compatibility, release and experimental research gates still intact.

## Effort and status

Preliminary combined estimate 105–210 minutes for bounded H1–H5 sequence, not guarantee. Observed wall-clock receipts span 17:54:45 UTC (H1 first checks) through approximately 18:03 UTC (final native guard receipts), about 8–9 minutes of observed interval **not total engineering time**: reconciliation/implementation began before first timestamp and report publication continued afterward. No separately instrumented full per-stage durations; measured test runner durations recorded above and in each gate report; concurrency/overlap prevents summing them as total time. All implementation increments are committed in PR #39; normal review/merge pending. H0 PR #38 already merged. No work lost from the mid-session merge. No material owner input needed to run remaining isolated verification; real execution authority requires a later explicit security decision after Xyla benchmark. No code task running unattended after this handoff.
