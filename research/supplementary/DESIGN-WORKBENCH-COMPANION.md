# Optional design workbench companion

Date: 2026-12-30. Status: supplementary exploration, not a new accepted ADR, core milestone, CLI feature, schema revision or mandatory dependency.

## Purpose
Explore a code-backed UI/UX workflow in a separate project using existing component tooling first. A workbench may bring component review, token exploration, constrained layouts, preview and handoff into a coherent workflow. Branding, visual reference boards and AI-assisted composition are possible later research, not core requirements.

## Boundary
- Unified Development retains authority for its canonical schemas, role mappings, CLI, contract lifecycle, generation and verification. No change to those interfaces or milestones is proposed here.
- The workbench owns its own versioned design documents and component mappings. Its experimental data is not a second authority for product or workspace contracts.
- Use existing Storybook capabilities first; evaluate adapters/extensions for demonstrated gaps; replacement only on evidence. Independently runnable applications must not depend on the workbench.
- Keep local-first operation, portable outputs, optional model providers, and non-destructive adoption. Design expression must not compromise function, accessibility or the user task.
- Follow [modular design and semantic role mapping](MODULAR-DESIGN-AND-ROLE-MAPPING.md) and [engineering constitution](../../docs/ENGINEERING-CONSTITUTION.md). Use framework-native paths and cohesive responsibilities.
- Maintain implementation decisions, module map, fixtures and measured outcomes within the companion project, with only cross-cutting accepted lessons proposed back here. Avoid duplicated standards and cross-repository coupling.
- Any future interoperability contract needs its own reviewed proposal and tests. No integration, benchmark or public artifact is claimed by this note.

The companion is independently managed; private implementation details are intentionally not linked from this public repository. Continue the approved core roadmap unchanged.
