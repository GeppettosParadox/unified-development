"""Private stdin/stdout bridge for the disposable publication test only."""
import base64
import json
import sys

from contract_registry import RegistryError, empty_registry, plan_publish, review_publish, verify, resolve_pin, require_append_only


def encode(snapshot):
    return {path: base64.b64encode(raw).decode("ascii") for path, raw in snapshot.items()}


def main():
    raw = sys.stdin.buffer.read(1024 * 1024 + 1)
    if len(raw) > 1024 * 1024:
        raise ValueError("Request too large")
    request = json.loads(raw)
    op = request["op"]
    if op == "empty":
        return encode(empty_registry())
    snapshot = {path: base64.b64decode(raw, validate=True)
                for path, raw in request["files"].items()}
    if op == "verify":
        return len(verify(snapshot))
    if op == "resolve":
        return base64.b64encode(resolve_pin(snapshot, request["id"], request["version"],
                                           request["sha256"])).decode("ascii")
    if op == "baseline":
        trusted = {path: base64.b64decode(raw, validate=True) for path, raw in request["trusted"].items()}
        return require_append_only(trusted, snapshot)
    args = (snapshot, request["id"], request["version"],
            base64.b64decode(request["schema"], validate=True))
    if op == "plan":
        return plan_publish(*args)
    if op == "review":
        return encode(review_publish(*args, request["digest"]))
    raise ValueError("Unknown operation")


if __name__ == "__main__":
    try:
        result = {"ok": True, "data": main()}
    except RegistryError as error:
        result = {"ok": False, "code": str(error)}
    except (KeyError, TypeError, ValueError):
        result = {"ok": False, "code": "FIXTURE_REQUEST"}
    print(json.dumps(result, separators=(",", ":")))
