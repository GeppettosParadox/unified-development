"""Opt-in M4.1 extended candidate, using established JSON Schema validator."""
import copy
import json
import unittest
from pathlib import Path
from schema_subset import admit, load_schema, AdmissionError, DIALECT, MAX_SAFE_INTEGER

ROOT = Path(__file__).resolve().parents[1]
RAW = (ROOT / "fixtures/customer-order.schema.json").read_bytes()
SCHEMA = json.loads(RAW)
VALUE = {"customerId": "9007199254740993", "lines": [{"sku": "a", "quantity": 1}]}


def encode(value):
    return json.dumps(value, ensure_ascii=False).encode("utf-8")


def shape(prop):
    return {"$schema": DIALECT, "type": "object", "properties": {"p": prop},
            "required": ["p"], "additionalProperties": False}


class ExtendedTest(unittest.TestCase):
    def reject(self, schema, code):
        with self.assertRaisesRegex(AdmissionError, f"^{code}$"):
            admit(encode(schema), extended=True)

    def test_existing_customer_reference_unchanged(self):
        checker = admit((ROOT / "fixtures/customer.schema.json").read_bytes(), extended=True)
        for case in json.loads((ROOT / "fixtures/customer-cases.json").read_bytes()):
            with self.subTest(case=case["id"]):
                self.assertIs(checker.is_valid(case["value"]), case["expected"])

    def test_reused_local_reference_and_bounded_array(self):
        with self.assertRaises(AdmissionError):
            admit(RAW)  # first prototype remains distinct, no silent broadening
        checker = admit(RAW, extended=True)
        valid = [
            VALUE, dict(VALUE, lines=VALUE["lines"] * 3),
            dict(VALUE, replacement={"sku": "other", "quantity": 1000}),
        ]
        invalid = [
            dict(VALUE, lines=[]), dict(VALUE, lines=VALUE["lines"] * 4),
            dict(VALUE, lines={}), dict(VALUE, lines=[{"sku": "a", "quantity": 0}]),
            dict(VALUE, lines=[{"sku": "a", "quantity": 1001}]),
            dict(VALUE, lines=[{"sku": "a", "quantity": True}]),
            dict(VALUE, lines=[{"sku": "a", "quantity": "1"}]),
            dict(VALUE, lines=[{"sku": "a"}]),
            dict(VALUE, lines=[{"sku": "a", "quantity": 1, "extra": "no"}]),
            dict(VALUE, replacement={"sku": "a", "quantity": 0}),
            dict(VALUE, customerId=123),
        ]
        for value in valid:
            self.assertTrue(checker.is_valid(load_schema(encode(value), exact_numbers=True)))
        for value in invalid:
            self.assertFalse(checker.is_valid(load_schema(encode(value), exact_numbers=True)))
        with self.assertRaisesRegex(AdmissionError, "^NUMBER_TOKEN$"):
            load_schema(encode(dict(VALUE, customerId=9007199254740993)), exact_numbers=True)

    def test_numeric_wire_labels_and_integer_boundaries(self):
        cases = json.loads((ROOT / "fixtures/schema-integer-wire-cases.json").read_bytes())
        for case in cases:
            with self.subTest(case=case["id"]):
                if not case["expected"]:
                    with self.assertRaisesRegex(AdmissionError, "^NUMBER_TOKEN$"):
                        load_schema(case["wire"].encode(), exact_numbers=True)
                else:
                    self.assertEqual(str(load_schema(case["wire"].encode(), exact_numbers=True)), case["value"])
        checker = admit(encode(shape({"type": "integer", "minimum": -MAX_SAFE_INTEGER,
                                      "maximum": MAX_SAFE_INTEGER})), extended=True)
        for n in (0, -MAX_SAFE_INTEGER, MAX_SAFE_INTEGER):
            self.assertTrue(checker.is_valid({"p": n}))
        for n in (-MAX_SAFE_INTEGER - 1, MAX_SAFE_INTEGER + 1, True, "1", 1.5):
            self.assertFalse(checker.is_valid({"p": n}))
        # JSON Schema itself accepts integral 1.0; wire policy explicitly refuses.
        self.assertTrue(checker.is_valid({"p": 1.0}))
        with self.assertRaisesRegex(AdmissionError, "^NUMBER_TOKEN$"):
            load_schema(b'{"p":1.0}', exact_numbers=True)

    def test_array_and_integer_admission_fail_closed(self):
        for prop, code in [
            ({"type": "array", "items": {"type": "string"}}, "SCHEMA_ARRAY"),
            ({"type": "array", "maxItems": 3}, "SCHEMA_ARRAY"),
            ({"type": "array", "maxItems": 1025, "items": {"type": "string"}}, "SCHEMA_ARRAY"),
            ({"type": "array", "minItems": 2, "maxItems": 1, "items": {"type": "string"}}, "SCHEMA_ARRAY"),
            ({"type": "array", "maxItems": True, "items": {"type": "string"}}, "SCHEMA_ARRAY"),
            ({"type": "array", "maxItems": 1, "items": True}, "SCHEMA_SHAPE"),
            ({"type": "array", "maxItems": 1, "items": {"type": "string"}, "uniqueItems": True}, "SCHEMA_KEYWORD"),
            ({"type": "array", "maxItems": 1, "items": {"type": "string"}, "prefixItems": []}, "SCHEMA_KEYWORD"),
            ({"type": "integer"}, "SCHEMA_INTEGER"),
            ({"type": "integer", "minimum": True, "maximum": 1}, "SCHEMA_INTEGER"),
            ({"type": "integer", "minimum": 2, "maximum": 1}, "SCHEMA_INTEGER"),
            ({"type": "integer", "minimum": 0, "maximum": MAX_SAFE_INTEGER + 1}, "NUMBER_TOKEN"),
            ({"type": "integer", "minimum": 0, "maximum": 1.0}, "NUMBER_TOKEN"),
            ({"type": "number", "minimum": 0, "maximum": 1}, "SCHEMA_TYPE"),
        ]:
            with self.subTest(code=code, prop=prop):
                self.reject(shape(prop), code)

    def test_reference_admission_and_expansion_budget(self):
        for ref in ("https://example.invalid/x", "file:///x", "#", "#/properties/x",
                    "#/$defs/missing", "#/$defs/line~1x", "#/$defs/%6cine", "#/$defs/line/"):
            candidate = copy.deepcopy(SCHEMA)
            candidate["properties"]["replacement"] = {"$ref": ref}
            with self.subTest(ref=ref):
                self.reject(candidate, "SCHEMA_REFERENCE")
        candidate = copy.deepcopy(SCHEMA)
        candidate["properties"]["replacement"]["description"] = "not a bare reference"
        self.reject(candidate, "SCHEMA_REFERENCE")
        for definitions in [
            {"bad": {"$ref": "#/$defs/bad"}},
            {"a": {"$ref": "#/$defs/b"}, "b": {"$ref": "#/$defs/a"}},
            {"bad": {"$ref": "https://example.invalid/x"}},
            {"bad": {"type": "string", "$id": "urn:x"}},
            {"a/b": {"type": "string"}},
        ]:
            candidate = dict(shape({"type": "string"}), **{"$defs": definitions})
            self.reject(candidate, "SCHEMA_KEYWORD" if "$id" in definitions.get("bad", {}) else "SCHEMA_REFERENCE")
        # A small reference graph expands geometrically; count occurrences.
        defs = {"end": {"type": "string"}}
        previous = "end"
        for i in range(10):
            name = f"n{i}"
            defs[name] = {"type": "object", "properties": {
                "a": {"$ref": f"#/$defs/{previous}"}, "b": {"$ref": f"#/$defs/{previous}"}},
                "required": [], "additionalProperties": False}
            previous = name
        self.reject(dict(shape({"$ref": f"#/$defs/{previous}"}), **{"$defs": defs}), "SCHEMA_COMPLEXITY")


if __name__ == "__main__":
    unittest.main()
