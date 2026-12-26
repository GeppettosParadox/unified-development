# Reproducible local fixtures

Run from repo root:
```sh
python3 research/round-4/fixtures/contracts.py
node research/round-4/fixtures/http-boundary.mjs
```
Prerequisites already installed in tested environment: Python 3.12.16, jsonschema 4.26.0, Pydantic 2.13.4, SQLite 3.55.0 included in Python, Node 24.24.0, Linux x64. No packages fetched or installed. HTTP fixture binds ephemeral loopback only. No real credentials, servers, persistent DB or production files. Temporary files cleaned up.

Observed contract output: PASS 22 reference/candidate/matched expectations; unsupported keyword rejected; coercion difference; duplicate key rejected; annotation behavior; 2 directional breaking witnesses; 4 DB integrity checks; public projection/ownership predicate; rollback; draft isolation/digest drift. HTTP: valid 200, unauthenticated 401, unauthorized valid shape 403, wrong media 415, oversized 413, malformed 400, wrong type 422, extra property 422, absent row 404. Both scripts exited 0.

Limitations: generator is deliberately toy limited subset, not full validator or universal JSON Schema projection; no general semantic-equivalence proof; no actual tsc, only generated type text. Python JSON duplicate hook not wired into Node HTTP fixture; toy auth and body drain, no production hardening or strict UTF-8/numeric parsing. SQL parameterized data on in-memory SQLite only, no DB adapter benchmark. DDL rollback example not universal. Sorted Python JSON digest fixture not JCS, not signing. No timings, no security or license audits, no claim of Windows support. Do not use fixture implementations as production code.
