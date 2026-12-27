# Round 7 local demonstrations

Run from this directory:
```sh
PYTHONDONTWRITEBYTECODE=1 python lab.py > results-local.json
```
Compare with results.json. Tested on Python 3.12.16 in Linux; no external packages, cloud services or network. Temporary synthetic projects automatically removed. role_cli.py is deliberately read-only and not a production implementation. Use --help to explore it. create --plan returns a zero-write demonstration (not an actual file plan); apply is unsupported. The CLI resolves only one role at a time; validate is a targeted check, not project validation. SHA-256 is for drift demonstration, not signature/authentication. The fixture does not implement safe concurrent filesystem access, complete manifest schema validation, link/reparse-point tests or secret detection. See Round 6 for broader security proposals. Results are synthetic; no human/agent trial or runtime latency measurement.
