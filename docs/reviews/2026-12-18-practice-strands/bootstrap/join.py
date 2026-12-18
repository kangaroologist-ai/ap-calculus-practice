"""Join the four bootstrap drafts into the standing Spec and the drift research document.

Usage: python3 join.py   (run from this folder; standard library only)
Reads head.md and QA.md, UA.md, MA.md, KA.md. Writes ../../../spec.md and
../../../research/docs-and-code-drift.md. Gives the permanent IDs, drops the `Code:` pointers and the
`Branches:` lines, and turns the temporary labels into IDs. No requirement text is typed again.
"""
from __future__ import annotations

import re
from pathlib import Path

HERE = Path(__file__).parent
DOCS = HERE.parents[2]
AREAS = [("QA", "Curriculum, question generation and grading"), ("UA", "The practice screen"),
         ("MA", "Progress, mastery, storage and transfer"), ("KA", "Accounts, online save and the teacher page")]
CODE = re.compile(r"\s*Code:.*$")
LABEL = re.compile(r"\b(QA|UA|MA|KA)-(\d+)\b")

features: list[dict] = []
extras: dict[str, str] = {}
for prefix, _ in AREAS:
    text = (HERE / f"{prefix}.md").read_text()
    cut = text.find("\n## Spec history conflicts")
    body, extras[prefix] = text[:cut], text[cut:].strip()
    for block in re.split(r"\n(?=### )", body):
        m = re.match(r"### ((?:QA|UA|MA|KA)-\d+) (.*)", block)
        if not m:
            continue
        features.append({"label": m.group(1), "name": m.group(2).strip(), "lines": block.splitlines()[1:]})
ids = {f["label"]: f"F{i}" for i, f in enumerate(features, 1)}


def relabel(s: str) -> str:
    return LABEL.sub(lambda m: ids.get(m.group(0), m.group(0)), s)


# Two areas described the same behaviour from two sides (logic and interface). The lead compared the
# pairs on 2026-12-18 and found no conflicting constant or wording; each side points to the other.
PAIRS = [("QA-5", "UA-3"), ("QA-8", "UA-2"), ("MA-3", "UA-7"), ("MA-5", "UA-8"), ("MA-6", "UA-11")]
SEE = {}
for x, y in PAIRS:
    SEE[x] = f"See also: {ids[y]} gives the interface side of the same behaviour."
    SEE[y] = f"See also: {ids[x]} gives the rules behind this interface."
# No file path in the standing Spec: a module named in a "Shared with" line becomes the feature that owns it.
OWNER = {
    "src/catalog.ts": "the skill catalogue (F1)", "src/questions.ts": "question generation (F3)",
    "src/templates.ts": "question generation (F3)", "src/domains.ts": "question generation (F3)",
    "src/math.ts": "question generation (F3)", "src/skill-inference.ts": "question generation (F3)",
    "src/question-identity.ts": "question generation (F3)", "src/types.ts": "the shared data types",
    "src/grading.ts": "grading (F6)", "src/grader-client.ts": "the checker worker (F7)",
    "src/grading.worker.ts": "the checker worker (F7)", "src/feedback.ts": "wrong-answer feedback (F8)",
    "src/main.ts": "the practice screen (F12)", "src/math-keyboard.ts": "the math keyboard (F15)",
    "src/whats-new.ts": "the What's new window (F20)", "src/celebration.ts": "the celebration (F19)",
    "src/help.ts": "the help page (F21)", "src/style.css": "the design rules (F23)",
    "src/mastery.ts": "the mastery estimate (F24)", "src/progress.ts": "progress and scheduling (F24 to F28)",
    "src/storage.ts": "local storage (F29)", "src/migrate.ts": "migration (F30)",
    "src/compact-progress.ts": "the progress code (F31)", "src/transfer.ts": "the progress code (F31, F32)",
    "src/account.ts": "accounts (F35, F36, F38)", "src/account-code.ts": "login codes (F35)",
    "src/sync.ts": "online save (F36)", "src/teacher.ts": "the teacher page (F40)",
    "src/teacher-grid.ts": "the teacher page (F40)", "src/teacher.css": "the teacher page (F40)",
    "src/notation.ts": "the practice screen (F12)",
    "functions/_lib/d1.ts": "the database helper of the server API (F39)",
    "functions/_lib/http.ts": "the server API (F39)", "functions/_lib/attempts.ts": "the sign-in rate limit (F39)",
}


