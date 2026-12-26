"""Narrow, local, boolean-only contract laboratory. Not a production validator."""
import argparse
import hashlib
import importlib.metadata
import json
import math
import os
import platform
import random
import statistics
import subprocess
import sys
import time
from pathlib import Path

SEED = 20261226
SCHEMA = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object", "required": ["name", "age", "active"],
    "additionalProperties": False,
    "properties": {
        "name": {"type": "string", "minLength": 1, "maxLength": 32},
        "age": {"type": "integer", "minimum": 0, "maximum": 120},
        "active": {"type": "boolean"},
    },
}
KEYS = frozenset(SCHEMA["required"])


def candidate(value, mutant=False):
    if not isinstance(value, dict) or value.keys() != KEYS:
        return False
    name, age, active = value["name"], value["age"], value["active"]
    integer = type(age) is int or (type(age) is float and math.isfinite(age) and age.is_integer())
    if mutant:  # intentionally broken negative control
        integer = integer or isinstance(age, bool)
    return (isinstance(name, str) and 1 <= len(name) <= 32
            and integer and 0 <= age <= 120 and type(active) is bool)


def make_validator(variant):
    if variant == "reference":
        from jsonschema import Draft202012Validator
        Draft202012Validator.check_schema(SCHEMA)
        return Draft202012Validator(SCHEMA).is_valid
    if variant == "candidate":
        return candidate
    if variant == "mutant":
        return lambda value: candidate(value, mutant=True)
    raise ValueError("unknown variant")


def corpus():
    rng = random.Random(SEED)
    base = {"name": "A", "age": 0, "active": False}
    cases = [
        ("base", base, True), ("upper", {**base, "age": 120}, True),
        ("integral-float", {**base, "age": 1.0}, True),
        ("unicode-boundary", {**base, "name": "😀" * 32}, True),
        ("unicode-overflow", {**base, "name": "😀" * 33}, False),
        ("empty", {**base, "name": ""}, False),
        ("bool-age", {**base, "age": True}, False),
        ("float-age", {**base, "age": 1.5}, False),
        ("string-age", {**base, "age": "1"}, False),
        ("below", {**base, "age": -1}, False),
        ("above", {**base, "age": 121}, False),
        ("extra", {**base, "private": "synthetic"}, False),
        ("missing", {"name": "A", "age": 0}, False),
        ("not-object", [], False), ("null", None, False),
        ("not-boolean", {**base, "active": 1}, False),
    ]
    for i in range(256):
        valid = {"name": rng.choice(["a", "é", "😀"]) * rng.randint(1, 32),
                 "age": rng.randint(0, 120), "active": rng.choice([True, False])}
        cases.append((f"generated-valid-{i}", valid, True))
        bad = dict(valid)
        fault = i % 7
        if fault == 0: bad["age"] = True
        elif fault == 1: bad["age"] = -1
        elif fault == 2: bad["age"] = 121
        elif fault == 3: bad["name"] = ""
        elif fault == 4: bad["name"] = "z" * 33
        elif fault == 5: bad["extra"] = 1
        else: del bad["active"]
        cases.append((f"generated-invalid-{i}", bad, False))
    return cases


def digest(data):
    return hashlib.sha256(json.dumps(data, ensure_ascii=True, sort_keys=True,
                                     allow_nan=False).encode()).hexdigest()


def workload(label):
    return [case for case in corpus() if label == "mixed"
            or (label == "valid" and case[2]) or (label == "invalid" and not case[2])]


def worker(variant, label, preflight=False):
    start = time.perf_counter_ns()
    validate = make_validator(variant)
    initialization_ns = time.perf_counter_ns() - start
    cases = workload(label)
    values = [v for _, v, _ in cases]
    verdicts = [bool(validate(v)) for v in values]
    mismatches = [name for (name, _, expected), got in zip(cases, verdicts) if expected != got]
    if mismatches or preflight or variant == "mutant":
        return {"mismatches": mismatches, "verdict_digest": digest(verdicts), "timed": False}
    expected_sum = sum(verdicts)
    for _ in range(3):
        assert sum(validate(v) for v in values) == expected_sum
    loops = 10
    start_cpu = time.process_time_ns()
    start = time.perf_counter_ns()
    count = 0
    for _ in range(loops):
        count += sum(validate(v) for v in values)
    elapsed = time.perf_counter_ns() - start
    cpu_ns = time.process_time_ns() - start_cpu
    assert count == expected_sum * loops
    peak_rss_kib = None
    if sys.platform.startswith("linux"):
        import resource
        peak_rss_kib = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    return {"mismatches": [], "verdict_digest": digest(verdicts), "timed": True,
            "operations": len(values) * loops, "elapsed_ns": elapsed, "cpu_ns": cpu_ns,
            "initialization_ns": initialization_ns, "peak_rss_kib": peak_rss_kib}


