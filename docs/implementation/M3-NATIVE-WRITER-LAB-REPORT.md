# M3 prerequisite — isolated native writer verification laboratory

Date: 2026-12-29. Status: experimental verification only; not a production writer, durability certification, revised recovery policy, or approval to enable Windows writes.

## Scope and relationship

Continues draft PR #18 (read-only CLI and Linux recovery regression) and the findings of draft PR #17 (initial native filesystem observations). The lab is independent of CLI implementation, uses Node built-ins, synthetic bytes and a new OS temporary directory per test, and has no external service, dependency, user-supplied target or production execution path. It deliberately models only the narrow filesystem operations and failure checkpoints. No CLI, schema, profile, plan, approved ADR or dependency changes.

Test code: [writer-verification.test.cjs](../../lab/conformance/writer-verification.test.cjs). Exact native-tested revision: `4db4a5a5ed7aa16ed74ef423900cb9e8358a1524` (tree `303fdff397b13a96c543768bc8f1d93e8422e52f`). Linux checkout had the identical tree; native Windows checked out that exact revision in a separate disposable clone, with CRLF conversion disabled. Existing user projects were not changed. The checkout is retained for review; test fixtures cleaned up.

## Results

| Check | Linux Node 24.24.0 | Windows Node 24.22.1 |
| --- | ---: | ---: |
| Isolated writer lab | 14 pass, 0 fail, 0 skip | 14 pass, 0 fail, 0 skip |
| CLI regression | 58 pass, 0 fail, 0 skip | 29 pass, 0 fail, 29 intentional platform skips |
| Exit status | 0 | 0 |
| Independent customer oracle (Linux only) | 26/26, byte-identical | Not run |

Neither compiler nor native React/browser build was rerun; CLI implementation and pins are unchanged from PR #18.

| Native observation | Linux | Windows |
| --- | --- | --- |
| Open temp directory read-only and fsync via Node | Succeeded | EPERM |
| Exclusive creation of case-only alias of an existing file | Allowed | EEXIST |
| Replacement while original manifest is held open by parent | Succeeded; old handle still read old bytes | EPERM; original bytes, staged replacement and journal retained |
| Directory rename identity, link count and junction/symlink lstat | Observed as expected | Observed as expected |

These observations are specific to these hosts, Node versions and local temporary volumes. Filesystem format and all reparse tags were not classified; the observation tests permit differing native outcomes while testing the corresponding safety invariants. A successful fsync call or process-exit test is not evidence of power-loss durability.

## Covered invariants

- Exclusive file creation and retry against an existing directory preserve prior bytes.
- Interrupted init and export leave partial targets; retries refuse overwrite, and export leaves source unchanged.
- Interrupted managed creation before project completion and after staging retains the old manifest, lock and appropriate journal/stage; same-volume stage is checked in retained-stage scenarios.
- Register interruption immediately before and after replacement preserves preexisting project bytes; membership and stage presence distinguish where interruption occurred.
- Stale reviewed source or manifest prevents target creation/lock acquisition. Simulated external edit after staging retains the external manifest and the stage without blind retry.
- Live subprocess holding the lock excludes a second writer; forced termination of that child preserves the lock/journal. Subsequent attempts remain blocked.
- An open destination can be replaced on Linux, but Windows refusal is preserved without unlinking the old manifest or retrying. Both branches assert old-handle bytes.
- Link/identity observations are primitives, not complete traversal or race enforcement. PR #18 separately tests CLI read-only path rejection.

The lab deliberately fsyncs regular files but **does not** require or emulate directory fsync in its worker. The directory flush is an independent observation. Its success cases establish logical behavior and process-exit recovery on the tested hosts; they do not bypass the actual CLI's stricter Linux directory sync or establish crash durability. The lab does not exercise the real CLI Windows writer (none exists), full schema/plan semantics, arbitrary roles, hostile concurrent renames, ACLs, UNC/network/removable/cloud-synced paths, Windows alternate streams, non-junction reparse tags, filesystem corruption, or power removal. Export fixtures are not a complete independently runnable project.

## Decision evidence, not a new ADR

The existing CLI writer calls `syncDir` (open directory with Linux flags then fsync) at multiple checkpoints. The experimentally observed Windows directory open/flush refusal blocks a straightforward port. Treating EPERM as successful would silently weaken its stated recovery guarantees. The native replacement refusal is separately a recoverable interference outcome, not justification to delete or forcibly replace the destination.

Next bounded step: design a small internal filesystem adaptation seam with explicit capability/phase results and unchanged production platform guard. Compare (a) strict fail-closed when required directory durability is unavailable, (b) a verified native platform mechanism if one is proven usable, and (c) an explicitly weaker process-interruption-only mode only if the owner approves that changed recovery promise. Prefer existing Node facilities, no mandatory native dependency without evidence. Test actual CLI writer logic through a controlled disposable seam before any Windows enablement. No implicit recovery, retries, stale replay or cleanup in uncertain states. Windows enablement or weakening the durability promise requires explicit owner approval.

Reproduce (Linux or native Windows, Node 24, from repository root):
```sh
node --test lab/conformance/writer-verification.test.cjs
node --test projects/development-ecosystem/cli/test/*.test.mjs
```
Linux oracle: `python lab/conformance/check_customer.py` (existing jsonschema dependency); compare to checked-in `lab/conformance/results.json`. No npm install needed for the lab/CLI tests. Do not publish raw path-bearing output.

M3 remains open: native writer design, end-to-end adapted writer verification, remaining filesystem safety, owner pilot and approval. No production release or changes to scope.
