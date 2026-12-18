"""Render the v2 charts (decision-and-loop form) as one page and check them against v1.2.

Usage: uv run --with pyyaml python3 render_v2.py [zh|en]
Reads v2/<chart>.yaml, and <chart>.yaml with <chart>-routes.json (v1.2) for the coverage check.
Writes roadmap-v2.html (or roadmap-v2-en.html), v2/<chart>.<lang>.mmd and v2/<chart>-routes.json.
Exit code 1 when a v1.2 leaf has no place in v2, or has two.
"""
from __future__ import annotations

import html
import json
import sys
from collections import Counter
from pathlib import Path

import yaml

HERE = Path(__file__).parent
LANG = sys.argv[1] if len(sys.argv) > 1 else "zh"
YES, NO = ("是", "否") if LANG == "zh" else ("yes", "no")
CHARTS = ["limits", "derivatives", "integrals"]
EN = yaml.safe_load((HERE / "v2" / "text-en.yaml").read_text()) if LANG == "en" else {}
CLASSES = """  classDef start fill:#ffffff,stroke:#1c1c1a,color:#1c1c1a,stroke-width:1.5px;
  classDef q fill:#eef0fb,stroke:#5a63c8,color:#1c1c1a;
  classDef act fill:#fdf3e3,stroke:#b9770e,color:#1c1c1a;
  classDef done fill:#e3f4ea,stroke:#1d8a63,color:#1c1c1a,stroke-width:2px;
  classDef stop fill:#f1efe9,stroke:#6b6a66,color:#1c1c1a,stroke-dasharray:4 3;
  classDef loop fill:#ffffff,stroke:#6b6a66,color:#1c1c1a,stroke-dasharray:4 3;"""


def esc(s: object) -> str:
    return html.escape(str(s))


def dup(rid: str) -> bool:
    return rid.startswith("diff100v4-md#")


def mermaid(data: dict) -> str:
    q = lambda s: str(s).replace('"', "'")
    lines = ["flowchart TD", f'  S(["{q(data["start"][LANG])}"]):::start']
    for n in data["nodes"]:
        text = q(n[LANG])
        kind = n["kind"]
        if kind == "decision":
            lines.append(f'  {n["id"]}{{"{text}"}}:::q')
        elif kind == "action":
            lines.append(f'  {n["id"]}["{text}"]:::act')
        elif kind == "end":
            lines.append(f'  {n["id"]}(["{text}"]):::done')
        elif kind == "stop":
            lines.append(f'  {n["id"]}(["{text}"]):::stop')
        else:
            lines.append(f'  {n["id"]}(["{text}"]):::loop')
    first = data["nodes"][0]["id"]
    lines.append(f"  S --> {first}")
    for n in data["nodes"]:
        if n["kind"] == "decision":
            lines.append(f'  {n["id"]} -->|{YES}| {n["if_yes"]}')
            lines.append(f'  {n["id"]} -->|{NO}| {n["if_no"]}')
            # An invisible second link keeps each target in the row under its decision.
            lines.append(f'  {n["id"]} ~~~ {n["if_yes"]}')
            lines.append(f'  {n["id"]} ~~~ {n["if_no"]}')
        elif n["kind"] in ("action", "loop"):
            lines.append(f'  {n["id"]} --> {n["next"]}')
    lines.append(CLASSES)
    return "\n".join(lines) + "\n"


def check(chart: str, data: dict) -> tuple[list[str], dict, Counter]:
    """Every v1.2 leaf has exactly one place in v2; map the v1.2 routes to v2 places."""
    old = yaml.safe_load((HERE / f"{chart}.yaml").read_text())
    leaves = {n["id"] for n in old["nodes"] if n["kind"] == "leaf"}
    place: dict[str, str] = {}
    errors: list[str] = []
    for n in data["nodes"]:
        for leaf in n.get("from_v1", []):
            if leaf in place:
                errors.append(f"{chart}: {leaf} is placed twice")
            place[leaf] = n["id"]
    for i, s in enumerate(data.get("side", []), 1):
        for leaf in s.get("from_v1", []):
            if leaf in place:
                errors.append(f"{chart}: {leaf} is placed twice")
            place[leaf] = f"side{i}"
    for leaf in sorted(leaves - set(place)):
        errors.append(f"{chart}: v1.2 leaf {leaf} has no place in v2")
    for leaf in sorted(set(place) - leaves):
        errors.append(f"{chart}: {leaf} is not a v1.2 leaf")
    routes = json.loads((HERE / f"{chart}-routes.json").read_text())
    new_routes: dict[str, list[str]] = {}
    used: Counter[str] = Counter()
    for rid, path in routes["routes"].items():
        out: list[str] = []
        for leaf in path:
            p = place.get(leaf)
            if p and (not out or out[-1] != p):
                out.append(p)
        new_routes[rid] = out
        if not dup(rid):
            for p in set(out):
                used[p] += 1
    (HERE / "v2" / f"{chart}-routes.json").write_text(
        json.dumps({"routes": new_routes, "unrouted": routes.get("unrouted", {})}, ensure_ascii=False, indent=1) + "\n")
    return errors, new_routes, used