def own(line: str) -> str:
    def swap(m: re.Match) -> str:
        return OWNER.get(m.group(1), m.group(0))
    return re.sub(r"`((?:src|functions)/[\w./-]+)`", swap, line)


out: list[str] = []
index = ["| ID | Feature | Status | Flow |", "|---|---|---|---|"]
problems: list[str] = []
n_req = 0
for f in features:
    fid = ids[f["label"]]
    status = next((l.split(":", 1)[1].strip() for l in f["lines"] if l.startswith("Status:")), "?")
    index.append(f"| {fid} | {f['name']} | {status} | draft |")
    out.append(f"### {fid} {f['name']}")
    k = 0
    in_code = False
    for line in f["lines"]:
        if line.startswith("```"):
            in_code = not in_code
            out.append(line)
            continue
        if in_code:
            out.append(line)
            continue
        if line.startswith("Branches:"):
            continue
        line = relabel(CODE.sub("", line))
        # No code location in the standing Spec: drop line numbers after a path, and a bracketed aside
        # that only says where the code is. A module or script name that a draft used as a name stays.
        line = re.sub(r"(`(?:src|functions|scripts|tests)/[\w./-]+):\d+(?:-\d+)?`", r"\1`", line)
        line = re.sub(r"\s*\((?:scoring is in|rules live in) `src/[^)]*\)", "", line)
        if line.startswith("- ") and "*Accept:*" in line:
            k += 1
            n_req += 1
            line = f"- **{fid}.{k}** {line[2:]}"
        if line.startswith("Shared with"):
            line = own(line)
            if f["label"] in SEE:
                line += "\n" + SEE[f["label"]]
        elif not line.startswith(("- **", "### ")) and "`src/" in line:
            line = own(line)
        if re.search(r"`(?:src|functions)/", line.split("*Accept:*")[0]):
            problems.append(f"{fid}: source path left: {line[:110]}")
        if re.search(r"`(src|functions|scripts)/[^`]*:\d", line):
            problems.append(f"{fid}: code pointer left: {line[:90]}")
        out.append(line)
    out.append("")
head = (HERE / "head.md").read_text().replace("@@INDEX@@", "\n".join(index))
(DOCS / "spec.md").write_text(head + "\n".join(out).rstrip() + "\n")

research = ["# Drift between the documents and the code",
            "",
            "Topic: where the project's documents (README, help page, design rules, earlier task documents)",
            "and the code disagree, where a later task changed what an earlier one promised, and what the",
            "reading of the code could not settle. Entries are marked [F] fact, [I] inference, [U] unknown.",
            "",
            "## Current conclusions (2026-12-18)",
            "",
            "- [F] The standing Spec (`docs/spec.md`) was written from the code; the lists below are what the",
            "  four reading workers found on the way. No item here has been fixed.",
            "- [F] `docs/progress-payload-review.md` and `docs/acceptance.md` describe an older state (26 skills,",
            "  progress-code profile 3); the code has 28 skills and profile 4.",
            "- [U] The lead checked 23 sampled requirements against the code (20 matched in full; for 3 the lines",
            "  read showed only part of the claim), not these lists.",
            "",
            "## 2026-12-18 practice-strands (bootstrap)",
            "",
            "Each part below is copied from a worker's draft (`docs/reviews/2026-12-18-practice-strands/bootstrap/`),",
            "with the temporary feature labels turned into the IDs of the standing Spec.",
            ""]
for prefix, title in AREAS:
    research.append(f"### {title}")
    research.append("")
    research.append(relabel(re.sub(r"^## ", "#### ", extras[prefix], flags=re.M)))
    research.append("")
(DOCS / "research" / "docs-and-code-drift.md").write_text("\n".join(research).rstrip() + "\n")
print(f"features {len(features)}, requirements {n_req}, problems {len(problems)}")
for p in problems[:20]:
    print(" ", p)
