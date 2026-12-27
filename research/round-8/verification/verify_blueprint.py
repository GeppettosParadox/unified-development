#!/usr/bin/env python3
"""Check Round 8 documentary traceability on a full repository checkout."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
from urllib.parse import unquote

def verify(root):
    rd = root / "research/round-8"
    trace = json.loads((rd / "TRACEABILITY.json").read_text())
    entries = []
    counts = []
    for record in trace["research"]["rounds"]:
        index = json.loads((root / record["index"]).read_text())
        src = index.get("entries", index.get("sources"))
        assert len(src) == record["entries"], record
        assert (root / record["synthesis"]).is_file(), record
        urls = [s.get("url", s.get("source")) for s in src]
        assert all(isinstance(u, str) and u.startswith(("http://", "https://")) for u in urls)
        entries.extend(urls)
        counts.append(len(src))
    grouped = Counter(entries)
    assert len(entries) == trace["research"]["totalEntries"]
    assert len(grouped) == trace["research"]["distinctLiteralUrls"]
    assert sum(n > 1 for n in grouped.values()) == trace["research"]["repeatedUrlGroups"]
    assert len(entries) - len(grouped) == trace["research"]["duplicateOccurrences"]

    adr_text = (root / "docs/ARCHITECTURAL-DECISIONS.md").read_text()
    adrs = dict(re.findall(r"\| (ADR-\d{4}) \| (Agreed|Proposed) \|", adr_text))
    expected_proposed = {"ADR-0016", "ADR-0017", "ADR-0018", "ADR-0019"}
    assert all(adrs.get(a) == "Proposed" for a in expected_proposed)
    assert len(adrs) == 20
    assert sum(x == "Agreed" for x in adrs.values()) == 16

    entities = {}
    for name, prefix, status in [("decisions","D","proposed"),("gates","G","unverified"),("workloads","W","planned")]:
        records = trace[name]
        ids = {r["id"] for r in records}
        assert len(ids) == len(records)
        for rec in records:
            assert re.fullmatch(prefix + r"\d{2}", rec["id"])
            assert rec["status"] == status
            doc = (root / rec["document"]).read_text()
            assert re.search(r"\| " + rec["id"] + r" \|", doc), rec
        entities[name] = ids
    used = {k:set() for k in entities}
    for rec in trace["recommendations"]:
        assert rec["status"] == "recommendation"
        assert set(rec["adrs"]) <= set(adrs)
        assert set(rec["rounds"]) <= set(range(1,8))
        for name in entities:
            assert set(rec[name]) <= entities[name]
            used[name].update(rec[name])
    assert used["decisions"] == entities["decisions"], used
    assert used["gates"] == entities["gates"], used
    assert used["workloads"] == entities["workloads"], used

    links = []
    for doc in sorted(rd.rglob("*.md")):
        for target in re.findall(r"\]\(([^)]+)\)",doc.read_text()):
            if target.startswith(("https://","http://","#","mailto:")):
                continue
            path = unquote(target.split("#",1)[0])
            dst = (doc.parent / path).resolve()
            assert dst.is_relative_to(root.resolve()), (doc,target)
            assert dst.exists(), (doc,target)
            links.append((doc.relative_to(root).as_posix(),target))
    return {"source_entries":counts,"indexed_entries":len(entries),"distinct_literal_urls":len(grouped),
            "repeated_url_groups":sum(n>1 for n in grouped.values()),"duplicate_occurrences":len(entries)-len(grouped),
            "accepted_adr_count":sum(v=="Agreed" for v in adrs.values()),"proposed_adr_count":sum(v=="Proposed" for v in adrs.values()),
            "decision_records":len(entities["decisions"]),"unverified_gate_records":len(entities["gates"]),
            "planned_workloads":len(entities["workloads"]),"recommendation_records":len(trace["recommendations"]),
            "relative_document_links_checked":len(links),"status":"pass","scope":"documentation integrity only"}

if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[3])
    args=p.parse_args()
    print(json.dumps(verify(args.root.resolve()),sort_keys=True,indent=2))
