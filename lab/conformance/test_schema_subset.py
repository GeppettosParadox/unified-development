"""Labeled schema-admission cases and existing independent instance oracle."""
import copy
import json
import unittest
from pathlib import Path
from schema_subset import admit, AdmissionError, DIALECT, MAX_DEPTH, MAX_BYTES

ROOT = Path(__file__).resolve().parents[1]
RAW = (ROOT / "fixtures/customer.schema.json").read_bytes()
CUSTOMER = json.loads(RAW)


def encode(value):
    return json.dumps(value, ensure_ascii=False).encode("utf-8")


class SubsetTest(unittest.TestCase):
    def test_existing_customer_cases(self):
        validator = admit(RAW)
        cases = json.loads((ROOT / "fixtures/customer-cases.json").read_bytes())
        self.assertEqual(len(cases), 26)
        for case in cases:
            with self.subTest(case=case["id"]):
                self.assertIs(validator.is_valid(case["value"]), case["expected"])

    def test_nested_closed_object_and_boolean(self):
        schema = copy.deepcopy(CUSTOMER)
        schema["properties"]["contact"] = {
            "type": "object", "properties": {"active": {"type": "boolean"}},
            "required": ["active"], "additionalProperties": False,
        }
        checked = admit(encode(schema))
        data = {"id": "c1", "name": "Alex", "status": "active", "contact": {"active": True}}
        self.assertTrue(checked.is_valid(data))
        for contact in ({"active": 1}, {}, {"active": True, "extra": 0}):
            self.assertFalse(checked.is_valid(dict(data, contact=contact)))

    def test_refuse_unsupported_vocabulary(self):
        for key, value in [
            ("$ref", "https://example.invalid/schema"), ("$defs", {}), ("$id", "urn:test"),
            ("format", "email"), ("default", "x"), ("pattern", ".*"),
            ("anyOf", []), ("oneOf", []), ("allOf", []), ("if", {}),
            ("unevaluatedProperties", False), ("custom", True),
        ]:
            schema = copy.deepcopy(CUSTOMER)
            schema["properties"]["name"][key] = value
            with self.subTest(key=key), self.assertRaisesRegex(AdmissionError, "^SCHEMA_KEYWORD$"):
                admit(encode(schema))

    def test_refuse_invalid_candidate_shapes(self):
        cases = [
            ("dialect", {"$schema": "http://json-schema.org/draft-07/schema#", "type": "object"}, "SCHEMA_DIALECT"),
            ("root", {"$schema": DIALECT, "type": "string"}, "SCHEMA_ROOT"),
            ("open", dict(CUSTOMER, additionalProperties=True), "SCHEMA_OBJECT"),
            ("implicit-open", {k:v for k,v in CUSTOMER.items() if k != "additionalProperties"}, "SCHEMA_OBJECT"),
            ("unknown-required", dict(CUSTOMER, required=["unknown"]), "SCHEMA_OBJECT"),
            ("duplicate-required", dict(CUSTOMER, required=["id", "id"]), "SCHEMA_OBJECT"),
        ]
        for name, prop, code in [
            ("array", {"type": "array"}, "SCHEMA_TYPE"),
            ("number", {"type": "number"}, "SCHEMA_TYPE"),
            ("integer", {"type": "integer"}, "SCHEMA_TYPE"),
            ("bool-schema", True, "SCHEMA_SHAPE"),
            ("bad-union", {"type": ["string", "boolean"]}, "SCHEMA_TYPE"),
            ("bad-length", {"type": "string", "maxLength": True}, "SCHEMA_LENGTH"),
            ("contradiction", {"type": "string", "minLength": 2, "maxLength": 1}, "SCHEMA_LENGTH"),
            ("duplicate-enum", {"type": "string", "enum": ["x", "x"]}, "SCHEMA_ENUM"),
        ]:
            schema = copy.deepcopy(CUSTOMER)
            schema["properties"]["name"] = prop
            cases.append((name, schema, code))
        for name, schema, code in cases:
            with self.subTest(name=name), self.assertRaisesRegex(AdmissionError, f"^{code}$"):
                admit(encode(schema))

    def test_duplicate_utf8_and_limits(self):
        for raw, code in [
            (b'{"type":"object","type":"string"}', "SCHEMA_DUPLICATE_KEY"),
            (b'{"a":1,"\\u0061":2}', "SCHEMA_DUPLICATE_KEY"),
            (b'{"value":NaN}', "SCHEMA_JSON"),
            (b'{"value":1e999}', "SCHEMA_JSON"),
            (br'{"value":"\ud800"}', "SCHEMA_JSON"),
            (b'{"value":' + b'9' * 5000 + b'}', "SCHEMA_JSON"),
            (b'\xff', "SCHEMA_JSON"),
            (b" " * (MAX_BYTES + 1), "SCHEMA_SIZE"),
        ]:
            with self.subTest(code=code), self.assertRaisesRegex(AdmissionError, f"^{code}$"):
                admit(raw)
        child = {"type": "string"}
        for _ in range(MAX_DEPTH + 1):
            child = {"type": "object", "properties": {"n": child}, "required": [], "additionalProperties": False}
        with self.assertRaisesRegex(AdmissionError, "^SCHEMA_COMPLEXITY$"):
            admit(encode(dict(child, **{"$schema": DIALECT})))
        wide = dict(CUSTOMER, properties={f"p{i}": {"type": "string"} for i in range(256)}, required=[])
        with self.assertRaisesRegex(AdmissionError, "^SCHEMA_COMPLEXITY$"):
            admit(encode(wide))


if __name__ == "__main__":
    unittest.main()
