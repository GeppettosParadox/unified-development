"""Portable local schema/registry checks; Linux publication only in temporary fixtures."""
import os
import shutil
import subprocess
import sys
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path

HERE = Path(__file__).resolve().parent


def main():
    expected = {}
    for line in (HERE / "requirements-schema-test.txt").read_text(encoding="utf-8").splitlines():
        if line and not line.startswith("#"):
            name, pinned = line.split("==")
            expected[name] = pinned
    for name, pinned in expected.items():
        try:
            actual = version(name)
        except PackageNotFoundError:
            print(f"DEPENDENCY_MISSING: {name}; use isolated pinned lab environment", file=sys.stderr)
            return 2
        if actual != pinned:
            print(f"DEPENDENCY_VERSION: {name}; expected {pinned}", file=sys.stderr)
            return 2
    node = shutil.which("node")
    if not node:
        print("NODE_UNAVAILABLE", file=sys.stderr)
        return 2
    probe = subprocess.run([node, "--version"], capture_output=True, text=True, check=False)
    if probe.returncode or not probe.stdout.strip().startswith("v24."):
        print("NODE_VERSION: require Node 24", file=sys.stderr)
        return 2
    print(f"ENVIRONMENT: {sys.platform} Python {sys.version.split()[0]} {probe.stdout.strip()}", flush=True)
    env = {**os.environ, "PYTHONUTF8": "1", "PYTHONDONTWRITEBYTECODE": "1",
           "UD_SCHEMA_PYTHON": sys.executable}
    commands = [
        [sys.executable, "test_schema_subset.py", "-v"],
        [sys.executable, "test_schema_extended.py", "-v"],
        [sys.executable, "test_contract_registry.py", "-v"],
        [node, "--test", "schema-integer-wire.test.mjs", "registry-integrity.test.mjs",
         "registry-publication.test.mjs"],
    ]
    for command in commands:
        completed = subprocess.run(command, cwd=HERE, env=env, check=False)
        if completed.returncode != 0:
            print(f"CHECK_FAILED: {Path(command[1]).name}", file=sys.stderr)
            return 1
    # Universal newlines only for process output, never for schema source hashes.
    oracle = subprocess.run([sys.executable, "check_customer.py"], cwd=HERE, env=env,
                            capture_output=True, text=True, encoding="utf-8", check=False)
    if oracle.returncode != 0 or oracle.stdout != (HERE / "results.json").read_text(encoding="utf-8"):
        print("ORACLE_MISMATCH", file=sys.stderr)
        return 1
    print("PASS schema admission, registry review/fixture checks, numeric wire and independent oracle")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
