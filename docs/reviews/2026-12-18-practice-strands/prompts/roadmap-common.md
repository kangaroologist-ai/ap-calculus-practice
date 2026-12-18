# Roadmap brief (shared by R1, R2, R3)

Goal: a "first move" decision chart for AP Calculus BC students: on seeing a limit / a derivative / an
integral, what do I do first, and what next. The teacher (the owner) will teach from it and the practice
website (`~/Developer/ap-calculus-practice`, English UI, now derivatives only) will be organised by it.
You write ONE chart as data. The lead (another model) merges the three charts, tests them and decides.

The teacher's seed ideas are the ROOT decision of each chart. Keep them. If the evidence shows a seed
idea fails for a class of items, do not silently replace it: keep the chart faithful where it works and
report the failure in your notes as a question for the teacher.
- Limits: "substitute the value first; the result sorts the problem into cases."
- Derivatives: "read the outermost structure (sum, product, quotient, composite); peel one layer at a
  time; every layer ends in a table formula."
- Integrals: "first find the part I know how to integrate; that leads to substitution or to parts; a
  few special rewrites (e.g. partial fractions). Only what AP uses."

Scope
- AP Calculus AB/BC Course and Exam Description 2026-27 only
  (`~/Documents/20_Study/AP Calculus/资料/AP-Calculus-AB-BC-CED-2026-27.pdf`; read only the pages you
  need). A technique outside the CED appears only when the teacher's own sets use it, with `beyond_ap: true`.
- "Abstract" items (f, g given by a table, a graph or values, with no formula) are NOT a fourth chart.
  They are a layer: the same structure decision, then a value lookup instead of a formula. Put the
  abstract entry and its leaves in your chart with `given: abstract`.
- Computation and method choice only. Justification-writing (IVT, MVT, continuity proofs) is out of
  scope; such inventory rows go to `unrouted` with the reason.

Design limits (a student must be able to hold the chart in their head)
- Every question node is answerable by LOOKING at the expression or at a substitution result, not by
  judgment ("is it hard?" is not a question).
- Branches of one question are mutually exclusive and are checked in the written order.
- At most 3 questions between the root and any leaf; at most 6 branches per question; at most 30 nodes.
- A leaf that leaves a simpler problem says where the student re-enters the chart (`then: <node id>`),
  for example "after cancelling, substitute again" or "each factor goes back to the root".
- Student-facing text is English, short, imperative, no jargon that the course has not defined.
  Each node also has a Chinese gloss for the teacher.

Output files (folder `~/Developer/ap-calculus-practice/docs/reviews/2026-12-18-practice-strands/roadmap/`)
1. `<chart>.yaml`
   ```yaml
   chart: limits | derivatives | integrals
   root: <node id>
   nodes:
     - id: L1                 # prefix L / D / I
       kind: question | action | leaf
       en: "<student text, at most 14 words>"
       zh: "<teacher gloss>"
       given: formula | abstract | any
       branches:              # question only
         - when: "<observable condition, English>"
           when_zh: "<...>"
           to: L2
       next: L3               # action only
       technique: <label>     # leaf only
       example: "<one LaTeX expression that lands here, with its answer>"
       then: <node id | done> # leaf only
       ap: AB | BC            # leaf only: AB means AB and BC
       beyond_ap: false       # leaf only
       answer_type: number | DNE | infinity | expression | value-from-table
   ```
2. `<chart>-routes.json`: `{"routes": {"<inventory row id>": ["<leaf id>", ...]}, "unrouted": {"<row id>": "<reason>"}}`.
   One entry for EVERY row of your inventory file(s). A multi-layer item lists its leaves in the order
   a student meets them. Route each row by walking your own chart, honestly: if a row lands on a leaf
   whose technique does not solve it, fix the chart, not the route.
3. `<chart>-notes.md`, at most 400 words, plain English: (a) the 3 to 5 design choices that matter,
   (b) each place where the teacher's seed idea needed an amendment, as a question with your
   recommended answer, (c) techniques found in the sets that are outside AP, (d) AP techniques that no
   inventory row covers (gaps for future question writing).

Checks before you finish: the YAML parses (`python3 -c "import yaml,sys;yaml.safe_load(open(sys.argv[1]))" <file>`),
every `to` / `next` / `then` names an existing node, every leaf is reachable from the root, every
inventory row is in `routes` or `unrouted`. Verify each `example` answer (sympy is fine).

Write only your three files. Return message (at most 150 words): the three paths, node and leaf
counts, routed / unrouted counts, and the questions for the teacher in one line each.
If blocked, stop and put your questions first.
