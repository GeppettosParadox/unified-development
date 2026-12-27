# Round 7 synthesis

## Central result
A project should be understandable through a shared vocabulary of architectural roles, while native files and build commands remain the source of implementation truth. This preserves the original desire for consistent file structure without asking Next.js, Go, Python or existing repositories to conform to unnatural layouts. Consistency is not identical placement: it is predictable meaning, location discovery, and governance.

## Recommendations for review
1. Keep role naming stable; profile defines sensible native defaults; existing mappings may differ with a reason. Reuse the existing workspace descriptor rather than create duplicate authority.
2. Design human and machine output from one diagnostic model, with stable codes and safe provenance.
3. Keep agent integration thin: AGENTS.md + same CLI + native tools. Optional adapters when need shown; no required LLM, server, plugin or account.
4. First-run guide, project status and actual native build are priority. Use documentation as an interface: explicit authoritative source, pointers, checked examples.
5. Preserve recurring prototype/draft/production vocabulary for meaningful governed units, not every file or helper.
6. Examine role lookup vs search empirically; map is not proof of semantics and not automatically faster. Early map experiment shows reduced bytes on a deliberately tiny synthetic case, not agent improvement.
7. Keep read-only inspection, explicit plans, native direct path, independent export and security acceptance requirements intact.

## Decisions not made
No finalized descriptor schema, roles cardinality, CLI output format, profile set, parser or new agent integration. No proof that human or agent task speed improves, no actual user study, no real model runs, no production security proof or Windows tests. No engine replacement justified by this round. Project B remains isolated from baseline.

## Next step
After review, perform the next research stage and reconcile research Rounds 1–7 into the already proposed narrow v0.1 spec. Explicitly review topology, profile selection, native build verification, CLI/output contract, contract subset and security gates before implementation. Avoid turning an optional development ecosystem into a second implementation of native tooling.
