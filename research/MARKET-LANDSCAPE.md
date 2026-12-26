# Preliminary ecosystem landscape

Status: documentation-based orientation, not exhaustive market research, source audit, or hands-on benchmark. Sources reviewed in the initial conversation; re-check details during the focused sprint.

| Tool | Relevant capability | Preliminary question | Source |
| --- | --- | --- | --- |
| Cookiecutter | Language-agnostic template generation | Can it support our portable capability-based output without excessive customization? | https://cookiecutter.readthedocs.io/en/stable/README.html |
| Nx | Project and task graphs, caching, architectural boundaries | Could it supply workspace functions while preserving independent exports? | https://nx.dev/docs/getting-started/intro |
| Backstage | Catalog, software templates, developer documentation | Which patterns are useful for a lightweight personal ecosystem? | https://backstage.io/docs/next/overview/what-is-backstage/ |
| Buf | Protobuf compatibility, lint and code generation | What should we learn about compatibility layers and baselines? | https://buf.build/docs/cli/ |
| JSON Schema | Language-neutral JSON contracts and validation vocabulary | Which dialect/subset supports portable contracts, and where are projections needed? | https://json-schema.org/docs |
| Pact | Consumer-driven contract testing | How can declared consumer expectations supplement static compatibility? | https://docs.pact.io/implementation_guides/python/docs/consumer |
| Wasp | Full-stack specification and compilation | Which communication/configuration responsibilities can be consolidated? | https://wasp.sh/docs |
| Encore | Backend primitives, service communication, observability | Which abstractions and selective runtime capabilities are relevant? | https://encore.dev/docs/ts |

## Evidence of problem, not yet evidence of demand for this product

DORA's 2024 report found broad internal developer platform use and mixed delivery outcomes; this supports evaluating developer experience and stability rather than assuming benefits. Source: https://dora.dev/research/2024/dora-report/

## Additional candidates for validation

Copier, Yeoman, Turborepo, Bazel, Rush, Port, Humanitec, CUE, Jsonnet, Ajv, TypeBox, Zod, Valibot, Prisma, Drizzle, Kysely, tRPC, OpenAPI, gRPC, Bun, Deno, Biome, Nix, Dev Containers. Not yet evaluated.

## Next

Create a requirement-by-requirement comparison for Project A before locking its technical architecture. Include user workflow, portability, install/build cost and exceptions. No uniqueness or performance conclusions yet.