def launch(variant, label, preflight=False):
    start = time.perf_counter_ns()
    p = subprocess.run([sys.executable, str(Path(__file__).resolve()), "--worker",
                        variant, label] + (["--preflight"] if preflight else []), capture_output=True, text=True, timeout=60, check=True)
    result = json.loads(p.stdout)
    result["process_wall_ns"] = time.perf_counter_ns() - start
    return result


def summarize(values):
    quartiles = statistics.quantiles(values, n=4, method="inclusive")
    return {"median": statistics.median(values), "min": min(values), "max": max(values),
            "q1": quartiles[0], "q3": quartiles[2]}


def run():
    if not __debug__:
        raise RuntimeError("Do not disable assertions for laboratory runs")
    # Full corpus correctness check before benchmarking either implementation.
    checks = {v: launch(v, "mixed", preflight=True) for v in ["reference", "candidate", "mutant"]}
    assert checks["reference"]["mismatches"] == checks["candidate"]["mismatches"] == []
    assert checks["reference"]["verdict_digest"] == checks["candidate"]["verdict_digest"]
    assert checks["mutant"]["mismatches"] and not checks["mutant"]["timed"]
    rng = random.Random(SEED + 1)
    raw, summary = [], {}
    for label in ("valid", "invalid", "mixed"):
        pairs = []
        for pair in range(7):
            order = ["reference", "candidate"]
            rng.shuffle(order)
            results = {}
            for variant in order:
                result = launch(variant, label)
                assert result["timed"] and not result["mismatches"]
                raw.append({"workload": label, "pair": pair, "variant": variant,
                            "order": order, **result})
                results[variant] = result
            assert results["reference"]["verdict_digest"] == results["candidate"]["verdict_digest"]
            pairs.append(results)
        summary[label] = {
            variant: {metric: summarize([p[variant][metric] / divisor(p[variant]) for p in pairs])
                      for metric, divisor in [
                          ("elapsed_ns", lambda p: p["operations"]),
                          ("cpu_ns", lambda p: p["operations"]),
                          ("initialization_ns", lambda p: 1),
                          ("process_wall_ns", lambda p: 1)]}
            for variant in ("reference", "candidate")}
        summary[label]["paired_reference_over_candidate_elapsed_ratio"] = summarize([
            p["reference"]["elapsed_ns"] / p["candidate"]["elapsed_ns"] for p in pairs])
        for variant in ("reference", "candidate"):
            rss = [p[variant]["peak_rss_kib"] for p in pairs]
            summary[label][variant]["peak_rss_kib"] = summarize(rss) if None not in rss else None
    return {"status": "exploratory-only", "seed": SEED, "schedule_seed": SEED + 1,
            "script_sha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
            "schema_digest": digest(SCHEMA), "corpus_digest": digest(corpus()),
            "case_count": len(corpus()), "correctness": checks,
            "environment": {"python": platform.python_version(), "jsonschema": importlib.metadata.version("jsonschema"),
                            "architecture": platform.machine(), "system": platform.system(),
                            "kernel": platform.release(), "logical_cpu_count_visible": os.cpu_count()},
            "warmups_per_worker": 3, "loops_per_worker": 10, "pairs_per_workload": 7,
            "summary": summary, "raw": raw,
            "limitations": ["boolean validity only; no error paths, parsing, codegen or production features",
                            "handwritten fixed-schema candidate versus general Python validator",
                            "shared virtual host; affinity and competing load uncontrolled",
                            "batch average, not individual request latency; process wall includes interpreter and IPC",
                            "peak RSS includes interpreter, dependencies and warmups; not allocator-level profiling",
                            "no confidence interval, no cross-machine generalization"]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--worker", nargs=2)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--preflight", action="store_true")
    args = parser.parse_args()
    if args.worker:
        print(json.dumps(worker(*args.worker, preflight=args.preflight)))
    else:
        result = run()
        if args.output:
            args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
        print(json.dumps({k: v for k, v in result.items() if k not in ("raw", "correctness")}, indent=2))
