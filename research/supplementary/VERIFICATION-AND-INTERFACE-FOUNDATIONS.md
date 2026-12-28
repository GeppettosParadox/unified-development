# Verification and interface foundations — candidate research

Date: 2026-12-28. Status: supplementary proposal to the existing lab and optional future toolkit. No new dependency, package, project, gate, test result or implementation is asserted. See [human-centric engineering](HUMAN-CENTRIC-ENGINEERING.md), [research methodology](../RESEARCH-METHODOLOGY.md), [lab foundation](../../lab/README.md), and [delivery roadmap](../round-8/DELIVERY-ROADMAP.md).

## 1. Verification: match checks to the declared project

A passing build establishes only that a build succeeded. Human-facing verification asks whether actual interactions accomplish their intended outcomes. Use independent acceptance criteria, established deterministic tools and optionally AI-assisted exploratory review. Do not require both a browser harness and all possible tests for every static site. Select checks according to capabilities, consequence, lifecycle and platform. An inaccessible UI may render, and a valid request may cause an unauthorized operation.

| Layer | Examples of checks |
| --- | --- |
| Architecture | role maps, import/dependency boundaries, explicit exceptions and package closure |
| Static and unit | native types, lint, functions, negative cases and invariants |
| Contract and integration | request/response, public field projections, errors, cancellation, mock/real adapter equivalence, persistence |
| Component | state transition, focus, labels, invalid input, loading/error/empty behavior |
| User workflow | browser-driven click, keyboard/touch equivalent, navigation, reload, persisted results |
| Responsive/visual | viewport/orientation, overflow, content clipping, approved screenshot differences, reduced motion |
| Accessibility | semantics, keyboard/focus, contrast, appropriate human and assistive-technology review |
| Performance | input-to-paint, frame timing, startup, CPU/memory, resource/bundle measurements |
| Resilience/security | failure/retry, duplicate actions, malformed data, permission boundaries, interrupted recovery |
| Human usability | task success, discoverability, cognitive burden, qualitative feedback and design judgment |

M2 verified one static heading and one relocated React heading via a real browser, not complete interaction workflows; M2 CLI test groups and independent contract fixture remain existing evidence. No actual UI behavior suite or separate browser sandbox is implemented yet.

### Smallest useful lab extension

After the owner trial, select one representative workflow, e.g. create a synthetic task through a dialog. Write acceptance cases independently of candidate implementation. Use an isolated local app with synthetic fixtures and explicit mock services; start and stop controlled processes, use a fresh browser profile, prevent access to real credentials, payments, production data or unrelated services, limit network and execution scope. Local DevTools or a browser automation tool may be evaluated against the existing lab; no automatic dependency selection is implied.

Illustrative acceptance cases (all unrun):
- Opening the dialog by mouse or keyboard changes visible state and focus; escape/close works appropriately and restores focus.
- Valid input creates precisely one task; required-field or invalid input creates none. Loading state prevents unintended duplicate submissions.
- A modeled server failure gives meaningful feedback without losing input; retry has defined semantics.
- New item appears in the correct list and survives a reload if persistence is declared; read-only UI cannot perform mutation.
- Narrow viewport, keyboard-only, reduced-motion mode and expected focus behavior are checked; real touch/assistive technology testing is separate.
- No unexpected console errors, network calls outside fixture scope or sensitive artifact capture. Record the expected failures as well as successes.

A deliberately broken implementation should fail relevant checks. Use fixture/seed/version, expected and actual state, browser/env and trace/screenshot metadata. Visual assertions can identify regression, clipping or contrast issues; they cannot establish aesthetic merit or prove usability. Avoid reporting a skipped scenario as successful. Regression screenshots should be reviewed rather than auto-approved. AI may propose cases or inspect screenshots, but cannot serve as the sole oracle or independently approve its own implementation. Record actual user test evidence separately.

## 2. Interface toolkit: optional, headless and personal-first