CSS = """
:root{--ink:#1c1c1a;--mute:#6b6a66;--line:#dcdad3;--paper:#faf9f5}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.6 -apple-system,"PingFang SC","Helvetica Neue",sans-serif}
main{max-width:1500px;margin:0 auto;padding:28px 22px 80px}
h1{font-size:24px;margin:0 0 4px}h2{font-size:20px;margin:44px 0 2px;padding-top:14px;border-top:1px solid var(--line)}
h3{font-size:15px;margin:22px 0 8px;color:var(--mute);font-weight:600}
.lede{color:var(--mute);margin:0 0 14px;max-width:980px}.motto{font-size:15px;color:#5a63c8;margin:0 0 14px;font-weight:600}
.flow{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px;overflow-x:auto}.flow svg{max-width:none;height:auto}
table{border-collapse:collapse;margin:8px 0;font-size:14px;max-width:1100px}td,th{border:1px solid var(--line);padding:5px 10px;text-align:left;vertical-align:top;background:#fff}
th{font-weight:600}.n{color:#1d8a63;white-space:nowrap}
"""


def main() -> int:
    parts: list[str] = []
    all_errors: list[str] = []
    for chart in CHARTS:
        data = yaml.safe_load((HERE / "v2" / f"{chart}.yaml").read_text())
        errors, _, used = check(chart, data)
        all_errors += errors
        src = mermaid(data)
        (HERE / "v2" / f"{chart}.{LANG}.mmd").write_text(src)
        decisions = sum(n["kind"] == "decision" for n in data["nodes"])
        rows = []
        en = EN.get(chart, {})

        def note(n: dict) -> str:
            if LANG == "en":
                return en.get("notes", {}).get(n["id"], "")
            return n.get("more_zh") or n.get("detail_zh") or ""

        if LANG == "en":
            for n in [data["start"], *data["nodes"]]:
                if (n.get("more_zh") or n.get("detail_zh")) and not note(n):
                    all_errors.append(f"{chart}: no English note for {n['id']}")
            if len(en.get("side", [])) != len(data.get("side", [])):
                all_errors.append(f"{chart}: the English side list does not match")
        if note(data["start"]):
            rows.append(f'<tr><td>{data["start"][LANG].replace("<br>", "; ")}</td><td>{esc(note(data["start"]))}</td><td class="n"></td></tr>')
        for n in data["nodes"]:
            if n["kind"] == "decision":
                rows.append(f'<tr><td>{n[LANG].replace("<br>", " ")}</td><td>{esc(note(n))}</td><td class="n"></td></tr>')
            if n["kind"] in ("action", "end", "stop"):
                rows.append(f'<tr><td>{n[LANG].replace("<br>", " ")}</td><td>{esc(note(n))}</td>'
                            f'<td class="n">{used[n["id"]]}</td></tr>')
        side = []
        for i, s in enumerate(data.get("side", []), 1):
            see, do = (s["zh"], s["do_zh"]) if LANG == "zh" else (en["side"][i - 1]["see"], en["side"][i - 1]["do"])
            side.append(f'<tr><td>{esc(see)}</td><td>{esc(do)}</td><td class="n">{used[f"side{i}"]}</td></tr>')
        parts.append(
            f'<section id="{chart}"><h2>{esc(data["title"][LANG])}</h2><p class="motto">{esc(data["motto"][LANG])}</p>'
            f'<div class="flow" id="flow-{chart}"><pre class="mermaid">{esc(src)}</pre></div>'
            f'<p class="lede">主循环有 {decisions} 个判断，每个判断只有「是」和「否」。</p>'
            f'<h3>{esc(data["side_title"]["zh"] if LANG == "zh" else en["side_title"])}</h3><table><tr><th>看到</th><th>做法</th><th>老师的练习里的小题数</th></tr>{"".join(side)}</table>'
            f'<h3>循环里的每一步</h3><table><tr><th>这一步</th><th>补充</th><th>老师的练习里用到它的小题数</th></tr>{"".join(rows)}</table></section>')
    page = f"""<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>第一步路线图 v2</title>
<script type="module">
import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs';
mermaid.initialize({{startOnLoad:true,securityLevel:'loose',theme:'base',
  flowchart:{{useMaxWidth:false,htmlLabels:true,curve:'basis',nodeSpacing:40,rankSpacing:44}},
  themeVariables:{{fontSize:'14px',fontFamily:'-apple-system,"PingFang SC",sans-serif',lineColor:'#6b6a66',edgeLabelBackground:'#ffffff'}}}});
</script><style>{CSS}</style></head><body><main>
<h1>第一步路线图 v2：判断加循环</h1>
<p class="lede">三张图是同一个形状：看一眼 → 已经是最基本的形式了吗？是，就用公式（或代入的结果）结束；不是，就问一个只有「是 / 否」的问题，做一步让它变简单，再回到开头。蓝色菱形是判断，橙色方框是做一步，绿色是终点。</p>
{"".join(parts)}
</main></body></html>"""
    name = "roadmap-v2.html" if LANG == "zh" else f"roadmap-v2-{LANG}.html"
    (HERE / name).write_text(page)
    for e in all_errors:
        print("ERROR", e)
    print(name, len(page), "errors", len(all_errors))
    return 1 if all_errors else 0


if __name__ == "__main__":
    sys.exit(main())
