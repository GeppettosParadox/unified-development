# Project information architecture

## Comparative analysis

| System | Standardization mechanism | Advantage | Trade-off | Transfer to UD |
|---|---|---|---|---|
| Cargo (rust) | Native package root and conventional source/tests paths | Familiar to Rust users | Imposing an alternative breaks expectations | Preserve native names |
| Python packaging (python) | src vs flat layout | Explicit import/test trade-offs | No one layout fits every library | Provide documented profile choices |
| Go (go-primary) | Modules, packages and conventional internal/cmd | Intent and visibility | Different semantics than npm | Map roles, not folder strings |
| Next.js (next) | File-system routing, reserved file conventions | File location has execution semantics | Forced generic names may break routes | Discover native requirements before apply |
| .NET (dotnet) | Project and publish tooling | Native packaging remains supported | Runtime/platform differences | Export/build through adapter |
| npm scripts (npm) | Named project commands | Widely accessible entry points | May execute arbitrary code | Show commands, never trust unknown scripts by default |
| Backstage (backstage) | Catalog entities and relations | Explicit ownership and systems | Operational overhead, duplication | Borrow small local identity/relationship model, not server requirement |
| Nx (nx) | Project graph | Dependencies visible at scale | Tool-specific ecosystem, index cost | Optional graph after useful baseline |
| ArchUnit/dependency-cruiser (arch, dependency) | Executable relationship rules | Enforce architecture rather than labels | Language and analyzer coverage | Adapter-owned checks, report unsupported |
| LSP/Tree-sitter (lsp-primary, tree-sitter) | Protocol/parsing for symbols | Respects languages | Tool availability and indexing overhead | Later optional semantic lookup, not mandatory dependency |

## Candidate semantic structure

At root, a workspace descriptor owns ecosystem metadata, shared contract references and project identities. Each independent project has an ordinary native build and project descriptor/role mappings (or workspace-owned mappings for adoption, without file relocation). Example semantic roles: entry, source, contract, tests, configuration, persistence, migration, build output and documentation. Optional roles are explicitly absent or unsupported. Some roles are collections (tests); some require ownership/direction/path scope. Do not turn roles into empty directories. One physical file may legitimately serve multiple roles. Namespace stable project IDs independently of mutable paths. A workspace's global schema owns accepted contracts, not every program-local type or database implementation. Distinguish authority, derived artifact and local override.

Example conceptual mapping, not finalized descriptor:

| Role | New TS site | Adopted site | Native executable |
|---|---|---|---|
| entry | src/main.ts | app/start.js | cmd/service/main.go |
| contract | contracts/user.json | shared/models/user.json | generated or source reference |
| tests | tests/ | qa/ | native *_test.go files |
| config | vite.config.ts | settings/build.js | go.mod / native settings |

Actual patterns, cardinality and default naming depend on profile. Generated projects should use a sensible default structure whenever native rules allow it. Deviations need meaningful reasons, not a blanket prohibition; record policy exceptions with owner, scope, reason and expiry where appropriate. Don't label folders as microservices unless independently deployable services are actually intended.

## Discovery & conflict semantics

- Read versioned, validated local metadata; report unknown versions, missing role, ambiguous mapping, stale generated index, out-of-root or link escape. No fallback guess in production that silently redefines authoritative role. Prototype may offer candidates with uncertainty and no writes.
- Manifest is a declaration, not proof. An adapter or independent assertion must check native semantic requirements; a hash only proves bytes against a recorded state.
- Prefer revision-bound generated views or targeted checks; hashing every editable source on each operation is not advised. Distinguish ordinary edits from governance-relevant drift.
- Resolve path safely with project root, path normalization, symlink/reparse checks, case conflicts and races; do not read secrets or generated/vendor directories by default. Prior Round 6 security rules apply. Multiple roles can share files; duplicated declarations with conflicting semantics are diagnosed, not hidden.
- Local role lookup should work without indexing code or sending source elsewhere. Native file search remains accessible; no extra editor extension mandatory. Cache is optional/invalidate on metadata or relevant revision changes.
- Avoid nested lifecycle copies of all folders: shared lifecycle vocabulary is recurring, but apply only at meaningful independently governed boundaries. Nested modules are not separate deployments by definition.

## Ranking of design options, qualitative

Hard fixed layout: high consistency in a single greenfield stack, poor portability/adoption; reject as universal default. Free-form layout: maximal compatibility, poor predictability; keep as unmanaged native fallback. Conventions + explicit mappings: good compatibility and discovery with modest metadata cost; recommend test, not mandate. Full semantic index: more sophisticated queries, expensive upkeep and parser coverage; defer unless role map and native search prove insufficient.
