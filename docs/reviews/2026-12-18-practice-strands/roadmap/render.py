"""Render the three first-move charts as one page for the teacher: a Mermaid flowchart per chart,
then the full text of every node.

Usage: uv run --with pyyaml python3 render.py [zh|en]
Reads <chart>.yaml, <chart>-routes.json and labels-zh.yaml here.
Writes roadmap.html and <chart>.zh.mmd (the Mermaid source of each flowchart) here.
"""
from __future__ import annotations

import html
import json
import sys
from collections import Counter
from pathlib import Path

import yaml

HERE = Path(__file__).parent
CHARTS = [
    ("limits", "极限", "先代入，按结果分类"),
    ("derivatives", "导数", "看最外层结构，一层层剥"),
    ("integrals", "积分", "先积会积的部分（三问卡）"),
]
CSS = """
:root{--ink:#1c1c1a;--mute:#6b6a66;--line:#dcdad3;--paper:#faf9f5;--q:#eef0fb;--qb:#5a63c8;--leaf:#eaf5ef;--lb:#1d8a63}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.6 -apple-system,"PingFang SC","Helvetica Neue",sans-serif}
main{max-width:1900px;margin:0 auto;padding:28px 22px 80px}
ul.tree,.lede,table{max-width:1180px}
h1{font-size:24px;margin:0 0 4px}h2{font-size:20px;margin:44px 0 2px;padding-top:14px;border-top:1px solid var(--line)}
h3{font-size:15px;margin:26px 0 8px;color:var(--mute);font-weight:600}
.lede{color:var(--mute);margin:0 0 14px}.seed{font-size:15px;color:var(--qb);margin:0 0 14px;font-weight:600}
.flow{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px;overflow-x:auto}
.flow svg{max-width:none;height:auto}
ul.tree{list-style:none;margin:0;padding:0}ul.tree ul{list-style:none;margin:6px 0 6px 14px;padding:0 0 0 18px;border-left:2px solid var(--line)}
li{margin:8px 0}
.when{display:block;font-size:13.5px;color:var(--ink);margin:0 0 3px}.when b{font-weight:600}.when span{color:var(--mute);margin-left:8px}
.node{border-radius:9px;padding:8px 12px;border:1px solid var(--line);background:#fff;scroll-margin-top:16px}
.node:target{outline:2px solid var(--qb)}
.q{background:var(--q);border-color:#c9cdf0}.q .en{font-weight:600}
.leaf{background:var(--leaf);border-color:#bfe0d0}
.en{font-size:15px}.zh{font-size:13.5px;color:#3d3c39;margin-top:2px}
.ex{margin-top:6px;font-size:14px;overflow-x:auto}
.tags{float:right;display:flex;gap:6px;margin-left:10px}.tag{font-size:11.5px;padding:1px 8px;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--mute);white-space:nowrap}
.tag.bc{color:var(--qb);border-color:#c9cdf0}.tag.abs{color:#8a3d7c;border-color:#e3c3dc}.tag.n{color:var(--lb);border-color:#bfe0d0}
.back{display:inline-block;font-size:13px;color:var(--mute);border:1px dashed var(--line);border-radius:999px;padding:1px 10px;background:#fff}
.id{font:11.5px ui-monospace,Menlo,monospace;color:var(--mute);margin-right:6px}
.legend{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
table{border-collapse:collapse;margin:10px 0;font-size:14px}td,th{border:1px solid var(--line);padding:4px 10px;text-align:left}th{background:#fff}
"""
MERMAID_CLASSES = """  classDef q fill:#eef0fb,stroke:#5a63c8,color:#1c1c1a;
  classDef leaf fill:#eaf5ef,stroke:#1d8a63,color:#1c1c1a;
  classDef abs fill:#f7ecf4,stroke:#8a3d7c,color:#1c1c1a;
  classDef side fill:#fff,stroke:#6b6a66,color:#1c1c1a,stroke-dasharray:4 3;"""
LANG = sys.argv[1] if len(sys.argv) > 1 else "zh"  # zh: the teacher's review copy; en: the student copy
LABELS = yaml.safe_load((HERE / f"labels-{LANG}.yaml").read_text())


def esc(s: object) -> str:
    return html.escape(str(s))


