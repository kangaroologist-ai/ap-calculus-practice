"""Make the site's chart data from the v2 charts of this task. Nothing is typed again.

Usage: uv run --with pyyaml python3 build_site_data.py <path of src/roadmap/charts.json>
Reads v2/<chart>.yaml (structure and short English labels), v2/text-en.yaml (English notes and side
lists) and <chart>.yaml (v1.2: the worked example of each leaf that a v2 node absorbs).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import yaml

HERE = Path(__file__).parent
EN = yaml.safe_load((HERE / "v2" / "text-en.yaml").read_text())


def lines(text: str) -> list[str]:
    return [part.strip() for part in text.split("<br>")]


def chart(cid: str) -> dict:
    data = yaml.safe_load((HERE / "v2" / f"{cid}.yaml").read_text())
    old = {n["id"]: n for n in yaml.safe_load((HERE / f"{cid}.yaml").read_text())["nodes"]}
    en = EN[cid]
    notes = en.get("notes", {})
    nodes = []
    for n in data["nodes"]:
        node: dict = {"id": n["id"], "kind": n["kind"], "lines": lines(n["en"])}
        if notes.get(n["id"]):
            node["note"] = notes[n["id"]]
        if n["kind"] == "decision":
            node["ifYes"], node["ifNo"] = n["if_yes"], n["if_no"]
        if n["kind"] in ("action", "loop"):
            node["next"] = n["next"]
        examples = [old[leaf]["example"] for leaf in n.get("from_v1", []) if old.get(leaf, {}).get("example")]
        if examples:
            node["examples"] = examples[:3]
        nodes.append(node)
    start = {"id": data["start"]["id"], "lines": lines(data["start"]["en"])}
    if notes.get(start["id"]):
        start["note"] = notes[start["id"]]
    return {
        "id": cid, "title": data["title"]["en"], "motto": data["motto"]["en"], "start": start, "nodes": nodes,
        "sideTitle": en["side_title"], "side": [{"see": s["see"], "do": s["do"]} for s in en["side"]],
    }


out = {"source": "docs/reviews/2026-12-18-practice-strands/roadmap/v2 (made by build_site_data.py; do not edit by hand)",
       "charts": [chart(c) for c in ("limits", "derivatives", "integrals")]}
target = Path(sys.argv[1])
target.parent.mkdir(parents=True, exist_ok=True)
target.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
print(target, [(c["id"], len(c["nodes"]), sum(n["kind"] == "decision" for n in c["nodes"]), len(c["side"])) for c in out["charts"]])
