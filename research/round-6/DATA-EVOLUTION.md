# Data evolution and recovery

Three different operations: approve logical contract, apply database migration, deploy consumer. Each has different scope, identity, constraints and rollback; no mode switch automatically authorizes any of them. ADR-0011 remains in force. The CLI initially produces proposals only, and may report unsupported database capabilities.

## Migration plan content

Target identity (environment, native provider and instance/schema ID derived from trusted connection), source version/schema fingerprint, intended version, exact reviewed native migration artifact/digest, expected effects and impacted consumers, compatibility direction, data volume estimates, downtime/locks, transaction boundaries, integrity checks, backup/restore rehearsal, rollout/rollback/forward-fix plan, reviewers, required privileges, time window and monitoring. Never log connection strings or embed secrets. Read-only schema inspection separately scoped. A schema hash alone misses data drift; verify preconditions (data null/duplicate/orphan counts, revision/ledger, running application compatibility, and migration status) inside appropriate lock/transaction where possible. Avoid approval based on outdated statistics.

### Patterns

- Expand–migrate/backfill–contract: add compatible structure first, deploy consumers that handle old/new, backfill verified/bounded batches and monitor consistency, retire old consumers, then submit independent approval for removal. Prisma demonstrates expand/contract (R6-expand); native semantics and deployment coordination still matter. Double-writes and sync introduce complexity; use only when necessary.
- Transactional migration where supported: explicit transaction semantics, failure and rollback tests. Not all dialects/DDL operations are transactional; locks/rewrites vary (R6-migration). SQLite supports transaction and integrity checks (R6-sqlite/R6-sqlite-pragma); do not extrapolate to PostgreSQL or production concurrency.
- Backup and restore: backup existence isn't recovery proof. SQLite online backup copies into separate DB (R6-sqlite-backup); PostgreSQL PITR depends on correct base backup and WAL history (R6-backup). Practice recovery to isolated destination; verify data/metadata and expected recovery time/point objectives. Restore can lose subsequent writes, so forward fix may be preferable. Do not restore real production database automatically. Keep data and schema retention, access and encryption under appropriate local controls.
- Limit blast radius: separate least-privilege app identity and migration executor; no broad DB admin creds in CLI or prototype. Use database integrity constraints even when schema validator succeeds. Explicit environment targeting and reviewed credentials. For nontransactional migrations track progress and require tested recovery before execution.

## Verification matrix

| Check | Before migration | After or failure |
|---|---|---|
| revision and target | exact, current, explicitly reviewed | ledger updated once, correct target only |
| schema/data | expected schema plus rows meet preconditions | integrity, counts/invariants and application checks |
| compatibility | old/new producers and readers, data shape | actual mixed-version tests |
| recovery | isolated backup rehearsal, documented RPO/RTO | failure rollback or controlled forward fix/recovery |
| workload | lock/timeout and load plan | record latency/errors and monitoring |
| approval | migration separate from schema/deploy | no silent retry/destructive action |

Fixture: separate in-memory databases A/B, reviewed fixed additive statement, digest acts only as simulated trusted approval (not authentication). Checks include absent approval, changed SQL, incorrect target, stale schema, rollback after constraint failure, preserved row/schema, valid apply, stale replay, isolated backup/restore. No durable state, concurrency/locking benchmark, remote database, production restore, full data drift protection, or actual migration engine. Target ID simulated; digest not private signed token. No user database touched.
