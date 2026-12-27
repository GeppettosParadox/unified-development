# Developer experience: reduce friction, not merely package count

## Research lenses

| Approach (source IDs in index) | What it contributes | Strength | Limitation / design response |
|---|---|---|---|
| SPACE (space-original) | Satisfaction, performance, activity, communication/collaboration, efficiency/flow | Multi-dimensional | Activity is not productivity; never rank individuals by commits |
| DevEx (devex) | Feedback loops, cognitive load, flow | Useful design dimensions | Subjective and contextual; pair surveys with task results |
| DORA (dora) | Documentation quality | Operational relevance | Association is not a causal result for our CLI |
| Google code quality (dx-history) | Relationship of code quality to productivity | Links maintainability to workflow | Organization-specific evidence |
| Cognitive dimensions (cognitive) | Viscosity, visibility and hidden dependencies | Helps critique abstractions | Qualitative, not a numerical performance model |
| Information foraging (information) | Debugging navigates clues and likely useful information | Explains why explicit paths and provenance matter | Cannot predict all developers' strategies |
| Team onboarding (onboarding) | Tasks/strategies for entering a codebase | Motivates representative starter tasks | Context-specific case study |
| NN/g (heuristics, progressive, card, tree, usability) | Recognition, error recovery, progressive disclosure, terminology tests | Practical UI methods | Adapt to CLI, not evidence that a particular hierarchy already works |
| Diátaxis (diataxis), ADRs (adr), README (readme) | Separate learning, task guides, reference, explanation and decisions | Easier to maintain a purpose-driven documentation set | Duplication creates staleness; keep reference facts authoritative |

## Intended developer journey (proposal, not executable today)

1. Choose a profile based on desired outcome and constraints; preview selected roles, tools, dependencies, why each exists and omissions. No compulsory cloud.
2. Inspect an existing project or draft a creation plan; detect native layout. Show uncertainty and conflicts.
3. Approve explicitly, with a clean diff and a path-limited action plan. Do not make hidden global changes.
4. Run the generated project's normal build command without UD. The workspace README points to it.
5. Explore in prototype; draft a contract change against a pinned accepted contract; request review before data migrations or production release. See previous lifecycle and security rounds.
6. Return after a month: status lists project, profile/version, lifecycle stage, accepted contract version, local deviations and next action.
7. Diagnose a failure: diagnostic identifies stage, role, actual location, expected condition, safe next action, evidence and source of rule. Native command still available.
8. Export or leave: no runtime tie to UD and no mandatory subscription.

## Documentation system

Root README is a start page, AGENTS.md is bounded repository instruction, project README is a native build/run reference, canonical workspace metadata is the machine-readable source for role mappings and governance pointers. The role map should be generated from or embedded in existing authoritative workspace metadata, not become another master schema. Prefer links to repeat copies. ADRs record alternatives, rationale, consequences and status; rejected experiments remain useful. Quickstart and troubleshooting examples should be tested against the same CLI release. CLI help can be generated from command definitions; avoid maintaining independent truth in three locations.

Use progressive disclosure: first successful run before advanced options; precise help at subcommand level; show actual change before policy theory. Do not hide failure states or imply automatic repair. Naming is predictable at role level; explain any physical deviations with native-tool or business rationale.

Accessibility: plain text, structured status words not only color, no mandatory animation or terminal UI, noninteractive alternative for every workflow, screen-reader-friendly line output, explicit width/encoding notes, keyboard-only use, copyable commands and Windows/path-with-spaces guide. WCAG use-of-color is a relevant principle, not a claim of WCAG certification for CLI.

## Proposed measurable outcomes

First independent build; time to locate source/contract/test; task completion and wrong-file edits; first-time setup friction; errors recovered unaided; self-reported cognitive effort/clarity; hours of maintenance to keep map/docs correct. Record failures and confounders. Do not claim fewer dependencies means fewer defects or productivity. A single developer (Sway) is an appropriate first usability pilot, not a representative population.
