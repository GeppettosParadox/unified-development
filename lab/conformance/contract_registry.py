"""M4.2 experimental byte-snapshot registry; no filesystem writer or CLI.
A trusted previous snapshot plus reviewed digest gates a modeled publication.
"""
import hashlib
import json
import re
from schema_subset import admit, load_schema, AdmissionError

INDEX = "registry.json"
MAX_ENTRIES = 128
ID = re.compile(r"[a-z][a-z0-9-]{0,47}", re.ASCII)
RESERVED = re.compile(r"con|prn|aux|nul|com[0-9]|lpt[0-9]", re.ASCII)
VERSION = re.compile(r"(?:0|[1-9][0-9]{0,5})(?:\.(?:0|[1-9][0-9]{0,5})){2}", re.ASCII)
SHA = re.compile(r"[0-9a-f]{64}", re.ASCII)


class RegistryError(ValueError):
    """Stable diagnostic, never emits supplied content or paths."""


def refuse(code):
    raise RegistryError(code)


def canonical(value):
    # Only bounded ASCII registry/plan metadata; no arbitrary JSON canonicalization.
    return (json.dumps(value, sort_keys=True, ensure_ascii=True, separators=(",", ":")) + "\n").encode("ascii")


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def identity(contract_id, version):
    if not isinstance(contract_id, str) or not ID.fullmatch(contract_id) or RESERVED.fullmatch(contract_id):
        refuse("REGISTRY_ID")
    if not isinstance(version, str) or not VERSION.fullmatch(version):
        refuse("REGISTRY_VERSION")
    return (contract_id, version)


def path_for(contract_id, version):
    identity(contract_id, version)
    return f"contracts/{contract_id}/{version}/schema.json"


def empty_registry():
    return {INDEX: canonical({"format": 1, "entries": []})}


def check_schema(raw):
    if not isinstance(raw, bytes):
        refuse("REGISTRY_SCHEMA")
    try:
        admit(raw, extended=True)
    except AdmissionError:
        refuse("REGISTRY_SCHEMA")


def verify(snapshot):
    """Verify complete modeled local registry, not a hostile filesystem scan."""
    if not isinstance(snapshot, dict) or not isinstance(snapshot.get(INDEX), bytes):
        refuse("REGISTRY_INDEX")
    if len(snapshot) > MAX_ENTRIES + 1:
        refuse("REGISTRY_LIMIT")
    try:
        value = load_schema(snapshot[INDEX], exact_numbers=True)
    except AdmissionError:
        refuse("REGISTRY_INDEX")
    if (not isinstance(value, dict) or set(value) != {"format", "entries"}
            or type(value["format"]) is not int or value["format"] != 1
            or not isinstance(value["entries"], list) or canonical(value) != snapshot[INDEX]):
        refuse("REGISTRY_INDEX")
    if len(value["entries"]) > MAX_ENTRIES:
        refuse("REGISTRY_LIMIT")
    entries = {}
    expected = {INDEX}
    for row in value["entries"]:
        if not isinstance(row, dict) or set(row) != {"contractId", "version", "sha256"}:
            refuse("REGISTRY_INDEX")
        key = identity(row["contractId"], row["version"])
        if key in entries:
            refuse("REGISTRY_DUPLICATE")
        sha = row["sha256"]
        if not isinstance(sha, str) or not SHA.fullmatch(sha):
            refuse("REGISTRY_INDEX")
        path = path_for(*key)
        raw = snapshot.get(path)
        if not isinstance(raw, bytes):
            refuse("REGISTRY_MISSING")
        if digest(raw) != sha:
            refuse("REGISTRY_INTEGRITY")
        check_schema(raw)
        entries[key] = row
        expected.add(path)
    if list(entries) != sorted(entries):
        refuse("REGISTRY_ORDER")
    if set(snapshot) != expected:
        refuse("REGISTRY_UNINDEXED")
    return entries


def require_append_only(trusted, candidate):
    old, new = verify(trusted), verify(candidate)
    # Rehashing a changed index/schema pair does not rewrite trusted authority.
    for key, row in old.items():
        if new.get(key) != row or candidate.get(path_for(*key)) != trusted[path_for(*key)]:
            refuse("REGISTRY_BASELINE_CHANGED")
    return len(new) - len(old)


def plan_publish(snapshot, contract_id, version, schema_bytes):
    before = verify(snapshot)
    key = identity(contract_id, version)
    if key in before:
        refuse("REGISTRY_ALREADY_PUBLISHED")
    if len(before) >= MAX_ENTRIES:
        refuse("REGISTRY_LIMIT")
    check_schema(schema_bytes)
    row = {"contractId": contract_id, "version": version, "sha256": digest(schema_bytes)}
    after = canonical({"format": 1, "entries": sorted([*before.values(), row],
                        key=lambda item: (item["contractId"], item["version"]))})
    payload = {"planVersion": 1, "operation": "publish-contract", "beforeSha256": digest(snapshot[INDEX]),
               "entry": row, "schemaPath": path_for(*key), "afterSha256": digest(after)}
    return {**payload, "digest": digest(canonical(payload))}


def review_publish(snapshot, contract_id, version, schema_bytes, reviewed_digest):
    # Builds a separate byte snapshot; never publishes to storage.
    if not isinstance(reviewed_digest, str) or not SHA.fullmatch(reviewed_digest):
        refuse("REGISTRY_REVIEW_REQUIRED")
    plan = plan_publish(snapshot, contract_id, version, schema_bytes)
    if plan["digest"] != reviewed_digest:
        refuse("REGISTRY_PLAN_CHANGED")
    entries = verify(snapshot)
    after = dict(snapshot)
    after[plan["schemaPath"]] = schema_bytes
    after[INDEX] = canonical({"format": 1, "entries": sorted([*entries.values(), plan["entry"]],
                             key=lambda item: (item["contractId"], item["version"]))})
    if digest(after[INDEX]) != plan["afterSha256"] or require_append_only(snapshot, after) != 1:
        refuse("REGISTRY_PLAN_CHANGED")
    return after


def resolve_pin(snapshot, contract_id, version, sha256):
    entries = verify(snapshot)
    key = identity(contract_id, version)
    if key not in entries:
        refuse("REGISTRY_PIN_MISSING")
    if entries[key]["sha256"] != sha256:
        refuse("REGISTRY_PIN_CHANGED")
    return snapshot[path_for(*key)]
