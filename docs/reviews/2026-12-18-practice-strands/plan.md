---
task: 2026-12-18-practice-strands
phase: grill          # roadmap v1.2 agreed in substance; standing Spec bootstrapped; next: Grill of site phase 1
# phase values: grill | research | spec | todo | implement | acceptance | done
scope: ap-calculus-practice (whole site: curriculum, question types, progress) + the teaching roadmap
branch: main (no code change yet)
version: 1.4.0 → not decided (first code phase decides)
commits: []
---

# Practice strands: limits, derivatives, integrals, abstract functions, and the first-move roadmap

GRSTA started by the lead: the request is a new user-visible feature set (needs a version bump) and
work that is delegated to subagents.

## Grill (decision log)

Owner's request (2026-12-18, chat, in substance): the site has only derivative practice. It should have
four blocks: limits, derivatives, integrals, and derivative/integral practice with abstract functions
(no formula given). First fix a roadmap (flow chart): on seeing a limit, a derivative or an integral,
what is the first step. Seed ideas: limits - substitute first, then cases by the result; derivatives -
read the outermost structure (product, sum, composite), peel layer by layer, end in formulas;
integrals - first find the part I can integrate, which leads to substitution or parts, plus special
tricks such as partial fractions; only what AP uses. Way of working: (1) subagents read the existing
self-made sets (the site's derivative practice, all full limit and derivative sets; no full integral
set exists yet); (2) three Opus workers make the roadmap, or the lead decides how; (3) save tokens and
time, the lead assigns model and effort, the lead guards the key decisions; (4) the first version goes
to Astra at high effort for comments, the lead judges them; (5) think about how to put this on the
site. "具体产出什么由你来定,我还没想清楚。"

Recon (2026-12-18, read-only):
- Site: v1.4.0, about 11,200 lines in `src/`, 11 task documents under `docs/reviews/`. One linear
  curriculum of 26 skills in 6 levels (`README.md` "六级课程"; `src/catalog.ts`), `CURRICULUM_VERSION`
  `ap-derivatives-3`. Every answer is an expression graded by symbolic or numeric equivalence
  (`src/types.ts` `Verdict`). The compact progress code (profile 3) rebuilds a fixed 26-skill index
  (`docs/progress-payload-review.md`). Hints are a three-step ladder: rule, structure, full solution.
- The teacher already taught a method-choice routine for integrals: the three-question card (三问卡)
  and 129 sympy-verified items in
  `AP Calculus/资料/knowledge/ap-calculus-ab-bc/exam-points/unit-6/techniques/unit-6-technique-list.md`
  (E1, E2; teacher decisions of 2026-11-22). The integrals chart formalises it.
- Sets found: limits and continuity - Infinity Limits (self-written), Limit HW 2 (17 items), and five
  AP Classroom sets; derivatives - Differentiation Practice 97 and differentiation_100_v4
  (self-written), Differentiation In-Class 3, the 2026-10-19 quiz, the 2026-10-20 abstract-function
  practice (self-written), FRQ practice.
- "3 个 opus": the owner needs the result in this turn and offered "或者由你来决定怎么做", so the
  workers are Opus subagents, one per chart, not sessions.

Recon correction (2026-12-18, after the bootstrap): the first recon line above took "26 skills" and
"profile 3" from `docs/progress-payload-review.md`, which is outdated. The code has 28 skills and encodes
the progress code with profile 4 (standing Spec F1.1, F31.7).