The developer wants to combine domain evidence, reusable engineering primitives, personal design direction and the project brief to build lightweight, working prototypes. Study existing standards, platform conventions, libraries and human behavior before adding a component. Prefer ordinary native HTML/CSS/browser features and existing accessible tools where they suffice. A reusable component should preserve its declared semantics and state behavior while allowing visual variation; the user chooses style and composition. No mandate to replace React, CSS, framework styles, gestures or established component libraries.

| Responsibility | Candidate examples | Evidence |
| --- | --- | --- |
| Primitives | native buttons/inputs/links, surfaces, layout containers | semantic correctness, no redundant wrapper |
| Behavior | focus, keyboard, pointer/touch, state, errors, loading | deterministic interaction and state checks |
| Composition | forms, dialogs, drawers, cards, tabs, responsive navigation | user-flow, responsive and accessibility checks |
| Tokens | spacing, type, color, radius, elevation, motion timing | contrast, consistency and override behavior |
| Appearance | minimal, glass/neumorphic-inspired, modular/bento compositions | separate visual tests and human preference; not universal design standards |
| Domain patterns | search/filter, detail views, comparisons, listings | brief and domain research, use cases, constraints |

Cards and bento composition can reuse functions but are not identical patterns. Aesthetic trends are candidate treatments only; evaluate clarity, contrast and appropriateness, not popularity. A drawer can retain a reusable interaction/focus contract without imposing one visual appearance. Gestures must have appropriate alternatives; expect different input modalities and operating systems rather than imposing a single interaction. Motion should serve feedback/orientation, honor reduced-motion settings, and avoid obstructing tasks. Measure objective aspects where possible (frame time, responsiveness, task completion, error rate); subjective preference and genuine usability require people. A browser emulation is not a substitute for real devices and assistive technology.

### Illustrative rapid prototype: housing search

Hypothetical use case, no product built. Record the brief and intended users, investigate domain sources and existing flows, identify assumptions versus justified requirements, compare search/filter/list/detail and mobile navigation, select a personal style, build a small accessible prototype with synthetic data, run applicable tests, review visually and with a human, deliver normal portable source plus documented rationale. If a component proves reusable, propose it for the toolkit only after isolated functional and visual review. Never use real personal data or publish a listing or transaction during tests. Domain research informs the design; competitor patterns or trends do not automatically become the correct approach. Existing intellectual property and brand assets are not presumed available for copying.

Personal toolkit evolution: retain verified component behavior, test cases, design tokens, usage examples, limitations and versioned change reasons. Keep source readable and independently consumable; no proprietary AI runtime or design-tool account. A manual developer, one AI or several agents can use it through the same documented contracts and tests. No compulsory style, mandatory large library, automatic learning, or AI-specific language.

## 3. Priorities and adoption gates

| Timing | Candidate / scope |
| --- | --- |
| Now | Preserve M2 baseline, Windows restrictions and owner pilot; no scope change |
| M3 | Owner performs a simple manual task first; record confusing steps, broken expectations and human review |
| After owner evidence | Consider one small interaction fixture for the existing lab, using native/browser automation and minimal extras |
| M4–M6 or separately approved increment | Expand applicable regression, contract and integration checks; retain existing release gates; avoid tying Project A to a dependent UI toolkit |
| Later optional UI increment | Select one genuinely repeated component or layout need; compare reuse/composition vs established library; measure cost, usability, accessibility and maintenance |
| Deferred | Full component system, universal gestures/motion library, creative automation, design trend catalog exhaustiveness, swarms, generic UI engine |

Do not use prototype completeness or screenshot appearance as a production claim. Adopt new modules only when actual need, functional coverage, native independence, accessibility assessment, maintainability, dependency/cost analysis, licensing and review justify it. Architectural decisions remain explicitly proposed until accepted. Negative results, failed approaches and meaningful limitations stay in the knowledge base.
