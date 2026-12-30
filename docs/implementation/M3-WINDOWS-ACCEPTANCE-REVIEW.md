# M3.14 — filesystem evidence closure and acceptance decision packet

Date: 2026-12-30 Pacific. Base: main `0e9a71bd9a39ce16971f28e7fa4b8c85cc7acf68` (merged PR #31). Verified test revision: `fd647e1d4b85abda0e540b0c02c25766b7ef4b7d`, tree `601811e85ab0ecc3346dbdf1c5a555b969000e64`. No production code, dependency, schema, host configuration, ACL, mount or public writer changes. ADR-0021/0022/0023 remain authoritative.

## Scope and closure criteria

This is the final planned filesystem-focused engineering slice, not a universal filesystem compatibility or durability certification. Finish feasible scoped evidence, retain explicit unsupported cases, and seek owner acceptance and a separate public-write decision. Do not pursue arbitrary storage or ask for configuration changes solely to eliminate a test skip. The next substantive architectural milestone is canonical schema definition; it does not depend on enabling a public Windows writer.

### New existing-volume checks

Extend the opt-in `windows-volume-boundary.mjs --observe-existing-volumes` harness without adding dependencies or changing production code. Inventory only ready fixed drive roots; do not query readiness or format of non-fixed/network drives. No other drive directory listing, storage creation, configuration, or write; do not emit drive letters, labels or GUIDs.

- A randomly named, **lexical** candidate path on a known fixed non-NTFS drive reaches the actual selected-pilot API. The native-first admission returns `VOLUME_UNVERIFIED` before the callback. A second root-only native transcript independently verifies the same diagnostic. No candidate directory was created or inspected, and the result is not proof of arbitrary empty-directory behavior on every filesystem.
- A test-owned empty NTFS selected root provides a positive admission control. Both selected-pilot metadata and direct native scope refuse the three real distinct foreign fixed roots before querying foreign descendants. It remains empty afterward; only the test-owned parent is cleaned. This is actual foreign-volume *lexical* refusal, not an in-root mounted cross-volume test.
- Existing fixture controls repeat actual distinct-root refusal and synthetic UNC/device rejection without network access.

Observed one host: three ready fixed NTFS roots and one other, no unknown and no non-fixed queried. Both fixture and pilot refused two distinct NTFS and one distinct non-NTFS foreign root. All four volume groups passed (including the two new selected-pilot groups), no skips/failures. No actual cross-volume mounted fixture or existing non-NTFS selected directory was created. Those are deliberately deferred; no unsupported storage class is promoted.

## Consolidated evidence and boundary

| Capability / gate | Evidence | Classification |
| --- | --- | --- |
| Reviewed plan versions, exact decimal ID, stale/retired refusal | ADR-0021 and M3.5/M3.13 regression | Implemented, no change |
| Linux trusted local public writer, exclusive/no overwrite, staged membership, recovery | M1/M2 and M3 writer tests | Public alpha scope, no durability guarantee |
| Native Windows fixed NTFS admission; no reparse/case-sensitive chain; exact identity | M3.6–M3.12 native bridge, restrictive ACL/case observations | Internal experimental pilot; one host |
| Native Windows foreign fixed roots, non-NTFS drive classification | M3.11/M3.14 inventory and admission tests | Actual read-only evidence, limited as above |
| Windows namespace/UNC and unsupported volume class | Lexical synthetic refusals plus existing-volume observation | Unsupported; remote, removable, in-root cross-volume mounts unverified natively |
| Windows held-open replacement, staged/committed process exit and recovery | M3.9/M3.13 test-owned roots; fresh-root salvage | Cooperative manual recovery, not unrestricted repair or power-loss |
| Native independent typed project and exact-byte relocated export | M2/M3.13 compiler/Vite, offline rebuild and local HTTP assets | Two known profiles; no arbitrary dependency closure |
| Owner-observed CLI/dogfood trial | [Protocol](M3-OWNER-PILOT.md) | Pending; automated tests are not owner acceptance |
| Public Windows/macOS writes | Public gate remains Linux-only | Not authorized/enabled |
| Canonical shared schema, contract pins, full-stack projects, release/license | Architecture/project state | Separate pending milestones |

## Final regression on this slice

| Check | Result |
| --- | --- |
| Linux Node 24.24.0, CLI | 131 groups: 98 pass, 33 skip, 0 fail |
| Linux independent labs | 35 pass, 0 fail |
| Linux independent customer oracle | Byte-identical 26-case reference |
| Native Windows Node 24.22.1, opt-in volume matrix | 4 pass, 0 skip/fail |
| Native Windows CLI | 131 groups: 87 pass, 44 skip, 0 fail |
| Native Windows independent labs | 35 pass, 0 fail |

All reported test commands exited 0; no code defects observed on the exact revision. 259 passing CLI/lab/volume groups across both hosts (platform-specific skips expected); reference oracle is separately counted. No retry or repair needed.

The Linux temporary workspace was pruned; direct clone returned a certificate-chain error, not bypassed. Retrieved the exact 30 required source/test/fixture blobs via GitHub at the tested revision and verified each with `git hash-object`; ran the CLI suite, two lab suites and reference oracle from that reconstructed subset (not a complete clone). Native Windows used a disposable exact-SHA checkout. No TypeScript or generated project code changed; prior native compiler/build verification from [M3.13](M3-WINDOWS-SELECTED-PILOT-RECOVERY-REPORT.md) remains applicable, not rerun in this slice. No performance benchmark claim.

## Owner acceptance and decision

1. Owner reviews the exact merged revision and runs the [Windows read-only first-use protocol](M3-OWNER-PILOT.md#start-here-on-windows-11), verifying v3 plan, decimal strings, no mutation, and `applySupported: false`. Optional independently observed selected-pilot harness and typed smoke are in the same guide. Record exact SHA, platform/version, outcome, skips and usability issues. Do not count remote automated execution as owner-observed acceptance.
2. Review the supported boundary and remaining limitations; record acceptance or issues. No requirement to create a physical unsupported filesystem fixture.
3. Owner chose **Option A** on 2026-12-30 (ADR-0024); public writer adoption is deferred, owner-observed trial remains pending. Historical alternatives:

| Option | Consequence |
| --- | --- |
| A — Owner selected: accept the bounded experimental evidence, retain Linux-only public writes, continue canonical schema work | No rushed enablement; Windows users can plan/inspect and run the isolated test pilot. Explicitly defer public writer until its real-workspace contract is agreed. |
| B — Authorize design of a restricted public Windows writer as a separate change | Requires a supported occupied-workspace lifecycle, explicit capability/admission semantics, plan/digest version review if changed, helper adoption/failure UX, real-workspace recovery/no-clobber review, exact supported storage classes and new tests. Approval of design is not approval to immediately enable writes. |
| C — General-purpose Windows filesystem support | Not recommended; evidence does not justify arbitrary remote/removable/non-NTFS, synced, mounted or hostile concurrent roots. |

M3 engineering evidence is accepted for roadmap progression at the agreed experimental boundary without marking unsupported cases verified or public writer enabled. The project-wide M3 acceptance status remains pending until the owner completes or explicitly defers the relevant gates. ADR-0024 records only delivery priority; no public flag, plan version, license, schema or dependency approved here.
