# Interaction contract and diagnostic design

Source IDs: cli-primary, gnu-primary, no-color, powershell, cobra, clap-primary, python-parser, node-parser, cli-framework, npm, sarif, problem, wcag-primary, semver.

## Compare approaches

| Pattern/tool | Strength | Limitation | Lesson |
|---|---|---|---|
| CLI Guidelines / GNU | Existing conventions, help/version, pipes | Guidelines differ; Windows conventions differ | Predictability before novelty |
| PowerShell approved verbs | Consistent vocabulary | PowerShell-specific semantics | Stable command verbs, not custom names |
| Cobra / clap / argparse / oclif / Node parseArgs | Parsing, validation/help support at different levels | Different runtimes and dependencies; parseArgs is lower-level | Benchmark required functions before adopting parser |
| Native npm scripts | Standard commands | Arbitrary execution and shell differences | Treat script as a capability, not trusted text |
| SARIF | Rich machine-readable static-analysis results | Heavy for everyday CLI output | Export optionally if demanded |
| RFC 9457 | Structured error representation for HTTP APIs | Not a CLI standard | Borrow stable code/detail concepts, not HTTP status codes |
| NO_COLOR and WCAG use-of-color | Avoid color-only information | Not universal accessibility proof | Human text remains intelligible without color |

## Proposed commands (align with existing v0.1 proposal)

| Command | Purpose | Side effects |
|---|---|---|
| ud init PATH --plan / --apply | Preview or create workspace | Only explicit apply writes |
| ud create ID --profile PROFILE --plan / --apply | Choose minimal dependency/profile configuration | Explicit review before write |
| ud inspect PATH --json | Explain roles/project/profile, source of truth | Read only |
| ud validate PATH --json | Check profile and lifecycle rules | Read only by default; executing code needs explicit capability |
| ud status | Summarize state | Read only |
| ud adopt PATH --plan | Detect native layout, propose mapping | Read only |
| ud export PATH --kind source --plan / --apply | Show independent project export | Explicit apply writes to approved destination |

No command names are finalized in this round. The lab implements a tiny subset using Python, not the proposed CLI runtime. Plan and apply are separate; plans must bind to reviewed inputs, detect drift and refuse unintended paths. Idempotence/recovery from partial writes require actual implementation tests. No implicit dependency install, migration or deployment.

Human display should answer: what happened, where, why, next step. Errors have stable code, affected role/path, expected condition and actual safe summary, severity, policy version, optional docs pointer. Distinguish missing/unavailable/unknown/not applicable. Never print secrets, full environment or untrusted ANSI/control strings. Output example:
```text
ROLE_MISSING  contract  projects/site
No accepted contract mapping exists.
Next: review adoption plan; do not promote until resolved.
```
Machine output uses a versioned envelope and deterministic JSON (stdout exclusively if --json); diagnostics/progress on stderr where safe; exit 0 success, 1 policy/validation failure, 2 invalid usage/config, 3 operational failure. For invalid arguments, document whether machine-readable errors are guaranteed; fixture emits argparse usage text to stderr. Do not parse natural-language messages as stable APIs. Explicitly document output schema evolution. Redacted diagnostic mode may reveal stage/provenance, not sensitive data. Trace ID links stages; optional verbose local logs, bounded retention, no telemetry upload by default.

## Proposed release checks
Help and examples work without network; unknown flags rejected; shell-safe paths including spaces; Windows PowerShell and POSIX tested; use no color when redirected or NO_COLOR; machine output deterministic and parsable; no prompts in non-interactive runs; safe cancellation; invalid plan/apply combinations fail; exit status consistent across human/machine; preserve native build/test and no writes on inspect/plan. Test stdout and stderr separately. Check messages with beginner and experienced users. Real execution capability isolation remains Round 6 work.
