"""Experimental M4.1 schema admission policy, NOT a production validator.

Use the existing JSON Schema implementation for meta-schema and instance checks.
The policy restrictions are intentionally narrower than Draft 2020-12.
"""
import json
from importlib.metadata import version
from jsonschema import Draft202012Validator
from jsonschema.exceptions import SchemaError

DIALECT = "https://json-schema.org/draft/2020-12/schema"
MAX_BYTES = 65536
MAX_DEPTH = 16
MAX_NODES = 256
MAX_LENGTH = 65536


class AdmissionError(ValueError):
    """Stable diagnostic category; no input values or paths."""


def refuse(code):
    raise AdmissionError(code)


def load_schema(raw):
    if len(raw) > MAX_BYTES:
        refuse("SCHEMA_SIZE")

    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                refuse("SCHEMA_DUPLICATE_KEY")
            result[key] = value
        return result

    try:
        value = json.loads(raw.decode("utf-8", errors="strict"), object_pairs_hook=unique,
                           parse_constant=lambda _: refuse("SCHEMA_JSON"))
        # Reject escaped isolated UTF-16 surrogates as well as malformed bytes.
        json.dumps(value, ensure_ascii=False, allow_nan=False).encode("utf-8", errors="strict")
        return value
    except AdmissionError:
        raise
    except (ValueError, RecursionError, OverflowError):
        refuse("SCHEMA_JSON")


def admit(raw):
    """Return an admitted local validator; no reference or network resolution."""
    if version("jsonschema") != "4.26.0":
        refuse("REFERENCE_VERSION")
    schema = load_schema(raw)
    if not isinstance(schema, dict) or schema.get("$schema") != DIALECT:
        refuse("SCHEMA_DIALECT")
    if schema.get("type") != "object":
        refuse("SCHEMA_ROOT")
    nodes = 0

    def walk(node, depth):
        nonlocal nodes
        nodes += 1
        if depth > MAX_DEPTH or nodes > MAX_NODES:
            refuse("SCHEMA_COMPLEXITY")
        if not isinstance(node, dict):
            refuse("SCHEMA_SHAPE")
        kind = node.get("type")
        common = {"type"} | ({"$schema"} if depth == 0 else set())
        if kind == "object":
            allowed = common | {"properties", "required", "additionalProperties"}
            if set(node) - allowed:
                refuse("SCHEMA_KEYWORD")
            props, required = node.get("properties"), node.get("required")
            if (not isinstance(props, dict) or not isinstance(required, list)
                    or any(not isinstance(k, str) for k in required)
                    or len(set(required)) != len(required)
                    or not set(required).issubset(props)
                    or node.get("additionalProperties") is not False):
                refuse("SCHEMA_OBJECT")
            for child in props.values():
                walk(child, depth + 1)
        elif kind == "string" or kind == ["string", "null"]:
            allowed = common | {"minLength", "maxLength", "enum"}
            if set(node) - allowed:
                refuse("SCHEMA_KEYWORD")
            for key in ("minLength", "maxLength"):
                if key in node and (type(node[key]) is not int or not 0 <= node[key] <= MAX_LENGTH):
                    refuse("SCHEMA_LENGTH")
            if node.get("minLength", 0) > node.get("maxLength", MAX_LENGTH):
                refuse("SCHEMA_LENGTH")
            if "enum" in node:
                values = node["enum"]
                if (kind != "string" or not isinstance(values, list) or not values
                        or any(not isinstance(v, str) for v in values)
                        or len(set(values)) != len(values)):
                    refuse("SCHEMA_ENUM")
        elif kind == "boolean" or kind == "null":
            if set(node) - common:
                refuse("SCHEMA_KEYWORD")
        else:
            refuse("SCHEMA_TYPE")
    walk(schema, 0)
    try:
        Draft202012Validator.check_schema(schema)
    except SchemaError:
        refuse("SCHEMA_META")
    return Draft202012Validator(schema)
