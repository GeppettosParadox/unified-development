# Consolidation and responsibility opportunity register

A capability is not synonymous with a package. Count independent responsibilities, declared direct and transitive versions, installed/physical copies, code actually activated and shipped bytes separately. A wrapper can simplify user workflow while keeping implementation modules; a bundled monolith can hide bloat. Recommend the least intervention that truly solves a problem: retain -> standardize -> integrate -> consolidate -> reengineer -> reconceptualize. No blanket package bans.

| ID | Responsibility / overlap | Proposed intervention | Value hypothesis | Trade-off / gate |
|---|---|---|---|---|
| O01 | project templates/role naming | A: standardize profile fragments and mapping | consistency, no empty defaults, existing adoption | mapping drift and maintenance; W01/03 |
| O02 | manifest/lock duplication | A: use native package manager, derive report | avoid second resolver | cannot unify native dependency semantics; W02/06 |
| O03 | repeated schema declarations / codegen | B: shared logical schema + generated static type artifacts | avoid competing definitions | projection subset, actual tsc, no lost semantics; W04 |
| O04 | Zod-like parser/validator and schema compiler | B: existing configured/compiled validator first; compare original specialization | less runtime compiler/init cost possible | transforms/coercion/errors/refinements differ; W04/05 |
| O05 | edge/browser/service validation | B: share schema/validator artifact where appropriate | one authored rule, consistent messages | each trust boundary still enforces; no bypass; W05/07 |
| O06 | GraphQL/REST/tRPC/OpenAPI | B: typed HTTP JSON where simple operation meets need, use specialized query if needed | smaller baseline, fewer transforms | GraphQL selection/resolvers, RPC semantics, cache/auth separate; W05 feature-matched |
| O07 | client data fetching/caching | retain native fetch for basic calls; adapters for TanStack Query etc when cache/retry/cancel needed | no default cache library for simple app | not equivalent to full cache/state behavior; W05 |
| O08 | ORM / query / database driver | B: native provider selection and contract-to-storage proposals | activate only actual storage capability | SQL dialect/joins/transactions/DB integrity cannot be flattened; W05/06/10 |
| O09 | compiler/bundling | retain tsc/native bundler; profile omit bundler when unnecessary | less build setup | runtime stripping not static type checking; W02 |
| O10 | UI frameworks/rendering | baseline native HTML for simple site; framework profile only where needed | fewer deps on simple workload | reactive UI, routing, SSR/accessibility etc genuine needs; later UI comparison |
| O11 | config/telemetry/diagnostics | shared diagnostic envelope and provenance, opt-in instrumentation | predictable debugging, no always-on collector | redaction, overhead, interoperability; W07/08 |
| O12 | test harness duplication | independent common contract/acceptance suite plus native tests | repeatable comparison | test semantics not identical runners; W04/05 |
| O13 | agent prompts and repo maps | shared role metadata + AGENTS.md, native tools | lower discovery friction | maintenance and false confidence, actual agent testing; W03/09 |
| O14 | authorization / security checks | retain established resource-specific enforcement; reuse declarative shape only | preserve safety with consistent policy decisions | no generic homemade policy/crypto; W07 |
| O15 | package/runtime engine tree-shaking | selective provider at planning/package boundary | lower installed and shipped closure | runtime toggle not evidence unused provider removed; W06 |
| O16 | project tracking | lightweight derived GitHub page from approved docs/issues | shared resumption context | static visibility/publicity; no duplicate task DB; review before publish |
| O17 | new language/compiler | explicitly defer | new representation may emerge after evidence | astronomical scope and ecosystem compatibility; no current gate justifies |

## Priority and counterfactual
A first: O01, O02, O09, safe diagnostics and export, plus simple role lookup. B first: O03, O04 with existing optimized alternative, O05 integration. Later: O06–08, O10, O15 only after workload need. O14 is essential protective complexity, never removal target. O17 is a research question not backlog commitment. If a user adds apparently redundant tool, report overlapping capabilities and absent requirement; don't automatically uninstall. If tool offers additional semantics, permit justified extension or profile candidate. In production approved policy may block unreviewed changes; prototype may experiment locally without privilege changes. Document cost to keep adapter/config vs direct native path. Compare package count at same functionality and actual native lock/artifact.

## Why not remove TypeScript, Zod, GraphQL or Drizzle categorically?
Static type checking and arbitrary program logic, runtime parsing/refinements, query execution and storage mapping are different responsibilities. A logical contract can centralize declarations and maybe compile specialized output; it cannot alone implement all those operations. A simple profile may not need those packages at all. A complex profile may justify them; replacement requires matching required semantics and maintenance. We can integrate established tools without shipping them all to every app. This is a proposal backed by Round 2–5 responsibility comparisons, not a live package audit or current-version recommendation.
