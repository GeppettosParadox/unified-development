"""Reference lab checks of registry snapshot policy and approval gates."""
import copy
import json
import unittest
from pathlib import Path
from contract_registry import (INDEX, RegistryError, canonical, digest, empty_registry,
                               verify, plan_publish, review_publish, require_append_only,
                               resolve_pin, path_for)

ROOT = Path(__file__).resolve().parents[1]
CUSTOMER = (ROOT / "fixtures/customer.schema.json").read_bytes()
ORDER = (ROOT / "fixtures/customer-order.schema.json").read_bytes()


def publish(base, cid="customer", version="1.0.0", raw=CUSTOMER):
    plan = plan_publish(base, cid, version, raw)
    return review_publish(base, cid, version, raw, plan["digest"])


class RegistryTests(unittest.TestCase):
    def code(self, expected, fn, *args):
        with self.assertRaisesRegex(RegistryError, f"^{expected}$"):
            fn(*args)

    def test_deterministic_review_and_no_mutation(self):
        base = empty_registry()
        plan = plan_publish(base, "customer", "1.0.0", CUSTOMER)
        self.assertEqual(plan, plan_publish(base, "customer", "1.0.0", CUSTOMER))
        # Fixed byte vector additionally checked by Node crypto on both hosts.
        self.assertEqual(plan["digest"], "763ee5e4bbcf2179ab9d5a5893e6936f5adf90cb4154fe4069782ebc20034300")
        self.assertEqual(base, empty_registry())
        result = review_publish(base, "customer", "1.0.0", CUSTOMER, plan["digest"])
        self.assertEqual(base, empty_registry())
        self.assertEqual(result[path_for("customer", "1.0.0")], CUSTOMER)
        self.assertEqual(digest(result[INDEX]), plan["afterSha256"])
        self.assertEqual(require_append_only(base, result), 1)

    def test_protect_versions_and_pin_exact_bytes(self):
        first = publish(empty_registry())
        alternate = CUSTOMER + b"\n"  # semantically equal, different source bytes
        for raw in (CUSTOMER, alternate):
            self.code("REGISTRY_ALREADY_PUBLISHED", plan_publish, first, "customer", "1.0.0", raw)
        second = publish(first, version="1.0.1", raw=alternate)
        self.assertEqual(require_append_only(first, second), 1)
        self.assertEqual(resolve_pin(second, "customer", "1.0.0", digest(CUSTOMER)), CUSTOMER)
        self.assertEqual(resolve_pin(second, "customer", "1.0.1", digest(alternate)), alternate)
        self.code("REGISTRY_PIN_CHANGED", resolve_pin, second, "customer", "1.0.1", digest(CUSTOMER))
        self.code("REGISTRY_PIN_MISSING", resolve_pin, second, "customer", "2.0.0", digest(CUSTOMER))

    def test_stale_and_missing_review(self):
        empty = empty_registry()
        plan = plan_publish(empty, "customer", "1.0.0", CUSTOMER)
        self.code("REGISTRY_REVIEW_REQUIRED", review_publish, empty, "customer", "1.0.0", CUSTOMER, "")
        self.code("REGISTRY_PLAN_CHANGED", review_publish, empty, "customer", "1.0.0", CUSTOMER + b"\n", plan["digest"])
        self.code("REGISTRY_PLAN_CHANGED", review_publish, empty, "customer", "2.0.0", CUSTOMER, plan["digest"])
        competing = publish(empty, "order", "1.0.0", ORDER)
        self.code("REGISTRY_PLAN_CHANGED", review_publish, competing, "customer", "1.0.0", CUSTOMER, plan["digest"])

    def test_detect_missing_unindexed_tampered_and_rehashed_baseline(self):
        base = publish(empty_registry())
        path = path_for("customer", "1.0.0")
        changed = dict(base)
        changed[path] += b"\n"
        self.code("REGISTRY_INTEGRITY", verify, changed)
        missing = dict(base); del missing[path]
        self.code("REGISTRY_MISSING", verify, missing)
        self.code("REGISTRY_UNINDEXED", verify, dict(base, unexpected=b"x"))
        # A malicious replacement of both bytes and self-reported hash can be
        # internally consistent but cannot supersede a separately trusted pin.
        index = json.loads(base[INDEX])
        index["entries"][0]["sha256"] = digest(changed[path])
        changed[INDEX] = canonical(index)
        self.assertEqual(len(verify(changed)), 1)
        self.code("REGISTRY_BASELINE_CHANGED", require_append_only, base, changed)
        self.code("REGISTRY_PIN_CHANGED", resolve_pin, changed, "customer", "1.0.0", digest(CUSTOMER))
        self.code("REGISTRY_BASELINE_CHANGED", require_append_only, base, empty_registry())

    def test_invalid_identity_schema_and_index(self):
        for cid in ("../escape", "Customer", "con", "a/b", "a.", "c:"):
            self.code("REGISTRY_ID", plan_publish, empty_registry(), cid, "1.0.0", CUSTOMER)
        for version in ("latest", "01.0.0", "1.0", "1.0.0-beta", "1/0/0", "1000000.0.0"):
            self.code("REGISTRY_VERSION", plan_publish, empty_registry(), "customer", version, CUSTOMER)
        self.code("REGISTRY_SCHEMA", plan_publish, empty_registry(), "customer", "1.0.0", b"{}")
        base = publish(empty_registry())
        index = json.loads(base[INDEX])
        index["entries"].append(copy.deepcopy(index["entries"][0]))
        self.code("REGISTRY_DUPLICATE", verify, dict(base, **{INDEX: canonical(index)}))
        self.code("REGISTRY_INDEX", verify, dict(base, **{INDEX: base[INDEX] + b"\n"}))

    def test_two_independent_consumers_and_registry_order(self):
        empty = empty_registry()
        a = publish(publish(empty, "order", "1.0.0", ORDER), "customer", "1.0.0", CUSTOMER)
        b = publish(publish(empty, "customer", "1.0.0", CUSTOMER), "order", "1.0.0", ORDER)
        self.assertEqual(a, b)
        self.assertEqual(resolve_pin(a, "customer", "1.0.0", digest(CUSTOMER)), CUSTOMER)
        self.assertEqual(resolve_pin(a, "order", "1.0.0", digest(ORDER)), ORDER)


if __name__ == "__main__":
    unittest.main()
