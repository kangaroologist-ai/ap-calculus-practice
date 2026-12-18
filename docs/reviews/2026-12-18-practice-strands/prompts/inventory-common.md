# Inventory brief (shared by I1 and I2)

Goal: one row per question of the teacher's own practice sets, so that the lead can build and test a
"first move" decision chart (what a student does first on seeing a limit / a derivative). The rows are
the test data of the chart: every row must later route to one leaf. This is not a topic list.

Rules
- Read source text first (`.tex`, `.md`, `.json`). Read a PDF only where no source exists; for an AP
  Classroom set read the "Scoring Guidelines" PDF (it holds the questions and the answers), not both PDFs.
- Never open: `扫描件/`, `判完的卷子/`, `名单.txt`, `成绩/`, `accounts-private/`, `归档/`, any `阅卷` folder.
- Write nothing except your one output file. Change no source file.
- Do not copy question stems. `expr` holds only the mathematical expression (LaTeX, at most 120
  characters); for a graph or table item describe it in at most 12 words.
- Say "unsure" in `note` when you cannot classify a row. Do not guess silently.

Output: one JSON file, `{"sets":[{"set","path","source_kind","n_items"}],"rows":[...],"counts":{...}}`.
Each row:
- `id`: `<set-slug>#<question number or part>` (one row per sub-part when the parts ask different things)
- `source_kind`: `self-written` (the teacher's own items) or `ap-classroom` (AP items in a teacher-made set)
- `block`: `limit` | `continuity` | `derivative` | `abstract` | `integral` | `other`
- `given`: `formula` | `graph` | `table` | `piecewise` | `abstract` (f, g with no formula) | `verbal`
- `expr`: see above
- `asks`: what the item asks for, at most 12 words
- `first_move`: what a competent student does first, at most 15 words, as an action
- `technique`: the technique after the first move, from the block's word list (below) or a new short label
- `answer_type`: `number` | `DNE` | `infinity` | `expression` | `interval` | `choice-only` | `justification`
- `note`: optional, at most 20 words
`counts`: rows per set, per `block`, per `given`, per `technique`.

Return message (at most 200 words): the output path, the counts table, the 3 to 6 patterns that a
first-move chart must handle and that surprised you, and every file you could not read.
Stop: when every listed set has rows. If a file is missing or unreadable, say so and go on.
