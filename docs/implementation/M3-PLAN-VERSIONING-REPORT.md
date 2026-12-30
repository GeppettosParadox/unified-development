# M3.5d — approved public plan identity versioning

Date: 2026-12-29 Pacific. Owner approved lossless decimal-string identities across platforms and staged schema version retirement. Implementation draft stacked on #23; not Windows public writer enablement, a release, or M3 closure.

## Problem and decision

The native Windows candidate's numeric safe-integer guard uncovered IDs that cannot always be represented without rounding. See [M3 candidate evidence](M3-WINDOWS-WRITER-CANDIDATE-REPORT.md) for the earlier failure and subsequent experimental correction. ADR-0021 promotes the exact format for all platforms. Node bigint stat identities are converted to decimal strings before hashing or serialization, never rounded on the current path. This uses existing Node primitives, not a migration engine or new dependency.

| Operation | Retired numeric version | Current exact version |
| --- | --- | --- |
| init/create/register | 2 | 3 |
| export | 1 | 2 |

Plan versions are scoped to operations. JSON result envelope, workspace/project descriptor schema, recovery journal and package versions are unchanged. No existing files or generated project contents need a schema migration.

## Staged transition and enforcement

1. Experimental isolated candidate verified in #23 (historical evidence).
2. Current public read-only plans now emit exact IDs, and public Linux writer and Windows disposable writer use that same generation path. One current version per operation in [plan-versions.ts](../../projects/development-ecosystem/cli/src/plan-versions.ts), no parallel legacy generator or legacy writer. The existing Windows fixture scope and public non-Linux guard remain intact.
3. Explicit `--plan-version N` on apply checks declared version before planning or writer admission. Lower positive versions get `PLAN_REGENERATION_REQUIRED`; unknown newer versions get `PLAN_VERSION_UNSUPPORTED`. Malformed/duplicate flags or version on a plan request are usage errors. Review a new plan and digest; changing the declared version alone cannot authorize an old digest.
4. Existing digest-only **current** scripts remain functional during transition, avoiding an unrelated breaking CLI invocation change. On enabled writers and the disposable adapter, unchanged immediately preceding numeric payload fingerprints are recognized for rejection only. The compatibility hash reproduces numeric rounding, but is never accepted by the writer or used to compare current filesystem identities. If the old plan is stale or from an older shape its digest cannot be identified uniquely; generic `PLAN_CHANGED` directs regeneration. On non-Linux public apply, a retired explicitly supplied version is flagged before the platform guard; unversioned or current applies remain blocked even if the digest was old. We deliberately avoid filesystem access to classify unknown digests on a blocked platform. There is no automatic conversion or reuse of approval.
5. Separate future gate: broader Windows boundary, persistence semantics and owner trial before any public Windows write enablement. No date-based automatic activation. Requiring explicit versions for all callers in a later release can be considered separately; no such switch is silently enabled here.

Rejected approaches: accept rounded IDs (unsafe); store bigint directly in JSON (not JSON-serializable); auto-convert old plans (would invalidate reviewed data); build a generic schema registry or alter descriptors (unneeded scope). The operation-local registry maintains a single policy source with no new dependencies. An old CLI binary is not retroactively changed by this branch; use the reviewed upgraded revision.

## Evidence

Exact code commit `a5534cb802ec4869da5d9453e1a0ac65b508cf87`, tree `103ff4557e53e8f36a3574c2978213c3ad18e298`. Tested local Git tree matched remote tree; native Windows clone verified this SHA with CRLF conversion disabled. Linux Node 24.24.0, Windows Node 24.22.1 on the previously tested NTFS host. Disposable test roots cleaned; temporary Windows checkout retained. No existing projects, permissions, or host configuration changed.

| Check | Linux | Native Windows |
| --- | --- | --- |
| CLI (91 discovered) | 78 pass / 13 skip / 0 fail | 50 pass / 41 skip / 0 fail |
| Versioning groups (CLI subset) | 6 pass | 4 pass / 2 Linux-only skips |
| Windows candidate (CLI subset) | 1 platform refusal pass / 13 skip | 14 pass |
| Independent writer lab | 14/14 | 14/14 |
| TypeScript no-emit | pass | not rerun |
| Independent customer JSON oracle | 26/26 byte-identical | not rerun |

All final suite and compiler commands exited zero. New tests independently reconstruct immediate predecessor hashes from default numeric native stat, assert exact bigint strings and JSON digest with no writes, reject retired/unknown versions for all operations, reject mislabeled legacy digest before target/lock, verify current explicitly versioned Linux applies, malformed flag refusals, deterministic large-integer collision rejection, and verify descriptor version unchanged. Windows disposable tests now compare public and fixture plans exactly and reject predecessor hashes before fixture mutation. The explicit platform guard is still verified.

Additional Linux migration smoke: extracted actual immediately preceding CLI source from the prior Git commit, emitted an init v2 plan in a disposable directory, passed its digest to the upgraded CLI without a version flag and observed `PLAN_REGENERATION_REQUIRED` exit 1 with empty fixture. Fresh v3 plan reviewed/applied successfully (exit 0); workspace descriptor present. This is separate from test group counts.

Reproduce:
```sh
node --test projects/development-ecosystem/cli/test/*.test.mjs
node --test lab/conformance/writer-verification.test.cjs
python lab/conformance/check_customer.py
cd projects/development-ecosystem/cli
npm run typecheck
```

## Limitations and next steps

Native Windows write tests only in self-minted fixture roots. Public Linux trust boundary still applies; no hostile race, generic reparse/volume/ACL or power-loss certification. Native React/npm builds, Windows tsc, macOS, and owner dogfood were not rerun in this slice. Existing workspace/project descriptor schemas and journal version unchanged; old outstanding journals require normal manual inspection/recovery, never automatic application or deletion. Verify wider native filesystem boundary and independent build/runtime before seeking separately approved Windows public write enablement.
