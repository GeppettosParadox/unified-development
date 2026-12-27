# Round 8 documentary verification

Run from a complete repository checkout:

```sh
python research/round-8/verification/verify_blueprint.py
```

Checks actual counts across seven source indexes, exact duplicate URL groups, existence of prior synthesis paths, accepted/proposed ADR statuses, proposed decision/gate/workload IDs, traceability coverage, and relative document links. The script does not validate web link availability, whether a source supports a particular claim, runtime behavior, benchmark statistics, profile correctness, security, legal/licensing status or production readiness. The local run uses a staging tree with exact retrieved source indexes and referenced documents plus the new proposed files. No dependency installs or network service required for the check itself. No new external primary source literature survey in this round.

See [results](results.json).
