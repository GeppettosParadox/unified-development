# M4.2 — registry process-exit, contention and recovery classification

2026-12-30 Pacific. Third experimental registry increment, ADR-0025 scope only. Tested code revision `e6df7ce33f713023a6e741487576a6db58c0926f`. This builds on open PR #35 at `3d7891ead9bf20355d55e1d7f8f5cab8bf085c82` and extends that same PR targeting main, rather than creating another stacked PR.

## Implementation and boundary

- Retain the existing Node Linux writer, exact-byte reader, Python reference registry and prior seven integration tests. No new dependency, production CLI, version, schema, or public write changes.
- The test parent self-mints the isolated temporary root and retains its exact bigint device/inode. Child mode is private test IPC; the child checks Linux, exact direct temporary parent, fixture basename and root identity, uses the same bounded layout and writer, and never deletes the root. No external workspace path CLI. This is a cooperative test scope, not a sandbox against a malicious same-user caller.
- Use actual child process self-SIGKILL at six named boundaries. An exact synchronous checkpoint receipt and signal result must both match; a watchdog kill alone does not pass. Parent retains bytes, lock and journal until assertions, then checks that its own temp root is removed. A 30-second test watchdog and explicit one-byte stdin gates coordinate competing child processes without timing-based winner assumptions.
- Read-only classifier compares the observed full file map, journal and optional stage against separately retained trusted before/after byte maps and approved plan. It never repairs or removes a lock. When a journal is absent, changed, or evidence is inconsistent/unexpected, classify ambiguous; no retry, even if index looks valid. Under a lock with verified journal and exact bytes, distinguish old authority from committed new authority. Old authority with extra staged/unindexed bytes is not a valid ordinary consumer snapshot; no normal review is permitted until a separately authorized recovery process.
- Private bridge adds read-only exact pin resolution and append-only baseline comparison via existing reference functions; it does not add a competing registry implementation.

## Interruption matrix

Each actual process death starts from a registry with one published, independently retained customer contract. A separately reviewed order publication is interrupted. Both baseline bytes and index authority are checked.

| Checkpoint | Observed authority | Journal | Stage | Classification |
| --- | --- | --- | --- | --- |
| Lock created / synced | old | absent | absent | ambiguous |
| Journal durable | old | retained | absent | old authority |
| Schema written | old | retained | absent | old authority |
| Index staged | old | retained | retained | old authority |
| Index committed / synced | new | retained | absent | new authority |
| Journal removed / synced, lock still held | new | absent | absent | ambiguous |

All six child exits observed SIGKILL and their exact phase receipt; the original consumer bytes were preserved, the lock blocked new review, and classification left the snapshot unchanged. Committed state additionally verified both exact pins and append-only baseline. Ambiguous is deliberately conservative: a missing journal is insufficient evidence for automatic recovery, even when a retained before or after index appears to match.

## Contention and recovery evidence

Two independently reviewed child processes reached the pre-lock gate against the same prior index, each proposing a different contract. Parent allowed the first to reach staged index while holding lock; an attempted new review refused; second process was then released and refused with EEXIST at exclusive directory creation. No losing target was created. First committed, resulting snapshot was byte-equal to its approved plan; losing old digest subsequently refused with REGISTRY_PLAN_CHANGED. Exact winning pin resolved.

A separate staged interruption test retained customer bytes, journal, stage and old index; a coherent alternate byte-map (changed schema plus matching recomputed index hash) passed self-verification but failed the independent prior pin and trusted baseline comparisons. The test selected the old indexed bytes from the observed on-disk evidence, matched them to the separately retained baseline, resolved the prior pin, and republished those bytes to a fresh self-minted root with a fresh review. Its registry byte map and pin exactly matched the old trusted baseline. Original interrupted root remained unchanged before deliberate stage corruption; corruption caused ambiguous classification. No in-place recovery, automatic cleanup of an occupied registry or reuse of unpublished candidate bytes. Trust is independently retained by the parent test process, not a durable authenticated production anchor.

## Verification

Run from root: `python -B lab/conformance/run_schema_checks.py` using Node 24 and pinned optional Python lab dependencies.

| Environment | Python | Node | Overall |
| --- | --- | --- | --- |
| Linux Python 3.12.16 / Node 24.24.0 | 16 pass | 35 pass | 51 pass, 0 fail, exit 0 |
| Native Windows Python 3.12.10 / Node 24.22.1 | 16 pass | 20 pass, 15 Linux-only skips | 36 pass, 15 skip, 0 fail, exit 0 |

Initial targeted Linux run 15/15 passed. Final revision adds explicit teardown assertion and checks the retained on-disk old source/index, journal/stage; final runner passed. Independent 26-case customer oracle outputs match on both hosts. All 20 participating source/test blobs in local reconstructed checkout match GitHub final code; direct shell HTTPS git access failed certificate verification, not bypassed. Native Windows final run used exact detached code checkout in new OS-temp clone, reused previous isolated pinned Python venv, exit 0, clean checkout; clone retained in temp. No global installs/settings, real workspace changes or full production M3 CLI regression rerun.

## Limits and next material decision

No power loss, crashes within individual mutations, partial files or hostile path races, multiple independent readers/writers at arbitrary scheduling, exhaustive limits, Windows publication, durable external trust anchor or automatic recovery validated. Tests use deliberately bounded named checkpoints and exact fixture inputs. Production integration would require owner review of proposed schema dialect/subset (ADR-0016), canonical registry location and authority, exact pin/version representation, explicit compatibility policy and recovery/repair authorization. Recommended minimal policy for review: local macro registry as sole publishing authority, explicit immutable ID+version+hash pin in each independent project, no automatic upgrade or assumed compatibility from version number, no automatic resolution of ambiguous recovery. Export/standalone projects must retain required pinned contract bytes without requiring the macro workspace at runtime. This is a recommendation, not an adopted ADR or a new production manifest format. Retain existing M3 write gates independently.
