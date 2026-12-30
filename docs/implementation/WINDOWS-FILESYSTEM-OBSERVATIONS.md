# M3 prerequisite: native filesystem observations — 2026-12-29

Status: exploratory native probe, not writer implementation or acceptance. Ran the same dependency-free Node script on Linux (24.24.0) and Windows (24.22.1), each in a newly created OS temporary directory. No project data or existing workspace touched; synthetic probe cleaned up. Filesystem format, antivirus and sync-provider configurations not established.

| Observation | Linux | Windows |
| --- | --- | --- |
| Exclusive file creation (wx) | EEXIST, original preserved | EEXIST, original preserved |
| Directory case alias | allowed | EEXIST |
| Directory identity after rename | same nonzero inode/device | same nonzero inode/device |
| Symlink/junction | lstat identifies link; realpath resolves; stat directory | same (junction) |
| Hard link | same inode/device and link count >= 2 | same |
| Fsynced staged manifest rename | old before rename, new after | same |
| Replace target while held open | allowed, old handle reads old file | EPERM, path remains old, old handle preserved |
| Cooperative lock via mkdir | EEXIST, original lock retained | same |

All eight observations returned results on both platforms. In particular, the Windows open-handle replacement differs; a writer must preserve staged files and old manifest on failure, report recovery uncertainty, and never silently unlink/overwrite the destination or retry a stale reviewed plan.

## Candidate writer considerations (not approved changes)

- Continue explicit case-insensitive alias rejection regardless of host behavior; validate Windows reserved paths, trailing dots/spaces, alternate data streams and path normalization before enabling writes.
- Inspect every ancestor and target without following links; reject junctions/reparse points and hard-linked manifests where identity is ambiguous. Node lstat catching this junction is not evidence for all reparse tags.
- Confirm filesystem/volume assumptions and directory/manifest identity at execution; retain the existing reviewed digest, cooperative lock, exclusive creation and staged replacement. An open-handle EPERM must stop safely with useful diagnostics.
- Add independent native integration tests for read-only CLI plans, invalid paths and intended no-write behavior; then disposable writer tests for interrupted creation/registration/export, process termination, lock contention, junction/reparse ancestry, concurrent edits, and recovery. No implicit cleanup of incomplete user work.
- Until these gates are reviewed and passed, Windows/macOS apply and export remain disabled. No Windows CLI writer enabled, no certification of atomicity, power-loss behavior, race resistance, ACLs, other volumes or nonlocal folders; owner pilot still pending.

Reproduce from repo root: `node lab/conformance/filesystem-observations.cjs`. Script reports observations, not pass/fail certification. It intentionally creates and removes only its unique temporary directory; no installation, network, elevation, or user paths. Avoid publishing any path-bearing local output.
