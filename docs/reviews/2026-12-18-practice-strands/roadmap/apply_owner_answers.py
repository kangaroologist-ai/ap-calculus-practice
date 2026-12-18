"""Apply the owner's answers G2 to G9 (plan.md, 2026-12-18) to the v1.1 charts in v1.1/.

Usage: uv run --with pyyaml python3 apply_owner_answers.py
Changes: G6 - the ∞ − ∞ leaf leaves the limits chart; G5 - the three-question card is the root of
the integrals chart and the kinds of integral become side entries. The derivatives chart is unchanged.
"""
from __future__ import annotations

import json
import shutil
from pathlib import Path

import yaml

HERE = Path(__file__).parent
SRC = HERE / "v1.1"


def save(chart: str, data: dict, routes: dict) -> None:
    text = yaml.safe_dump(data, allow_unicode=True, sort_keys=False, width=200)
    (HERE / f"{chart}.yaml").write_text(f"# v1.2: v1.1 plus the owner's answers G2 to G9 (../plan.md)\n{text}")
    (HERE / f"{chart}-routes.json").write_text(json.dumps(routes, ensure_ascii=False, indent=1) + "\n")


# limits: G6 "从图里删除"
data = yaml.safe_load((SRC / "limits.yaml").read_text())
routes = json.loads((SRC / "limits-routes.json").read_text())
data["nodes"] = [n for n in data["nodes"] if n["id"] != "L_rewrite"]
for n in data["nodes"]:
    if n["id"] == "LX":
        n["branches"] = [b for b in n["branches"] if b["to"] != "L_rewrite"]
for rid in [r for r, path in routes["routes"].items() if "L_rewrite" in path]:
    routes["routes"].pop(rid)
    routes["unrouted"][rid] = "∞ − ∞ form: not assessed on the AP exam (CED LIM-4.A.1); the leaf was removed by the owner (G6)"
save("limits", data, routes)

# integrals: G5 "三问卡作根"
data = yaml.safe_load((SRC / "integrals.yaml").read_text())
routes = json.loads((SRC / "integrals-routes.json").read_text())
nodes = {n["id"]: n for n in data["nodes"]}
entry = nodes["I1"]
data["root"] = "I2"
data["side"] = {
    "en": "Before the card: is it one of these kinds?",
    "zh": "进三问卡之前先看是不是这几种（和课上一样，写成旁注）：是的话先做旁注里的事，再进三问卡。",
    "branches": [b for b in entry["branches"] if b["to"] != "I2"],
}
data["nodes"] = [n for n in data["nodes"] if n["id"] != "I1"]
nodes["I2"]["en"] = "Can you integrate it directly? Check these forms in order."
save("integrals", data, routes)

shutil.copy(SRC / "derivatives.yaml", HERE / "derivatives.yaml")
shutil.copy(SRC / "derivatives-routes.json", HERE / "derivatives-routes.json")
print("written v1.2")
