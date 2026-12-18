"""Check one first-move chart and its routes; write a Mermaid file.

Usage: uv run --with pyyaml python3 check.py <chart> [<inventory.json>]
<chart> is limits | derivatives | integrals. Files are read from this folder.
Exit code 1 when a hard check fails.
"""
from __future__ import annotations

import json
import sys
from collections import Counter, deque
from pathlib import Path

import yaml

HERE = Path(__file__).parent
MAX_NODES, MAX_BRANCHES, MAX_QUESTIONS = 30, 6, 3


def main() -> int:
    chart = sys.argv[1]
    data = yaml.safe_load((HERE / f"{chart}.yaml").read_text())
    routes_doc = json.loads((HERE / f"{chart}-routes.json").read_text())
    nodes = {n["id"]: n for n in data["nodes"]}
    errors: list[str] = []
    warns: list[str] = []

    if len(nodes) != len(data["nodes"]):
        errors.append("duplicate node id")
    if data["root"] not in nodes:
        errors.append(f"root {data['root']} missing")

    def targets(n: dict) -> list[str]:
        if n["kind"] == "question":
            return [b["to"] for b in n.get("branches", [])]
        if n["kind"] == "action":
            return [n["next"]] if n.get("next") else []
        return []

    for n in nodes.values():
        if n["kind"] not in ("question", "action", "leaf"):
            errors.append(f"{n['id']}: kind {n['kind']}")
        for t in targets(n):
            if t not in nodes:
                errors.append(f"{n['id']}: link to missing {t}")
        if n["kind"] == "question":
            nb = len(n.get("branches", []))
            if nb < 2:
                errors.append(f"{n['id']}: question with {nb} branch")
            if nb > MAX_BRANCHES:
                warns.append(f"{n['id']}: {nb} branches (limit {MAX_BRANCHES})")
        if n["kind"] == "leaf":
            then = n.get("then")
            if then not in nodes and then != "done":
                errors.append(f"{n['id']}: then={then!r}")
            for key in ("technique", "example", "ap"):
                if not n.get(key):
                    warns.append(f"{n['id']}: no {key}")
        if len(str(n.get("en", "")).split()) > 14:
            warns.append(f"{n['id']}: en text over 14 words")

    # Reachability and the number of questions before each leaf (shortest path).
    # `side` holds entries beside the root (the kinds of integral beside the three-question card).
    side = [b["to"] for b in (data.get("side") or {}).get("branches", [])]
    for t in side:
        if t not in nodes:
            errors.append(f"side: link to missing {t}")
    depth: dict[str, int] = {data["root"]: 0, **{t: 0 for t in side if t in nodes}}
    queue = deque([data["root"], *[t for t in side if t in nodes]])
    while queue:
        cur = queue.popleft()
        n = nodes.get(cur)
        if not n:
            continue
        step = 1 if n["kind"] == "question" else 0
        for t in targets(n):
            if t in nodes and t not in depth:
                depth[t] = depth[cur] + step
                queue.append(t)
    for nid, n in nodes.items():
        if nid not in depth:
            errors.append(f"{nid}: not reachable from the root")
        elif n["kind"] == "leaf" and depth[nid] > MAX_QUESTIONS:
            warns.append(f"{nid}: {depth[nid]} questions before this leaf (limit {MAX_QUESTIONS})")
    if len(nodes) > MAX_NODES:
        warns.append(f"{len(nodes)} nodes (limit {MAX_NODES})")

    routes: dict[str, list[str]] = routes_doc.get("routes", {})
    unrouted: dict[str, str] = routes_doc.get("unrouted", {})
    used: Counter[str] = Counter()
    for rid, path in routes.items():
        if not path:
            errors.append(f"route {rid}: empty")
        for leaf in path:
            if leaf not in nodes or nodes[leaf]["kind"] != "leaf":
                errors.append(f"route {rid}: {leaf} is not a leaf")
            used[leaf] += 1
    if len(sys.argv) > 2:
        rows = json.loads(Path(sys.argv[2]).read_text())["rows"]
        ids = [r["id"] for r in rows]
        missing = [i for i in ids if i not in routes and i not in unrouted]
        extra = [i for i in list(routes) + list(unrouted) if i not in set(ids)]
        if missing:
            errors.append(f"{len(missing)} inventory rows without a route: {missing[:8]}")
        if extra:
            warns.append(f"{len(extra)} routed ids not in the inventory: {extra[:8]}")
        print(f"inventory rows: {len(ids)}")
    leaves = [n for n in nodes.values() if n["kind"] == "leaf"]
    empty = [n["id"] for n in leaves if not used[n["id"]]]

    print(f"{chart}: {len(nodes)} nodes, {len(leaves)} leaves, routed {len(routes)}, unrouted {len(unrouted)}")
    for n in leaves:
        flag = " beyond_ap" if n.get("beyond_ap") else ""
        print(f"  {n['id']:<5} {used[n['id']]:>4}  {n.get('ap', '?'):<3} {n.get('given', 'any'):<9} {n.get('technique', '')}{flag}")
    if empty:
        print("leaves with no inventory row:", ", ".join(empty))
    reasons = Counter(unrouted.values())
    for reason, count in reasons.most_common(8):
        print(f"  unrouted x{count}: {reason[:90]}")
    for w in warns:
        print("WARN", w)
    for e in errors:
        print("ERROR", e)

    # Mermaid output.
    def esc(s: str) -> str:
        return str(s).replace('"', "'")

    lines = ["flowchart TD"]
    for n in nodes.values():
        label = esc(n.get("en", n["id"]))
        if n["kind"] == "question":
            lines.append(f'  {n["id"]}{{"{label}"}}')
        elif n["kind"] == "action":
            lines.append(f'  {n["id"]}["{label}"]')
        else:
            lines.append(f'  {n["id"]}(["{label}"])')
    for n in nodes.values():
        if n["kind"] == "question":
            for b in n["branches"]:
                lines.append(f'  {n["id"]} -->|"{esc(b["when"])}"| {b["to"]}')
        elif n["kind"] == "action" and n.get("next"):
            lines.append(f'  {n["id"]} --> {n["next"]}')
        elif n["kind"] == "leaf" and n.get("then") not in (None, "done"):
            lines.append(f'  {n["id"]} -.-> {n["then"]}')
    (HERE / f"{chart}.mmd").write_text("\n".join(lines) + "\n")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
