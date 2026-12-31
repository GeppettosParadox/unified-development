# M4.2 — local contract registry review prototype

2026-12-30 Pacific. Preliminary M4.2.1–M4.2.4 model, not production registry or CLI publication. Based on M4.1 PR #33 head d5cb87098f11d30ddbf344e04bbd25fa9e8dd54d. Owner approved automated Linux/Windows parity and automated verification of registry publication with explicit review, protected baselines and local-first storage. Exact candidate format remains subject to review. ADR-0016 dialect/subset remains proposed for adoption; the extended lab profile is the working experimental input.

## Scope and alternatives

Use a local versioned directory structure rather than hosted registry or database, reuse the current schema admission and established validator. Do not introduce a second filesystem mutation subsystem. This executable experiment handles **byte snapshots in memory**; it derives a reversible directory layout and publication plans and verifies immutable entries relative to a trusted prior snapshot. No actual registry files, publication, workspace membership, CLI flags, schema migrations, or Windows public writes.

Proposed minimal layout (relative to explicitly chosen registry root):

```text
registry.json
contracts/
  customer/
    1.0.0/
      schema.json
    1.0.1/
      schema.json
  order/
    1.0.0/
      schema.json
```

Location of the registry root within the future macro workspace, ownership governance, export of pinned local snapshots and actual writer admission are separate M4.2/M4.3 decisions. Projects are not required to operate through the registry at runtime.

- One authoritative JSON schema byte sequence per ID/version; index stores only ID, version and exact SHA-256, not a second schema.
- Candidate ID: lowercase portable ASCII, 1–48 characters, Windows reserved paths refused. Candidate version: three bounded nonnegative numeric components with no leading zero; no prerelease/build metadata, latest selection, compatibility claim or version-order policy yet.
- Index version 1, canonical sorted ASCII JSON metadata (exact LF, no insignificant formatting differences admitted for metadata); source schema bytes never normalized. File paths derived from ID/version. No general JSON canonicalization or signature claim. Existing schema versions and CLI plan version remain distinct.
- Candidate limits: 128 registry entries; inherited schema parser byte/node/depth policy. Bound model input only; no arbitrary filesystem scan or hostile-path sandbox.
- Verify snapshot closed set of indexed files, valid schema subset, exact digest, unique identities and sorted index. Reject missing/unindexed/changed bytes and invalid data.
- Plan v1 for registry model includes prior index digest, new identity/version/content hash, derived path and resulting index digest; reviewed SHA-256 binds proposed operation to exact current snapshot. No mutation on plan/review failure. No new publisher can replace same version even for identical source bytes.
- Review compares a freshly computed plan and returns a new byte-map, leaving original unchanged. Verify append-only using a separately trusted previous snapshot. Exact pin resolution returns named version and exact hash; no implicit latest or automatic upgrade.
- Rehashed tampering of both index and source can be internally self-consistent; detect against a trusted prior snapshot or consumer pin. Integrity hashes are not actor authentication, remote consensus, signature, ACL enforcement or legal immutability.

## Automated test entry point

```sh
python -B lab/conformance/run_schema_checks.py
```

Requires Node 24 and exactly the existing reference validator dependency versions recorded in optional `requirements-schema-test.txt` (observed version pins, not artifact hashes or production dependencies). Runner does not install, fetch, publish, edit real projects or enable Windows writes. It exercises original/extended Python schema tests, registry review checks, Node numeric-token probe and independent fixed registry hash vector, and compares the independent customer oracle output (universal process-output newline handling only, never source normalization). Optional isolated environment creation/install is a separate explicit command; no mandatory online service or GitHub Actions billing. CI job configuration is not implemented in this slice; the same entrypoint can be used locally or in future opt-in CI.

## Evidence

Tested code revision `c00db4b458f7c37144a174d70629f23160c7c83f`.

| Environment / check | Result |
| --- | --- |
| Linux Python 3.12.16, Node 24.24.0 | Portable runner exit 0; Python 5+5+6 groups, Node 20 groups (19 numeric, 1 registry hash); original 26-case oracle match |
| Windows Node 24.22.1 | Direct Node 20 groups pass, no failure |
| Windows full portable runner, Python 3.12.10, Node 24.22.1 | Exit 0; same 16 Python + 20 Node groups and customer oracle match; isolated venv, pinned binary-wheel install and pip check exited 0 |

Windows executed exact code SHA in a disposable clone using a venv and pip cache inside its test parent; pinned package installation required initial registry access (no global package installation). The direct 20 Node check was repeated by the runner; not counted twice. Both hosts 36/36 groups, no failures; independent 26-case oracle output matches. The disposable Windows checkout/venv/cache is retained in OS temp; no real workspace or host configuration changed. Local tested files matched published blob SHAs.

Six registry groups cover deterministic preview/no mutation, protected duplicate versions and exact pins, stale/absent review, missing/unindexed/altered bytes and rehashed tampering, invalid IDs/versions/schema/index, two independent contract pins and deterministic ordering. Fixed source + before/after/plan hashes agree with independent Node crypto vector; exact hash test is fixed fixture evidence, not full cross-language implementation. No actual writer, abrupt exit/durability, cross-process publication or application compatibility test.

## Next steps

1. Owner review candidate registry topology and identity/version/byte hash/pin semantics; confirm canonical dialect profile before runtime integration. Approval of automation is not an approval of every proposed layout.
2. Define compatibility policy explicitly (version numbers alone do not prove substitutability); integrate immutable snapshot and planned publish operation with existing reviewed writer rather than Python model writing files. Confirm planned index atomicity, lock, stale review, failure-before-mutation, external edits/power-loss limits and platform gate.
3. Test actual publication only in authorized Linux disposable workspace under existing adapter; verify independently runnable projects and pin drift. Windows tests remain read-only/model tests until separate writer approval.
4. Define macro/local authority and inheritance; no silent overlays of approved version, no implicit remote discovery.
5. Repeat runner natively on Linux and Windows, expose optional CI only by agreement, keep production CLI free of test-only Python dependency.

No new schema format adoption, dependency requirement, public write enablement, database, service, license or release approval inferred by this experiment.

## Second evidence increment

The [disposable Linux publication fixture report](M4-REGISTRY-PUBLICATION-FIXTURE-REPORT.md) supersedes the first-slice limitation that all publication was simulated in memory: it tests the existing Linux writer in self-minted temporary roots only. The portable runner now executes those seven filesystem groups on Linux and explicitly skips them on Windows. Production registry topology, compatibility, recovery and public CLI publication remain open; ADR-0016 is still proposed.

## Third evidence increment

The [recovery fixture report](M4-REGISTRY-RECOVERY-FIXTURE-REPORT.md) adds six actual child-process death boundaries, deterministic two-process lock contention and read-only recovery classification plus fresh fixture salvage against independently retained pins. Portable runner now reports 51 pass on Linux and 36 pass / 15 skip on Windows. Canonical authority, compatibility, persistent trust and production recovery policy still require owner review.

## M4.3 read-only integration

Owner approved the macro authority / explicit immutable project pin policy (ADR-0026). The [read-only CLI pin report](M4-CONTRACT-PIN-RESOLUTION-REPORT.md) records exact path conventions, opt-in checks and remaining gates. Registry writer remains test-only; no implicit upgrade, automatic repair or schema runtime adoption.
