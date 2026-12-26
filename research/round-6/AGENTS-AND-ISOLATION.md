# Agent and adapter isolation

Model outputs, websites, documents, dependency metadata, repository files and tool results are untrusted data, not authority. OWASP GenAI prompt injection and excessive agency (R6-agent/R6-agent-cheat/R6-agent2) motivate capability limits, external checks and human approval. Prompt safeguards can be useful but cannot guarantee containment. MCP authorization concepts emphasize token audience and authorized resources (R6-mcp); MCP compatibility is optional, not required for the CLI or a guarantee of secure tools.

## Trust boundary

Human intent / trusted policy → agent proposes structured plan → deterministic broker validates format and actual scope/identity → review gate where required → constrained executor with OS-level permissions → resource enforcement → redacted audit. Tool output returns as data. Agent cannot grant itself permissions or treat arbitrary text as authorization. Distinguish proposal from execution; never trust an actor ID or approval flag from generated JSON. No implicit tool loading during inspection, no arbitrary shell from manifests, no arbitrary package/URL fetching, no secret forwarding. Bounded requests, output, time, concurrency and storage. Cancellation, cleanup and failure must be testable.

| Capability | Default | Escalation |
|---|---|---|
| inspect explicitly selected files | scoped read-only, no private metadata export | user expands path scope |
| create new files | plan and exclusive create on approved target | review for existing-file modification |
| run native build/tests | only known trusted project/toolchain, no automatic execution | review external scripts/plugins, constrained runner |
| install packages | no implicit install; explicit selection/lock | review scripts/source and necessary network |
| external network | disabled for untrusted runner | explicit allowlist/egress proxy/target review |
| read secrets | unavailable by default | scoped credential to actual executor, not model |
| database migration / deployment | proposal only | separate trusted operator and reviewed environment |

## Isolation options

- A subprocess or worker thread is not a sandbox. Node permission documentation (R6-nodeperm) explicitly characterizes permissions as protection against mistakes in trusted code, not malicious code isolation. Do not use a JS VM or Node permission model as the sole boundary.
- OS-specific confinement: Linux directory-relative descriptors, exclusive no-follow operations reduce path errors; CWE TOCTOU (R6-cwe), Python fd APIs (R6-fd) and Node FS (R6-nodefs) explain why lexical normalization alone insufficient. Reparse points and reserved paths differ on Windows (R6-windows/R6-paths); no support claim until tested. Reject unknown path behavior; no arbitrary archive extraction, tar member type/size/path checks before staging (R6-zip). Hard links, mounts, concurrent directory renames, case-insensitive aliases and partial writes require separate verification.
- Linux Landlock (R6-landlock) is a kernel capability layer with version-specific limitations; pre-opened descriptors require care. Rootless containers (R6-docker) reduce privileges but share kernel and need verified mount/network/user/resource settings. For malicious workloads use an appropriately isolated VM or separately hardened sandbox with no host credentials/socket/access; assess platform availability and escape risk. If capability unavailable, refuse untrusted execution instead of simulating safety. Windows/macOS native isolation research and empirical tests remain open.
- For trusted CLI generation, no mandatory container runtime. Use native tools for ordinary development with user's explicit action; Project B untrusted code runners are a separate optional high-risk responsibility.
- Network: no egress by default for unknown code; authorized proxy/egress guard must enforce destination at connection time including redirects and DNS, block private/service metadata except explicit legitimate scope, verify actual enforcement. No live network experiment here.
- Files/exports: restrict logical role paths to workspace roots, secure root selection, no follows, explicit allowlists, exclusive creation, artifact inspection; ensure no credentials or private global state embedded. Inspect mode never executes package scripts.

## Future security acceptance

Run actual controlled isolated runner test suite covering denied undeclared reads/writes, network/credentials, unapproved tools, resource exhaustion loops, stop behavior, untrusted text requesting operations and unexpected tool results. Confirm positive allowed workflow still functions, no leakage via logs, no unauthorized artifacts. Test on Windows/Linux, document platform, runtime and policy versions, raw outcomes (redacted). No production sandbox or prompt-injection benchmark in Round 6. Fixture simulates malformed extra agent instruction field and unauthorized grants; no actual model invoked, no live system probed.
