# One project interface for humans and agents

| Mechanism | Capability | Strength | Limitation and response |
|---|---|---|---|
| AGENTS.md (agents) | Repo-local instructions | Portable plain text | Support/precedence differ; not an enforcement boundary |
| Copilot, Claude, Gemini (copilot, claude, gemini) | Tool-specific instructions | Native integration | Duplication, inconsistency; optional adapters only |
| Aider repo map (repomap) | Condensed symbol/relationship context | Prioritizes likely useful code | Index cost; relevance imperfect |
| LSP, Tree-sitter | Symbols and syntax | Language-aware | Parser/tool scope differs |
| MCP (mcp) | Standardized tool/context interface | Integration opportunity | Extra endpoint, trust and permissions; defer |
| SWE-bench / SWE-agent (swe, sweagent) | Real issue resolution and agent interfaces | Task outcomes matter | Benchmark selection and environment affect results |
| RepoQA, Lost in the Middle (repoqa, lost) | Retrieval/code understanding and long-context position effects | Motivates concise targeted context | Not evidence of UD token savings |
| METR (metre) | Study of assisted experienced open-source work | Counterweight to presumed acceleration | Specific participants/models/tasks/time period; no universal slowdown claim |

## Proposed interaction
Agent enters project; reads bounded AGENTS.md and README, uses inspect to find authoritative role, reads targeted files, checks native commands and stage, drafts change, checks diff and native tests, validates policy, submits plan for approval. Humans use the exact same CLI and files. Do not build a proprietary agent runtime. Tool-specific instruction adapters should be opt-in and generated from bounded canonical guidance; do not overwrite existing agent files without review. Native agent can ignore these instructions, so CI/actual permissions enforce protected operations. Metadata is untrusted input, not instructions to run shell or access network.

Map contract includes version, project root, mappings and origin; machine output lists provenance and certainty. Exclude dependencies, outputs, secrets, unrelated projects by default. Additional context is explicitly requested. No auto-send to model provider. Keep read-only inspection available offline. Local models can use shell if the user controls capability; no mandatory provider, accounts or credentials. Avoid writing model-specific prompts into application runtime.

Agent benchmarking: compare native repository + ordinary tools vs identical source + role metadata, then a third arm with concise instruction pointers. Same model/version, tools/permissions/budget, task and expected tests; randomized order, isolated checkout, multiple seeds/attempts, independent correctness. Keep failed and timed-out runs, tool errors, target touched, diffs, tests, time, actual token accounting from model/runtime, file access counts, cost if measured and privacy incident count. No prompts containing secrets or actual deployment privileges. Scope to consented data. Use local free harness or provider optional; report differences rather than combine incompatible models. Test instruction injection in untrusted source, misleading map, stale record, bypass request, unsafe native command. No benchmark of real agents was performed this round.
