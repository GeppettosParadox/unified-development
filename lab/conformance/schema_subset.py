"""Experimental M4.1 schema admission policy, NOT a production validator.

Use the existing JSON Schema implementation for meta-schema and instance checks.
The policy restrictions are intentionally narrower than Draft 2020-12.
"""
import json
import re
from importlib.metadata import version
from jsonschema import Draft202012Validator
from jsonschema.exceptions import SchemaError

DIALECT = "https://json-schema.org/draft/2020-12/schema"
MAX_BYTES = 65536
MAX_DEPTH = 16
MAX_NODES = 256
MAX_LENGTH = 65536
MAX_ITEMS = 1024
MAX_SAFE_INTEGER = 9007199254740991
DEF_NAME = re.compile(r'[A-Za-z][A-Za-z0-9_-]{0,47}', re.ASCII)



class AdmissionError(ValueError):
    """Stable diagnostic category; no input values or paths."""


def refuse(code):
    raise AdmissionError(code)


def exact_integer(token):
    # Reject -0, decimal and exponent spellings before a lossy numeric conversion.
    if not re.fullmatch(r"0|-?[1-9][0-9]*", token) or len(token) > 17:
        refuse("NUMBER_TOKEN")
    value = int(token)
    if not -MAX_SAFE_INTEGER <= value <= MAX_SAFE_INTEGER:
        refuse("NUMBER_TOKEN")
    return value


def load_schema(raw, *, exact_numbers=False):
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
        options = {"parse_int": exact_integer, "parse_float": exact_integer} if exact_numbers else {}
        value = json.loads(raw.decode("utf-8", errors="strict"), object_pairs_hook=unique,
                           parse_constant=lambda _: refuse("SCHEMA_JSON"), **options)
        # Reject escaped isolated UTF-16 surrogates as well as malformed bytes.
        json.dumps(value, ensure_ascii=False, allow_nan=False).encode("utf-8", errors="strict")
        return value
    except AdmissionError:
        raise
    except (ValueError, RecursionError, OverflowError):
        refuse("SCHEMA_JSON")


def admit(raw, *, extended=False):
    """Return admitted lab validator. Extended subset is explicit, not an adoption."""
    if version("jsonschema") != "4.26.0":
        refuse("REFERENCE_VERSION")
    schema = load_schema(raw, exact_numbers=extended)
    if not isinstance(schema, dict) or schema.get("$schema") != DIALECT:
        refuse("SCHEMA_DIALECT")
    if schema.get("type") != "object":
        refuse("SCHEMA_ROOT")
    nodes = 0
    defs = schema.get("$defs", {}) if extended else {}
    if not isinstance(defs, dict) or any(not DEF_NAME.fullmatch(k) for k in defs):
        refuse("SCHEMA_REFERENCE")

    def walk(node, depth, active=()):
        nonlocal nodes
        nodes += 1
        if depth > MAX_DEPTH or nodes > MAX_NODES:
            refuse("SCHEMA_COMPLEXITY")
        if not isinstance(node, dict):
            refuse("SCHEMA_SHAPE")
        if extended and "$ref" in node:
            if depth == 0 or set(node) != {"$ref"}:
                refuse("SCHEMA_REFERENCE")
            ref = node["$ref"]
            if not isinstance(ref, str) or not ref.startswith("#/$defs/"):
                refuse("SCHEMA_REFERENCE")
            name = ref[len("#/$defs/"):]
            if not DEF_NAME.fullmatch(name) or name not in defs or name in active:
                refuse("SCHEMA_REFERENCE")
            # Count expanded occurrences, not just unique definitions.
            walk(defs[name], depth + 1, (*active, name))
            return
        kind = node.get("type")
        common = {"type"} | ({"$schema"} if depth == 0 else set())
        if extended and depth == 0:
            common.add("$defs")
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
                walk(child, depth + 1, active)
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
        elif extended and kind == "array":
            if set(node) - (common | {"items", "minItems", "maxItems"}):
                refuse("SCHEMA_KEYWORD")
            lo, hi = node.get("minItems", 0), node.get("maxItems")
            if type(lo) is not int or type(hi) is not int or not 0 <= lo <= hi <= MAX_ITEMS:
                refuse("SCHEMA_ARRAY")
            if "items" not in node:
                refuse("SCHEMA_ARRAY")
            walk(node["items"], depth + 1, active)
        elif extended and kind == "integer":
            if set(node) - (common | {"minimum", "maximum"}):
                refuse("SCHEMA_KEYWORD")
            lo, hi = node.get("minimum"), node.get("maximum")
            if (type(lo) is not int or type(hi) is not int
                    or not -MAX_SAFE_INTEGER <= lo <= hi <= MAX_SAFE_INTEGER):
                refuse("SCHEMA_INTEGER")
        elif kind == "boolean" or kind == "null":
            if set(node) - common:
                refuse("SCHEMA_KEYWORD")
        else:
            refuse("SCHEMA_TYPE")
    walk(schema, 0)
    # Reject unsafe or cyclic unused definitions too; depth/node budget includes
    # all expanded occurrences and all declared definitions, not only references.
    for name, definition in defs.items():
        walk(definition, 1, (name,))
    try:
        Draft202012Validator.check_schema(schema)
    except SchemaError:
        refuse("SCHEMA_META")
    return Draft202012Validator(schema)
