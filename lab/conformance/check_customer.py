"""Independent reference oracle; intentionally not an application benchmark."""
import json
from pathlib import Path
from importlib.metadata import version
from hashlib import sha256
from jsonschema import Draft202012Validator

root = Path(__file__).resolve().parents[1]
schema_path = root / "fixtures/customer.schema.json"
case_path = root / "fixtures/customer-cases.json"
schema = json.loads(schema_path.read_text(encoding="utf-8"))
cases = json.loads(case_path.read_text(encoding="utf-8"))
assert version("jsonschema") == "4.26.0", "Reference tool version differs; review before comparing."
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema)
assert len({c["id"] for c in cases}) == len(cases)
assert all(type(c["expected"]) is bool for c in cases)
results = [{"id": c["id"], "expected": c["expected"], "actual": validator.is_valid(c["value"])} for c in cases]
failures = [r for r in results if r["actual"] != r["expected"]]
print(json.dumps({
    "scope": "fixture-only validation reference",
    "validator": "jsonschema Draft202012Validator",
    "version": version("jsonschema"),
    "schema_sha256": sha256(schema_path.read_bytes()).hexdigest(),
    "cases_sha256": sha256(case_path.read_bytes()).hexdigest(),
    "cases":len(results), "passed":len(results)-len(failures),
    "failures":failures, "results":results
}, indent=2, sort_keys=True))
raise SystemExit(bool(failures))
