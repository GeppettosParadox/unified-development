# Dependency cost and developer experience

## Dependency responsibility map

Each direct capability or dependency gets: role, owner, why needed, interfaces, alternatives, build/dev/runtime role, required/optional/peer scope, condition/platform, dependency paths, version source, license review status, native code/install scripts, deployed reachability, security/maintenance risk, and replaceability. Distinguish duplicate capability from necessary independent defense (e.g. client and server validation) or different semantics (e.g. type checking and runtime checks). A library doing three things can consolidate developer-facing interfaces while retaining separate internal modules. Count internal complexity too.

Collect evidence from package manifest (declared), lockfile (resolved), installed tree (actual per platform), SBOM (inventory), bundler output (shipped), runtime traces (observed, not exhaustive) and human/context review (why). Do not equate these layers. npm explain provides dependency chains, CycloneDX graph interop; Knip can flag reachability gaps; pnpm uses shared storage. Static analysis cannot reliably discover all dynamic plugins/reflection/configuration. Do not auto-delete. A single named package may contain many components or bundled dependencies; a smaller count can increase risk. Report unique name+version pairs, physical copies (including hardlink/store treatment), direct edges and shipped bytes separately. Prefer real dependency evidence over arbitrary weight.

## Opportunity decision table

| Observation | First intervention | Escalation |
|---|---|---|
| repeat schema definitions | generate native views from contract | experimental projection engine only if current generators insufficient |
| repeated dependency versions | resolve compatible versions/peer constraints | separate incompatible workloads, never force unsafe dedup |
| same capability twice | verify callsites, semantics, trust boundaries | propose integration/replacement with parity tests |
| unused exports or modules | static analysis then human review | artifact tests and controlled removal |
| unused driver packages | profile-specific install and entry point | optional driver adapter/conditional packaging, test artifact absence |
| slow runtime | measure representative trace and hotspot | specialize fixed workload, retain generic escape hatch |
| API boilerplate | shared declarative contract and generated client | test simplified transport only when requirements met |
| difficult debugging | stable error categories and optional spans | replace interface only if recovery tasks improve |

## DX and agent evaluation

Do not measure success by lines of code, commits, package count, or output volume alone. Choose tasks: scaffold new project, find contract and change field, add route, inspect why dependency exists, adopt existing folder, debug a failing contract, export and independently rebuild, propose schema promotion. Compare identical task brief/starting repo, tools and acceptance tests; counterbalance order to reduce learning effect, capture human effort and completion, correction count, navigation steps, time, error recovery, perceived friction and qualitative feedback. Start with Sway's own workflow; avoid generalizing one participant. Later use consented diverse developers and common devices.

Agent runs: pin model identifier/version if exposed and prompt/tool conditions, context inputs, token budget and privileges; repeat randomized runs, score tests with an independent checker. Count build failures, unauthorized file modifications, false success claims, dependency additions, attempts/time/token counts, manual corrections and actual dollar cost only if known. Compare generated structure and semantic tasks, not stylistic sameness. Store redacted synthetic prompts and outputs only; no personal secrets. No required paid model or service in the core; agent tooling is optional.

## Complexity ledger

Record eliminated, retained, shifted and introduced complexity. Categories: essential (problem), protective (safety/reliability), accidental (avoidable structure), redundant (overlap), historical (obsolete only after verification). Classifications are hypotheses until evidence. Complexity can shift from consumers to generator maintainers; evaluate total cost including upgrades, debugging and documentation. This is a diagnostic framework, not a mathematical complexity metric or approved governance policy.