Standing Spec check, second pass (`docs/spec.md`, read 2026-12-18, `Last merged` then: "2026-12-18
2026-12-18-practice-strands (bootstrap)"): items the site work touches: F1 (catalogue and levels),
F12 (welcome card and practice loop), F14 and F5 (hint ladder: three steps), F18 and F26 (learning
path and level unlock), F27 (choosing the next question), F31 (progress-code profiles with a frozen
skill order), F36 (online save), F40 (teacher page grid), C1 to C5. Conflicts to ask in the Grill of
the phase that changes the item: one linear path of six levels (F1, F18, F26) against four strands;
a three-step hint ladder (F5, F14) against "the chart is the first hint"; the frozen profile-4 skill
index (F31.7) against new skills. None is decided.

Standing Spec check, first pass (no standing Spec yet, read 2026-12-18): `docs/spec.md` does not exist and the
project has no other standing requirements file. The bootstrap is due in this task before the first
Spec talk-through. The project is past the size threshold (more than 10,000 lines, more than 10 task
documents), so the owner chooses by click: all now, or the touched features now (G2). Conflicts with
written promises found in recon, each a question at the code phase: README "六级课程" (one linear
6-level path) against four strands; profile 3 fixed skill index against new skills.

Topic research read: none exists in this repo.
Size class: large - four strands, new question and answer types, a progress format change.

| # | Question | Options (recommendation first) | Owner's answer | Date |
|---|---|---|---|---|
| G1 | Who makes the roadmap, and in what form? | One Opus subagent per chart (limits, derivatives, integrals), each emits chart data plus a route for every inventoried item; lead merges and tests; Astra high reviews / three full versions by three Opus | "或者由你来决定怎么做" - lead chose one per chart | 2026-12-18 |
| G2 | Limits root: before reading the substitution result, two checks come first - no formula (graph, table: read it) and the formula changes at a (piecewise, \|x − a\|: each side with its own piece). Agree? | Agree / keep "substitute" as the only entry and put graph, table and piecewise items elsewhere | "先看图表和分段，再代入" | 2026-12-18 |
| G3 | 0/0: algebra first with L'Hôpital as the fallback (three Unit 1 trig-identity items then route to L'Hôpital), or L'Hôpital first, or a separate trig-identity move? | Algebra first, L'Hôpital fallback / L'Hôpital first / keep a trig-identity move | "代数优先，洛必达兜底" | 2026-12-18 |
| G4 | Derivatives: rewrite before choosing a rule (roots, c/xⁿ, expand, divide by one term), although the sheet sections teach those items with a rule? | Rewrite first / rule first | "先改写" | 2026-12-18 |
| G5 | Integrals: ask "what kind of integral" before the three-question card, or keep the card as the root and write the kinds as side notes? | Kind first / card as root | "三问卡作根" | 2026-12-18 |
| G6 | ∞ − ∞ limits are not assessed on the AP exam (CED LIM-4.A.1): keep the leaf marked beyond AP, or delete it? | Keep and mark / delete | "从图里删除" | 2026-12-18 |
| G7 | The fourth block: lookup items (table, graph) from all three charts, or only derivative and integral items? | All three / derivatives and integrals only | "三类图表题都收" | 2026-12-18 |
| G8 | Which strand is built first after the shell and chart pages? | Integrals / limits / graphs and tables | "积分" | 2026-12-18 |
| G9 | Standing Spec bootstrap when the code phase starts: touched features only, or all features? | Touched features only / all features | "全部功能"; "spec可以从之前的grsta文档里补吧？派subagent去干你审就行" | 2026-12-18 |
| G10 | In what form are the charts shown? | (owner's own point) | "这个图不是那种流程图啊？我想的是mermaid那样的？是不是效果会更好？三张图到时候嵌入网页里吧。" - the charts are drawn as Mermaid flowcharts; the three charts will be embedded in the site | 2026-12-18 |
| G11 | Site phase 1 (the strand shell and the three roadmap pages): also build "first move" choice items for derivatives? | Shell and roadmap pages only / add first-move items for derivatives | "题的话就是现在网站上那种题啊，给一个东西自己写答案，然后那个键盘可以随着题目调整。" - lead's reading: practice items in every strand are typed-answer items like today's, with the keyboard adapting to the item; the proposed "first move" choice type is dropped; phase 1 builds no new item type | 2026-12-18 |
| G12 | In phase 1, how does a student reach the roadmap while practising? (standing F5, F14: a three-step hint ladder) | A button beside the question, hints unchanged / the first hint becomes the position on the chart | "题目旁加按钮，提示不变" | 2026-12-18 |
| G13 | How do strands without practice yet (limits, integrals, graphs and tables) show on the home screen? | Show the strand and its roadmap, practice marked "Coming soon" / hide until built | "显示板块和路线图" | 2026-12-18 |
| G14 | Commit the documents of this task now? | A new branch `docs/practice-strands`, local commit, `main` untouched, no push / not yet | "提交到新分支" | 2026-12-18 |

Default assumptions (not answered): abstract functions are a layer on the three charts, not a fourth
chart (lead's decision; the owner's answers G2 and G7 build on it and did not object). arcsec and arccsc
derivatives stay out of site practice. A missing "+ C" is asked at the integrals Spec.
Owner agrees with this understanding: pending (first version not shown yet)

## Research

All research text is in the topic research documents (`docs/research/<topic>.md`).

- Added: `docs/research/first-move-charts.md`, entry "2026-12-18 practice-strands" - the inventory, the three charts (v1.1), the gaps and the review
- Added: `docs/research/docs-and-code-drift.md`, entry "2026-12-18 practice-strands (bootstrap)" - the Spec history conflicts, the drift and the unknowns that the four reading workers found
- Added: `docs/research/practice-strands-site.md`, entry "2026-12-18 practice-strands" - facts about the site today and the lead's proposal (strands, item types, the chart on the site, answer types, migration, phases)

Evidence in this folder: `inventory/` (one row per item of the teacher's sets), `roadmap/` (chart data,
routes, notes), `reviews/` (Astra's review and the lead's rulings).

Unknowns that block an item: none yet

## Spec

Standing Spec: `docs/spec.md` - bootstrapped in this task (B1 to B4, J1): all features, by G9.

Not written yet. This turn delivers documents only: the inventory, the three charts (v1), Astra's
review with the lead's rulings, and a site proposal. No site code changes before the owner's
answers and a Spec talk-through.

## To Do

Lanes: boot - the four bootstrap reading workers (one draft file each); inv - inventory workers (read-only, one output file each); map - chart workers (one chart
each); lead - the lead's own files. Items in different lanes can run at the same time.

- [x] **I1** (-) `inventory/limits.json`: one row per item of the limit and continuity sets. *Verify:* lead checks row counts against the sets and reads 10 rows against the sources. *Owner:* general-purpose subagent (Sonnet, medium) - reading and classifying, checkable. *Prompt:* prompts/inventory-common.md + prompts/I1.md. *Par:* lane inv; after none
  Result: 173 rows in 8 sets; lead checked the set counts and read 29 rows with their routes. Sonnet medium, 176k tokens.
- [x] **I2** (-) `inventory/derivatives.json`: one row per item of the differentiation and abstract-function sets. *Verify:* as I1. *Owner:* general-purpose subagent (Sonnet, medium). *Prompt:* prompts/inventory-common.md + prompts/I2.md. *Par:* lane inv; after none
  Result: 292 rows (195 unique: `differentiation_100_v4` equals the 97-item set); lead sampled 12 rows. Sonnet medium, 182k tokens.
- [x] **R1** (-) `roadmap/limits.yaml`, `limits-routes.json`, `limits-notes.md`: the limits chart. *Verify:* lead's script - YAML parses, links resolve, every leaf reachable, every inventory row routed or unrouted with a reason; lead walks 10 rows. *Owner:* general-purpose subagent (Opus, medium) - design judgment. *Prompt:* prompts/roadmap-common.md + prompts/R1.md. *Par:* lane map; after I1
  Result: v1: 22 nodes, 17 leaves, 158 routed, 15 unrouted; `check.py` 0 errors; lead walked 19 routes. Opus medium, 153k tokens.
- [x] **R2** (-) `roadmap/derivatives.yaml` and its routes and notes. *Verify:* as R1. *Owner:* general-purpose subagent (Opus, medium). *Prompt:* prompts/roadmap-common.md + prompts/R2.md. *Par:* lane map; after I2
  Result: v1: 20 nodes, 15 leaves, 272 of 292 rows routed (175 of 195 unique); `check.py` 0 errors; lead walked 16 routes on v1.1 and moved 1 row to unrouted. Opus medium, 153k tokens.
- [x] **R3** (-) `roadmap/integrals.yaml` and its routes and notes, from the teacher's technique list. *Verify:* as R1, with the 129 listed items as rows. *Owner:* general-purpose subagent (Opus, medium). *Prompt:* prompts/roadmap-common.md + prompts/R3.md. *Par:* lane map; after none
  Result: v1: 24 nodes, 19 leaves, 113 routed, 16 unrouted (the d( ) drills); `check.py` 0 errors; lead walked 14 routes on v1.1, all correct. Opus medium, 203k tokens.
- [x] **I3** (-) `inventory/site-derivatives.json`: route the site's own 112 derivative templates (28 skills, `docs/skill-examples.md`) through the derivatives chart. *Verify:* lead reads the problem rows and fixes the chart or the route. *Owner:* general-purpose subagent (Sonnet, medium). *Prompt:* prompts/I3.md. *Par:* lane inv; after R2
  Result: 112 rows; 102 routed on the first pass; the 10 problem rows showed 3 chart gaps (a constant, a vector derivative, a symbolic f), fixed in `roadmap/apply_rulings.py`; all 112 route now. Added after the advisor's check: the owner's step 1 named the site's own items. Sonnet medium, 121k tokens.
- [x] **L1** (-) `roadmap/check.py`, `roadmap/render.py`, `roadmap/roadmap.html`: the lead's check script and the merged first version (three charts, the abstract layer, open questions). *Verify:* the script passes on all three charts. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after R1, R2, R3
  Result: `roadmap/check.py` passes on the three charts (v1 and v1.1). The merged view is `roadmap/roadmap.html` (made by `roadmap/render.py`), not a markdown file.
- [x] **A1** (-) `reviews/astra-review.md`: Astra reviews the charts against the inventory and the CED. *Verify:* lead runs each counterexample through the chart before accepting a finding; rulings in `reviews/rulings.md`. *Owner:* Codex `gpt-6.3-astra` (high) - the owner asked for it. *Prompt:* prompts/A1.md. *Par:* lane lead; after L1
  Result: 21 findings; lead accepted 11, 7 in part, rejected 3 (`reviews/rulings.md`); changes applied by `roadmap/apply_rulings.py`, v1 kept in `roadmap/v1/`; v1.1: limits 23/18, derivatives 20/15, integrals 22/17 (nodes/leaves).
- [x] **O1** (-) `roadmap/apply_owner_answers.py`, `roadmap/limits.yaml`, `roadmap/integrals.yaml` and their routes: apply G5 (the card is the root; the kinds of integral are side entries) and G6 (the ∞ − ∞ leaf is removed; its 4 rows are unrouted). *Verify:* `check.py` on the three charts. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after G2 to G9
  Result: v1.2. Limits 22 nodes, 17 leaves, 154 of 173 rows routed; integrals 21 nodes, 17 leaves, 113 of 129; derivatives unchanged (174 of 195 unique). `check.py` passes. v1.1 kept in `roadmap/v1.1/`.
- [x] **M1** (-) `roadmap/render.py`, `roadmap/labels-zh.yaml`, `roadmap/roadmap.html`, `roadmap/<chart>.zh.mmd`: draw each chart as a Mermaid flowchart (G10), with short Chinese labels, above the full text of the nodes. *Verify:* lead opens the three rendered flowcharts. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after O1
  Result: three flowcharts render (left to right, a leaf that several branches reach is drawn once per branch, so no line crosses); 56 formulas render with no error; lead viewed the three screenshots.
- [x] **B1** (-) `bootstrap/QA.md`: standing-Spec draft for curriculum, question generation and grading. *Verify:* lead samples requirements against the code. *Owner:* general-purpose subagent (Sonnet, medium). *Prompt:* prompts/bootstrap-common.md + prompts/B1.md. *Par:* lane boot; after G9
  Result: 11 features, about 60 requirements, 4 charts. 220k tokens.
- [x] **B2** (-) `bootstrap/UA.md`: draft for the practice screen. *Owner:* general-purpose subagent (Sonnet, medium). *Prompt:* prompts/bootstrap-common.md + prompts/B2.md. *Par:* lane boot; after G9
  Result: 12 features, about 85 requirements, 6 charts. 242k tokens.
- [x] **B3** (-) `bootstrap/MA.md`: draft for progress, mastery, storage and transfer. *Owner:* general-purpose subagent (Sonnet, medium). *Prompt:* prompts/bootstrap-common.md + prompts/B3.md. *Par:* lane boot; after G9
  Result: 11 features, about 50 requirements, 6 charts. 223k tokens.
- [x] **B4** (-) `bootstrap/KA.md`: draft for accounts, online save, the teacher page and the server. *Owner:* general-purpose subagent (Sonnet, medium). *Prompt:* prompts/bootstrap-common.md + prompts/B4.md. *Par:* lane boot; after G9
  Result: 9 features, about 60 requirements, 6 charts. 245k tokens.
- [x] **J1** (-) `bootstrap/head.md`, `bootstrap/join.py`, `docs/spec.md`, `docs/research/docs-and-code-drift.md`: the lead's check of the drafts, the header and project-wide part by hand, and the join by script. *Verify:* 43 features and 243 requirements with IDs; no `Code:` pointer and no line number left; the 22 Mermaid charts parse. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after B1 to B4
  Result: `docs/spec.md` (43 features F1 to F43, 243 requirements, 8 project-wide items C1 to C8, every flow `draft`); 22 charts parse with Mermaid 11.4.1; lead checked 23 sampled requirements against the code (QA 4, UA 6 by string search, MA 9, KA 4): 20 matched in full, and for 3 the lines read showed only part of the claim. Five feature pairs describe one behaviour from two sides (F5/F14, F8/F13, F26/F18, F28/F19, F29/F22): the lead compared them, found no conflicting constant, and the join adds a cross-reference to each. "Shared with" lines name feature IDs, not source files. Of the 243 requirements, 172 cite an earlier task document, 21 cite another document (README, `docs/acceptance.md`), and 50 cite only the code. No login code, hash or name is in the Spec or the drafts (searched). The workers' conflict, drift and unknown lists are in `docs/research/docs-and-code-drift.md` (copied by the script). Not verified: the other requirements.
- [x] **L2** (-) `docs/research/first-move-charts.md`, `docs/research/practice-strands-site.md`: research entries, including the site proposal. *Verify:* owner reads the proposal. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after A1
  Result: both research entries written; the proposal is not approved (owner's questions G2 to G5).

Project obligations (decided at the code phase): standing Spec bootstrap and merge; README and
`help.html` sync; version bump and What's new; DESIGN.md; design review; deploy and live `/help`
check; iPhone check for keyboard changes. None applies to this documents-only turn.

## Acceptance

Not started for the site work (no Spec change yet).

Standing Spec merged: bootstrap recorded: B1 to B4, J1 (2026-12-18; `docs/spec.md` F1 to F43, C1 to C8).
GRSTA findings: none yet.
Open / deferred / owner checks: every flow of the standing Spec is `draft`; the drift list in
`docs/research/docs-and-code-drift.md` is not acted on; nothing is committed (the owner has not asked).
