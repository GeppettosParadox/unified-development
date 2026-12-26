# Isolated defensive demonstrations

Executed 2026-12-26 on Linux x86_64, Python 3.12.16, SQLite 3.55.0, OpenSSL 3.5.10. Node 24.24.0 observed but not used by these scripts. No packages installed, external network access requested, live agent/model invoked, real data or credentials accessed, or user database modified.

From this directory with prerequisites and normal Python (not -O):

```sh
python workspace.py > local-workspace-results.json
python migration.py > local-migration-results.json
python provenance.py > local-provenance-results.json
```

Do not overwrite checked-in observations. workspace uses Linux directory FD/O_NOFOLLOW/O_EXCL, in a synthetic temporary directory; migration uses stdlib sqlite3 in memory; provenance requires openssl CLI in PATH and creates disposable test keys in a temporary directory. All temporary data removed by context managers. Retained result JSON contains only named cases/expected/observed, version and limitations.

| Fixture | Expected outcomes matched | Summary |
|---|---:|---|
| workspace.py | 34/34 | 32 negative cases rejected and 2 valid creations, supplementary preserved files and outside sentinel assertions |
| migration.py | 13/13 | missing approval, changed SQL, wrong target, stale schema, constraint rollback, data/schema preservation, valid apply and restore |
| provenance.py | 9/9 | signature verification, key mismatch, digest mismatch, altered manifest, untrusted replacement, valid old signature separate from version rule |
| Total | 56/56 | three narrow local demonstrations |

## Important limitations

Workspace path subset ASCII only, conservative portable naming rules not universal; no Windows behavior tested, path use anchored to a trusted open root, no concurrent hostile directory moves, reparse points, mount manipulation, hard-link or crash consistency test; case check is not atomic; file write failure may leave partial file. Mock in-memory authority is single process and uses synthetic actors and fixed time values; no real identity auth, durable replay store, atomic multi-writer plan application or protection against compromised host. Exact grant digest includes fields of small synthetic plan; fixed content, no arbitrary execution. Production approval must bind real target identity and content/command, establish identity outside untrusted data and persist decisions. Extra instruction case is format validation, not model prompt-injection testing.

Migration uses simulated trusted approval digest and target label, schema-only fingerprint, fixed SQL statement, no actual authentication, database name/connection validation, data-sensitive drift, concurrency/failure or storage durability; backup is another in-memory DB, not disaster recovery. No claim for PostgreSQL or other databases. Explicit transaction rollback simulated on constraint violation.

Provenance uses established OpenSSL signing, exact file bytes, generated ephemeral RSA keys and SHA-256. One successful old-version signature deliberately demonstrates insufficient version enforcement by signatures alone. Separate revision predicate illustrative; not persistent update security, trusted clock, revocation, signed TUF metadata, SLSA or production key management. No private keys or signatures retained.

The results are checks of fixture behavior only. Do not interpret as an audit or as proof of secure CLI, real authentication, prompt-injection immunity or production readiness.