def dup(rid: str) -> bool:
    """The set `diff100v4-md` repeats the 97 items of `diff97-tex`: count each item once."""
    return rid.startswith("diff100v4-md#")


def mermaid_source(chart: str, data: dict, nodes: dict, links: bool = True) -> str:
    lab = LABELS[chart]
    missing = [nid for nid in nodes if nid not in lab["nodes"]]
    if missing:
        raise SystemExit(f"{chart}: no label for {missing}")
    lines = ["flowchart LR"]
    seen: Counter[str] = Counter()
    drawn: list[tuple[str, str]] = []

    def draw(nid: str) -> str:
        """Declare a node and return its id in the drawing. A leaf that several branches reach is
        drawn once per branch, so that the flowchart stays a tree without crossing lines."""
        n = nodes[nid]
        seen[nid] += 1
        if n["kind"] != "leaf" and seen[nid] > 1:
            return nid
        did = nid if seen[nid] == 1 else f"{nid}_{seen[nid]}"
        text = lab["nodes"][nid].replace('"', "'")
        if n["kind"] == "leaf":
            if n.get("then") not in (None, "done"):
                text += " ↻"
            lines.append(f'  {did}["{text}"]:::{"abs" if n.get("given") == "abstract" else "leaf"}')
        else:
            lines.append(f'  {did}{{{{"{text}"}}}}:::q')
        drawn.append((did, nid))
        return did

    def walk(nid: str) -> None:
        n = nodes[nid]
        if n["kind"] != "question":
            return
        edge_labels = lab["edges"][nid]
        if len(edge_labels) != len(n["branches"]):
            raise SystemExit(f"{chart} {nid}: {len(edge_labels)} labels for {len(n['branches'])} branches")
        for b, text in zip(n["branches"], edge_labels):
            first = seen[b["to"]] == 0
            did = draw(b["to"])
            lines.append(f'  {nid} -->|"{text}"| {did}')
            if first:
                walk(b["to"])

    draw(data["root"])
    walk(data["root"])
    side = data.get("side")
    if side:
        side_labels = lab["side"]
        if len(side_labels) != len(side["branches"]):
            raise SystemExit(f"{chart}: side labels do not match")
        lines.append(f'  SIDE(["{lab["side_label"]}"]):::side')
        for b, text in zip(side["branches"], side_labels):
            first = seen[b["to"]] == 0
            did = draw(b["to"])
            lines.append(f'  SIDE -.->|"{text}"| {did}')
            if first:
                walk(b["to"])
    if links:
        for did, nid in drawn:
            lines.append(f'  click {did} href "#n-{nid}"')
    lines.append(MERMAID_CLASSES)
    return "\n".join(lines) + "\n"


def render_chart(chart: str) -> tuple[str, str, dict]:
    data = yaml.safe_load((HERE / f"{chart}.yaml").read_text())
    routes = json.loads((HERE / f"{chart}-routes.json").read_text())
    nodes = {n["id"]: n for n in data["nodes"]}
    used: Counter[str] = Counter()
    for rid, path in routes["routes"].items():
        if dup(rid):
            continue
        for leaf in set(path):
            used[leaf] += 1
    shown: set[str] = set()

    def short(nid: str) -> str:
        return esc(nodes[nid].get("technique") or nodes[nid]["en"])

    def branches_html(branches: list[dict]) -> str:
        items = []
        for b in branches:
            when = f'<span class="when"><b>{esc(b["when"])}</b><span>{esc(b.get("when_zh", ""))}</span></span>'
            items.append(f"<li>{when}{node_html(b['to'])}</li>")
        return "<ul>" + "".join(items) + "</ul>"

    def node_html(nid: str) -> str:
        n = nodes[nid]
        first = nid not in shown
        anchor = f' id="n-{nid}"' if first else ""
        if not first and n["kind"] != "leaf":
            return f'<span class="back" title="{esc(n["en"])}">↩ <span class="id">{nid}</span>{short(nid)}</span>'
        shown.add(nid)
        if n["kind"] == "leaf":
            tags = []
            if n.get("ap") == "BC":
                tags.append('<span class="tag bc" title="只在 BC 考">BC</span>')
            if n.get("given") == "abstract":
                tags.append('<span class="tag abs" title="抽象函数层：图、表或给定值">图表</span>')
            tags.append(f'<span class="tag n" title="老师的练习里走到这里的小题数">{used[nid]} 题</span>')
            then = n.get("then")
            back = "" if then in (None, "done") else (
                f' <span class="back" title="做完这一步，剩下的回到这里">↻ <span class="id">{then}</span></span>')
            return (f'<div class="node leaf"{anchor}><div class="tags">{"".join(tags)}</div>'
                    f'<div class="en"><span class="id">{nid}</span>{esc(n["en"])}{back}</div>'
                    f'<div class="zh">{esc(n.get("zh", ""))}</div>'
                    f'<div class="ex">\\({esc(n.get("example", ""))}\\)</div></div>')
        head = (f'<div class="node q"{anchor}><div class="en"><span class="id">{nid}</span>{esc(n["en"])}</div>'
                f'<div class="zh">{esc(n.get("zh", ""))}</div></div>')
        return head + branches_html(n["branches"])

    body = f'<ul class="tree"><li>{node_html(data["root"])}</li></ul>'
    side = data.get("side")
    if side:
        body += (f'<h3>旁注</h3><ul class="tree"><li><div class="node q"><div class="en">{esc(side["en"])}</div>'
                 f'<div class="zh">{esc(side["zh"])}</div></div>{branches_html(side["branches"])}</li></ul>')
    source = mermaid_source(chart, data, nodes)
    (HERE / f"{chart}.{LANG}.mmd").write_text(mermaid_source(chart, data, nodes, links=False))
    leaves = [n for n in nodes.values() if n["kind"] == "leaf"]
    stats = {
        "nodes": len(nodes), "leaves": len(leaves),
        "routed": sum(not dup(i) for i in routes["routes"]),
        "unrouted": sum(not dup(i) for i in routes.get("unrouted", {})),
    }
    return body, source, stats


def main() -> None:
    parts = []
    rows = []
    for chart, zh, seed in CHARTS:
        body, source, st = render_chart(chart)
        total = st["routed"] + st["unrouted"]
        rows.append(f'<tr><td><a href="#{chart}">{zh}</a></td><td>{st["nodes"]}</td><td>{st["leaves"]}</td>'
                    f'<td>{st["routed"]} / {total}</td></tr>')
        parts.append(f'<section id="{chart}"><h2>{zh}</h2><p class="seed">{seed}</p>'
                     f'<div class="flow" id="flow-{chart}"><pre class="mermaid">{esc(source)}</pre></div>'
                     f'<h3>每个节点的原文、说明和例题</h3>{body}</section>')
    page = f"""<!doctype html><html lang="zh"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>第一步路线图 v1.2</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"
 onload="renderMathInElement(document.body,{{delimiters:[{{left:'\\\\(',right:'\\\\)',display:false}}],throwOnError:false,ignoredClasses:['mermaid','flow']}})"></script>
<script type="module">
import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs';
mermaid.initialize({{startOnLoad:true,securityLevel:'loose',theme:'base',
  flowchart:{{useMaxWidth:false,htmlLabels:true,curve:'basis',nodeSpacing:14,rankSpacing:70}},
  themeVariables:{{fontSize:'14px',fontFamily:'-apple-system,"PingFang SC",sans-serif',lineColor:'#8a8983',edgeLabelBackground:'#ffffff'}}}});
</script>
<style>{CSS}</style></head><body><main>
<h1>第一步路线图 v1.2</h1>
<p class="lede">看到极限、导数、积分时先做什么。每张图先是流程图（六边形是判断，方框是做法，点一个节点跳到它的原文），再是每个节点的英文原文（给学生）、中文说明（给老师）和例题。分支按从上到下的顺序检查。</p>
<div class="legend"><span class="tag n">n 题：老师的练习里走到这里的小题数</span><span class="tag abs">图表：抽象函数层</span>
<span class="tag bc">BC</span><span class="back">↻ 做完这一步，剩下的回到开头的判断</span><span class="back">↩ 前面已展开</span></div>
<table><tr><th>图</th><th>节点</th><th>做法</th><th>走到做法的小题 / 清点的小题（重复的一套只算一次）</th></tr>{"".join(rows)}</table>
{"".join(parts)}
</main></body></html>"""
    name = "roadmap.html" if LANG == "zh" else f"roadmap-{LANG}.html"
    (HERE / name).write_text(page)
    print(name, len(page))


if __name__ == "__main__":
    main()
