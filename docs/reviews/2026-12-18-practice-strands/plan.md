---
task: 2026-12-18-practice-strands
phase: done      # phase 1 (1.5.0): go-ahead G19 on 2026-12-18; loop-back G28 to G30 and release on 2026-12-23
# phase values: grill | research | spec | todo | implement | acceptance | done
scope: ap-calculus-practice (whole site: curriculum, question types, progress) + the teaching roadmap
branch: feat/strands-roadmaps (code and documents; `docs/practice-strands` and `exp/roadmap-interactive` are merged into it)
version: 1.4.0 → 1.5.0 (site phase 1), released 2026-12-23
commits:
  - 38c77f0: documents only on branch `docs/practice-strands` - roadmap v1.2 (check.py passes on three charts), standing Spec bootstrap (43 features, 243 requirements, 22 charts parse)
  - 46b9eaf: interactive roadmap (G28, G29), 698 unit tests; 5801cf2: review fixes (23 findings, no P0)
  - be05d4a: merged into `feat/strands-roadmaps` with 31a26fd and 96d7e63; a888a5f: the dialog opens in its final layout; e9b0cfc: a mark stays on the line of its formula; 95addcb: a chart opened by its link stays in place on slow connections
  - 2bc3852: after Skip on the math keyboard the next question takes the keys (G30); CI green, 298 browser tests
  - 62c3e99: release commit on `main`; CI green, production deployment fccff777
---

# Practice strands: limits, derivatives, integrals, abstract functions, and the first-move roadmap

## State after the Opus session (2026-12-18, evening)

- Done: Astra code review A3 (rulings in `reviews/rulings-code.md`; 9 of 10 fixed, item 6 left for 1.5.1);
  G20 move (T10); end-to-end tests in Chromium, Firefox and WebKit 247 passed, 0 failed, 65 skipped
  (Chromium-only visual tests); `npm run design:capture` 57 captures, routine review of the touched
  states passed (T11); both branches pushed (`main` untouched at 7b971bf); X1 experiment on
  `exp/astra-roadmap` (commit 69032e1, local only); G26: 1.5.0 keeps the current chart.
- Preview for T9: https://preview-1-5-0.ap-calculus-practice.pages.dev (deployment e4fb47ad, commit
  a3ecf1b). It uses the production D1 database (`wrangler.toml` binds `DB` at the top level, so
  preview deployments share it); 1.5.0 changes no stored format (S7), but signing in there writes to
  the real account.
- Next: the owner's iPhone check (T9), then T8, the Acceptance walk, P1 and P2.

## Handover (2026-12-18, from the Fable lead to an Opus session; owner: "任务记下来，让opus xhigh接手。你的工作到这里。新的opus先让astra看一眼改动。")

State
- Checkouts: `~/Developer/ap-calculus-practice` on `docs/practice-strands` (documents only) and the
  worktree `~/Developer/ap-calculus-practice-strands` on `feat/strands-roadmaps` (code; the documents
  branch is merged into it; tip 1189b2c). Nothing is pushed; `main` is untouched at 7b971bf.
- Phase 1 (version 1.5.0) is implemented and committed: T1 to T7 are ticked below with their results;
  `reviews/release-review.md` holds the design review. S3 was rewritten for G20 but its code is NOT
  done yet.
- Owner's last answers (G20 to G24): the Roadmap button goes to the right of the question title; the
  side list stays under the chart on a phone; the Playwright browsers may be downloaded; push the
  branches as they are (the repository is public); a Cloudflare preview deployment first, for the
  owner's iPhone check, then the release.
- Running or left behind by the lead: `npx playwright install chromium firefox webkit` was started
  in the worktree (log: the lead's scratchpad; check `ls ~/Library/Caches/ms-playwright` for
  `webkit-2359` before running WebKit tests, and run the install again if it is missing); a
  `vite preview` of an older build may still listen on port 4174 (the lead's process; stop it by its
  process id if it is in the way); `playwright.chrome.config.ts` in the worktree is local and
  git-ignored.

What is left, in order
1. First, as the owner asked: let Astra (Codex `gpt-6.3-astra`, effort high; memory note
   `astra-codex-model`: `CODEX_MODEL=gpt-6.3-astra CODEX_EFFORT=high ~/.claude/bin/codex-step <ws> <step> -C <ws> --skip-git-repo-check`,
   read-only review) look at the change `git diff 7b971bf..feat/strands-roadmaps -- . ':!docs'`
   against S1 to S7. Verify each finding before acting on it (its severities run high).
2. G20: move the Roadmap button to the right of the question title (`src/main.ts` question view,
   `src/style.css`); the button row under the answer goes back to Check, hint, Skip; update
   `tests/strands.spec.ts` (S3 acceptance: visible and working at 390 px with the math keyboard
   open; Check, hint and Skip on one row at 320 px), README, `help.html`, the What's new text and
   DESIGN.md 5.5b where they say "beside Need a hint?".
3. With the downloaded browsers: `npm run test:e2e` (three browsers) and `npm run design:capture`;
   look at the new states 17 to 19; fix what they show. Unit tests: `npx vitest run` (653 pass now).
4. Push `docs/practice-strands` and `feat/strands-roadmaps` (owner G23: as they are). Not `main`.
5. Preview deployment for the owner's iPhone check (G24): `npm run build`, then
   `npx wrangler pages deploy dist --project-name ap-calculus-practice --branch <a preview branch name>`
   (README "Cloudflare Pages"; `npx wrangler whoami` first: only the owner can log in). Check whether
   the preview shares the production D1 database before anyone signs in on it. Give the owner the
   preview address and the list for T9.
6. After the owner's iPhone check: T8 (fetch, fast-forward `main`, production deploy, live checks),
   then the Acceptance walk and the merge of S1 to S7 into `docs/spec.md` (P1), and "Current
   conclusions" of the research documents (P2).
- Rules: `AGENTS.md`, `~/.claude/CLAUDE.md` (replies to the owner in Chinese by the ste-zh rules;
  decisions as clicks), this plan (keep it current; every file change is a To Do item).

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
| G15 | May the phase 1 Spec (S1 to S7) be implemented? | Agree and start / change the Spec first / pause the site work | Not approved. The owner rejected the form of the charts: "然后这也不是我想象中那种流程图，不是流程图应该是判断加循环吗？现在直接就是一下分出这么多类别，就很难说呀。我的比如说积分最后一定是变成公式积分，对不对？幂函数什么那几个，对吧？最后一定是公式积分，只不过前面是怎么拆过来的。然后比如说如果是相乘的几项，我们应该每一项去看看，然后该 substitution 做 substitution， 该 integration by parts 做 integration by parts， 对吧？然后求导也是这样，就是最后一定是公式求导，然后 sin cosine 这样的东西，只不过是怎么变成这些东西，是吧？就上来我们先要判断的是什么什么什么东西，所以它应该是一个相互联系的一张图，然后最后我们的结果都是一样的，就是那个公式。然后前几步也不要一上来就是7、8个判断分支，那谁做得出来呢？对吧？一定是一点一点去把它拆开，然后最后发现要做的就是那么几个 rules 和那个公式，对吧？这个你也好好想一下，然后和 Astra 讨论一下。" | 2026-12-18 |
| G16 | Did the lead read G11 correctly (typed-answer items in every strand, no choice item)? | Yes, no choice items / typed items first, ask again at the integrals phase | "对，不要选择题" | 2026-12-18 |
| G17 | Are the v2 charts (one yes/no at a time, one step, back to the top, every path ends at the formula) the flowchart the owner meant? | Yes, finish in this form / right direction, details to change / not yet | "是，按这个形式定稿" | 2026-12-18 |
| G18 | Order of the questions in the integrals loop? | Substitution fits, then fraction, then parts / the three-question card as taught | "先是先看分式情况，然后能积分的因子部分积分" - lead's reading: after "table" and "sum", ask "a polynomial fraction" first (rewrite it); then put the factor you can integrate into d(□), and ask whether the rest is a table function of □ (substitution), else swap (parts) | 2026-12-18 |
| G19 | May the phase 1 Spec (S1 to S7, with S2 and S4 rewritten for the loop form) be implemented? | Agree and start / change a chart or the English wording first / change the Spec first / stop here | "同意，开始实现" | 2026-12-18 |
| G20 | Where does the Roadmap button sit on the practice card? (S3 says beside the hint button, hidden with that row when the phone keyboard is open. Found in review: on a phone the keyboard is usually open, so the button cannot be reached; with the keyboard closed it pushes Skip to a second row at 390 px and narrower, which includes 375 px iPhones.) | At the right of the question title (always reachable, same place on every width) / keep it beside the hint button / also in the keyboard's top bar | "题目标题的右边" | 2026-12-18 |
| G21 | On a phone, where is the "handle these first" list of a chart? (S2.2: under the chart) | Above the chart, folded / under the chart as now | "图的下面" | 2026-12-18 |
| G22 | May the lead download the Playwright 1.63 browser builds (Chromium, Firefox, WebKit; from Playwright's own download server) to run the end-to-end tests in all three browsers and `npm run design:capture`? | Yes / no, release on the Chrome runs | "可以下载" | 2026-12-18 |
| G23 | The GitHub repository `kangaroologist-ai/ap-calculus-practice` is PUBLIC (`gh repo view`; the README says private). The documents branch holds `inventory/*.json` with expressions and short descriptions of AP Classroom items. Push? | Move the inventory files out of the repository, then push / push as it is / do not push | "原样推送" | 2026-12-18 |
| G24 | Way to the release (AGENTS.md: an iPhone check comes before a release that touches touch handling) | A Cloudflare preview deployment for the owner's iPhone check, then release / release now / wait | "先发预览版给我在 iPhone 上检查" | 2026-12-18 |
| G25 | (owner's own request, to the Opus lead) | - | "让astra试着把flow chart做的更好懂更直观，我看看实力如何。" - an experiment: Astra (high) reworks the chart's presentation on its own branch; the decisions and their order stay as approved (G17, G18); wording changes come back as proposals | 2026-12-18 |
| G26 | Does Astra's reworked chart (X1: route highlight, Yes/No walk) go into 1.5.0? The preview uses the chosen version. | Into 1.5.0 (merge, design review, retest, then preview) / 1.5.0 keeps the current chart, Astra's later as 1.5.1 / do not use it | "1.5.0 用现在的图" - Astra's version stays on `exp/astra-roadmap` for a later 1.5.1 | 2026-12-18 |
| G27 | Found by the owner on the preview (T9): after a few questions there is no way back to the first screen; reload does not help and there is no back control. Cause: the first screen shows only when no practice session exists (`src/main.ts:403`; the same in 1.4.0 at `src/main.ts:414` of 7b971bf), and a session ends only at "All caught up". Fix it in 1.5.0? Where is the way back? | Fix in 1.5.0 / release 1.5.0 and fix in 1.5.1; the site logo / a back icon on the practice card / both | "放进 1.5.0 修"; "左上角标志" | 2026-12-20 |
| G28 | (owner's own request, after looking at the roadmap again) | - | "roadmap感觉有点难懂，感觉可以配一些代数式？点一下还能看个例子啥的？多一些交互和动态。参考一个skill里的交互和解释推导，不用太照着来。" - reference: the owner's `lecture-notes` skill (step-by-step derivations in which parts of the same name fly to their new place; guess before you see). Lead: a prototype first, on the branch `exp/roadmap-interactive` (T13); the Spec change of S2 and S4 follows the owner's answer | 2026-12-23 |
| G29 | Which version gets the new roadmap (prototype of T13, tried as a private page)? | Into 1.5.0: tests, documents, reviews and the CI fix first, then the preview for the iPhone check / 1.5.0 with the old chart, the new one as 1.5.1 / change the prototype first | "放进 1.5.0" - replaces G26; the experiment X1 (`exp/astra-roadmap`) is not used | 2026-12-23 |
| G30 | Found while checking the preview, in 1.4.0 too: in the Safari engine, after Skip on the math keyboard, every second question starts without focus and all keys are lost. Fix it in 1.5.0? | Into 1.5.0 (fix, test, CI and preview again, then one iPhone check for everything) / not now, recorded for later | "放进 1.5.0" | 2026-12-23 |

Standing Spec check for G28 and G29 (`docs/spec.md`, `Last merged: 2026-12-18 2026-12-18-practice-strands
(bootstrap)`): touched items F12 (dialog, by S3), F21, F23.2 (reduced motion), F23.3 (dialogs), F23.7.
Conflicts: none. `docs/design/DESIGN.md` 5.5b said "no animation, a selection changes only colours";
that sentence goes, and section 7 gains a row for motion that explains a step (S6).

CI finding (2026-12-23, by the planning check): every GitHub run of `feat/strands-roadmaps` so far failed
(7599735, 7f0bb61, d4ec2af, 30953cb), always in the test "at 320 px Check, hint and Skip stay on one
row" in Firefox and WebKit on Linux. The row had 9.6 px to spare with the Mac's system font (278 px
inside, 268.4 px needed) and needs 290.6 px in a wide font (Verdana), so Skip wraps. The row has the
same width in 1.4.0, so it is not from this task; the test is. The local runs passed and nobody had
looked at the CI result. Fix: T14.

Lead's reading of G15 (2026-12-18): v1.2 is a classification tree (one decision fans out into up to six
classes). The owner wants a procedure: a loop of small yes-or-no decisions, each followed by one step
that makes the problem simpler, going back to the start until only a table formula is left; every
path ends at the same place (the formula); the first step must not offer seven or eight branches. The
charts are redone in that form (v2) and discussed with Astra before the owner sees them. S2 and S4 of
the phase 1 Spec describe the tree form and are revised after the owner agrees to v2; S1, S3 and S5 to
S7 do not depend on the form. `phase` goes back to `research`.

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

### Site phase 1: strands and roadmaps (version 1.5.0)

Written 2026-12-18 from G7, G8 and G10 to G13. Each later phase (integrals first, by G8) gets its own
Grill round and its own change list in this document.

- **S1 → F12 (change of F12.1)** The welcome card lists four strands in this order: Limits,
  Derivatives, Integrals, Graphs and tables. The Derivatives row carries today's start control
  ("Start practicing", or "Continue practicing" with the line "Level N · <skill>") and starts practice
  exactly as today. The Limits, Integrals and Graphs and tables rows show "Coming soon" and have no
  start control. The Limits, Derivatives and Integrals rows each have a "Roadmap" link to that chart
  on the roadmap page. The Graphs and tables row says in one line that its items are the table and
  graph branches of the three roadmaps. (Added 2026-12-20 by G27) During a session the site logo opens this card and keeps the session: the start control reads "Continue practicing" with the current question's skill and returns to the same question; the logo on the roadmap and help pages opens `/#topics`; a reload shows the open question. *Accept:* an end-to-end test finds four strand rows, one start
  control (in Derivatives), three roadmap links with the targets `#limits`, `#derivatives`,
  `#integrals`; the existing start and continue tests pass unchanged; an end-to-end test opens the card from a session by the logo and returns to the same stored question. *From:* G7, G13, G27
- **S2 → new feature "Roadmap page"** (rewritten 2026-12-18 after G15 and G17: the charts are loops,
  not trees) A static English page "Roadmaps" (`/roadmap.html`) with the site header, a link back to
  practice, and three sections that `#limits`, `#derivatives` and `#integrals` open.
  1. Each section draws one chart from the chart data (S4) as a flowchart with a loop: a start; the
     yes-or-no decisions one under the other; beside each decision the one step that its "yes" leads
     to; the last "no" leads to the last step; from every step a line goes back to the start; the end
     is where the first decision says yes (the limits chart has a second end, "the limit is ±∞").
     One exception, from the owner's order of the integrals loop (G18): the decision "can a factor
     go into d(□)" has its "no" beside it (the quiet stop node) and its "yes" below (corrected
     2026-12-18 after the visual check; the drawing was right, this sentence was not). A decision, a step and an end have different shapes,
     and every decision shows the words "yes" and "no" on its two lines. (Added 2026-12-23 by G28)
     Under its words, every box except the loop box shows a formula that has the look the box is about,
     for example x²·eˣ under "a product?". Where the formula now says it, the words are shorter than in
     the chart data (14 boxes); the notes give the full words. In the rules, the first piece (u, or A)
     and the second piece (v, or B) have one colour each, and the same pieces have the same colours in
     the examples.
  2. Under the chart (at every width; changed 2026-12-23 by G28) is the side list of that chart, "Handle these first, then
     enter the loop": what you see, and what to do.
  3. (Rewritten 2026-12-23 by G28 and G29; before: a detail panel with notes and finished examples.)
     Above each chart is a row of worked examples: 4 for limits, 5 for derivatives, 5 for integrals. One
     example is always open. The stage (beside the chart; in one column at the bottom of the window, over
     the chart) shows its expression with the piece in question marked, and the question of the box that
     the example stands on.
     a. The student answers Yes or No. The right answer moves the example on, and its reason stays in
        view above the next question or step; a wrong answer shows the reason and stays. After a step, one button goes on: to the next question,
        or back to the top with what is left. "Round N" counts the trips round the loop. The last step
        offers Again and Next example. Back goes back one step.
     b. Play goes through the rest by itself. Any other action, scrolling, or leaving the page stops it.
        (An action is a pointer, a key that scrolls, or a button of the stage.)
     c. Choosing a box (click, tap, or Enter or Space when it has focus) opens an example at a step that
        stands on this box: the open example when it has one, otherwise the first that has, and then the
        stage says that the example is new. The start
        box starts the example again; the loop box shows the moment the example goes back to the top.
     d. The notes button shows the full words, the note and the finished examples of the current box.
     e. When the example moves on, the piece travels along the lines of the chart, and the line behind it
        takes the accent colour. In the expression, parts that stay move from their old place to the new
        one; a part that is used twice leaves from one place to both. The expression changes
        with the answer, not after the trip. A new action ends the motion at once in the final state. The
        current box is never left under the stage: also when a chart is opened by its link or in the
        dialog, after Notes, and for a box that gets the keyboard focus.
     f. Every node can take keyboard focus in the order of the loop.
  4. The chart is real text in the page: a screen reader reads each chart as an ordered list
     ("Start", then each decision with its yes step and its no step, then "back to the start"). The
     reason and the next question are read out when they change; the current box is marked as the
     current step.
  5. The page follows the system light or dark setting with the tokens of `docs/design/DESIGN.md`
     and moves nothing when reduced motion is on.
  6. At 390 px and at 320 px the whole chart fits the width of the screen; the page does not scroll
     sideways.
  7. The page loads no third-party diagram library; formulas use the renderer the site already has.
  *Accept:* a new end-to-end test file: each section shows every node of its chart (counts from the
  data) and its side list, an example goes to its end with the right answers and a wrong answer keeps it
  where it is, a click and a keyboard choice of a box both open an example there, Play reaches the end,
  nothing moves with reduced motion, the three anchors work, no sideways scroll at 390 and 320 px; design captures of the page in light and dark at
  1280 px and 390 px; `rg -n "mermaid" package.json src` finds nothing. *From:* G10, G13, G15, G17, G28, G29;
  `docs/research/practice-strands-site.md` (2,571,900 bytes for the Mermaid library)
- **S3 → F12 (new)** (position changed 2026-12-18 by G20) While a question is shown, a quiet
  "Roadmap" button at the right of the question title opens the Derivatives chart in a dialog: the
  same examples, chart and stage as on the page, without the side list (changed 2026-12-23 by G28), with a link "All roadmaps" to the page and one sentence that says how to use it. The examples do not depend on the current question. The button
  is in the same place at every width and stays reachable when the phone's math keyboard is open;
  at 700 px and narrower it shows its icon only (the word is its accessible name). The dialog
  follows the dialog rules (focus on the title, Esc closes, opening it hides the keyboard and
  cancels the auto-advance countdown). Opening it is not a hint: it writes nothing to progress, the
  next correct answer still counts as independent, and the three hint steps are unchanged. The
  chart does not mark the current question's path. The button row under the answer (Check, hint,
  Skip) is as it was before this task. *Accept:* end-to-end tests: the dialog opens and closes by
  button and by Esc; after opening it, a correct first answer adds one to the streak; the hint
  button still reads "Need a hint?"; at 390 px with the math keyboard open the button is visible
  and opens the dialog; at 320 px Check, hint and Skip are on one row. *From:* G12, G20
- **S4 → new feature "Roadmap page" (data)** (rewritten 2026-12-18) The three charts are data in
  the repository, made by a script from `roadmap/v2/*.yaml` of this task (the start, the decisions
  with their yes and no targets, the steps, the end, the side list, the notes) and from the examples
  of the v1.2 leaves that each step absorbs; nothing is typed again. The site shows English only.
  A unit test fails when a decision lacks a yes or a no target, a target names a missing node, a
  node cannot be reached from the start, a step does not lead back to the start, no end can be
  reached, a chart has more than 6 decisions, or a node has no English text. (Added 2026-12-23 by G28)
  The formulas of the boxes and the 14 examples (127 steps) are written for the site, not made from the
  task folder. A unit test follows every example along the lines of the chart, works out every line of it
  numerically and compares it with the example as given, and fails when a box has no formula or no example
  reaches it. *Accept:* the unit tests; the decision counts equal v2 (limits 3, derivatives 5, integrals
  5). *From:* G15, G17, G18, G28
- **S5 → F21 (change of F21.1 and F21.2)** The help page gains a section "Roadmaps": the four
  strands, the roadmap page, the Roadmap button, and that opening a roadmap is not a hint. `README.md`
  says the same in Chinese (and no longer says the site is derivatives only). The version is 1.5.0
  with a What's new entry. *Accept:* `tests/version-sync.test.ts`; the lead reads both documents
  against the running page; the live `/help` shows the new section after the deploy. *From:* C1, C2
- **S6 → F23 (new)** `docs/design/DESIGN.md` gains the rules of the flowchart (shapes, tokens, marks,
  the phone frame, the stage, the two piece colours, the motion that explains a step) and of the strand rows. The release passes a full design review
  (a new page and a new component) with no P0 or P1 finding open. *Accept:* the review report in
  `reviews/`; `npm run design:capture` covers the welcome card, the roadmap page and the dialog.
  *From:* C3
- **S8 → F12 (change of F12.7)** (added 2026-12-23 by G30) Skip (shown as "Next question →" once the worked
  solution is shown) finishes the question as skipped and loads the next. Next keeps the phone keyboard
  open. After Skip on the bar of the math keyboard, and after the site logo and Continue practicing, the
  answer field of the question has the focus and takes the next key, in Chromium, Firefox and Safari.
  *Accept:* `tests/app.spec.ts` "after Skip on the phone keyboard the keys go into the new question" in all
  three browsers; step 5 of T9. *From:* G30
- **S7 (out of scope, recorded for the standing Spec's "Not doing" lists)** Phase 1 adds no item type
  and changes nothing in progress, the progress code, online save, the teacher page or the teacher
  configuration. The "first move" choice item is dropped: items in every strand are typed-answer
  items like today's (G11). The chart does not highlight the current question's path, because that
  would be a hint (G12). *From:* G11, G12

Touched, not changed: F1 (catalogue), F5 and F14 (hint ladder), F15 and F17 (keyboard and the phone
layout), F18 and F26 (learning path), F31 (progress code), F36 (online save), F40 (teacher page),
C4 to C8.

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

Site phase 1 (after the owner's go-ahead on S1 to S7). Lanes: code - one worktree, one writer at a time
(T2 to T4 share files); lead - documents, checks and commits.

- [x] **V1** (-) `roadmap/v2/*.yaml`, `roadmap/render_v2.py`, `roadmap/roadmap-v2.html`, `roadmap/v2/*.mmd`: redo the three charts in the decision-and-loop form (G15): a start, yes/no decisions, one step after each, a loop back, one end; rare forms in a side list. *Verify:* `render_v2.py` (every v1.2 leaf has one place; routes map); the lead looks at the renders and walks 10 items per chart. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after G15
  Result: limits 3 decisions, derivatives 5, integrals 5; 0 mapping errors; renders viewed.
- [x] **A2** (-) `reviews/astra-discussion-v2.md`, `reviews/rulings-v2.md`: the discussion with Astra that the owner asked for. *Verify:* the lead walks the named items before accepting a point. *Owner:* Codex `gpt-6.3-astra` (high). *Prompt:* prompts/A2.md. *Par:* lane lead; after V1
  Result: 14 points accepted (one a real error in the implicit side note), 2 rejected, Astra's own charts not adopted (`reviews/rulings-v2.md`).
- [x] **W1-W3** (-) `roadmap/v2/limits-walks.json`, `derivatives-walks.json`, `integrals-walks.json`: walk every item of the teacher's sets and of the site through the v2 charts by the yes/no questions; the lead fixes the charts from the problem lists; a second pass on the problem items. *Verify:* counts of passes; the lead reads every problem entry. *Owner:* three general-purpose subagents (Sonnet, medium). *Prompt:* prompts/walk-common.md, W1.md, W2.md, W3.md. *Par:* lane inv; after G17, G18
  Result: first pass 133/154, 280/286, 97/113; after the lead's changes 152/154, 284/285, 111/113 (`reviews/rulings-v2.md`). About 410k worker tokens.
- [x] **V2** (-) `roadmap/v2/integrals.yaml` (G18 order), `roadmap/v2/text-en.yaml`, `roadmap/render_v2.py`, `roadmap/roadmap-v2.html`, `roadmap-v2-en.html`: the final v2 data, the English notes and side lists, both renders. *Verify:* `render_v2.py` reports 0 errors for zh and en; the lead looks at the renders. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after W1-W3
  Result: 0 errors; decisions 3 / 5 / 5; renders viewed.
- [x] **T1** (S1-S7) worktree `../ap-calculus-practice-strands`, branch `feat/strands-roadmaps` cut from `docs/practice-strands`: set up (symlink `node_modules`). *Verify:* `npm run build` and the unit tests pass before any change. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after the go-ahead
  Result: worktree `../ap-calculus-practice-strands` on `feat/strands-roadmaps`; before any change `npx tsc --noEmit` passed and `npx vitest run` passed 607 tests in 41 files.
- [x] **T2** (S4) `roadmap/build_site_data.py` (task folder), `src/roadmap/charts.json` (lead: done, commit 724c9fd on the feature branch: 8 / 12 / 12 nodes, 3 / 5 / 5 decisions, side lists 5 / 7 / 4); `src/roadmap/data.ts`, `tests/roadmap-data.test.ts` (moved into the T3 loop, one writer run): make the chart data by script from v2 (with the examples of v1.2) and write the types and the integrity test. *Verify:* the unit test; decision counts 3, 5, 5. *Owner:* lead for the script and the JSON (a copy by code), then role `implementer` through `code-loop` (Opus, medium) for the types and the test, reviewer role `codex-review`. *Prompt:* prompts/T2.md, prompts/T2-checks.txt. *Par:* lane code; after T1
  Result: data by the lead's script (commits 724c9fd, a4411f3: every example of the absorbed leaves; regenerating gives no diff); the types and the integrity test came with T3.
- [x] **T3** (S2) `src/roadmap/chart.ts`, `src/roadmap/roadmap.css`, `src/roadmap-page.ts`, `roadmap.html`, `vite.config.ts`, `tests/roadmap-layout.test.ts`, `tests/roadmap.spec.ts`: the flowchart component (the loop layout: a spine of decisions, a step beside each, the line back to the start; the side list; the detail panel; keyboard) and the page. *Verify:* checks file (type check, unit tests, build); the lead runs the end-to-end tests and looks at the page. *Owner:* role `implementer` through `code-loop` (Opus, medium) - a new component with layout logic; reviewer role `codex-review`. *Prompt:* prompts/common.md, prompts/T3.md, prompts/T3-checks.txt. *Par:* lane code; after T2
  Result: code-loop, writer Opus medium ($2.88 in two runs), Codex reviewed twice; the one finding left was the example cap in the lead's data script (fixed). Lead: one fix (JSON import attribute, needed by the test runner); `npx tsc --noEmit` passes; 653 unit tests pass (46 new); `vite build` passes (page script 19 kB); the 5 tests of `tests/roadmap.spec.ts` pass in installed Chrome; captures at 1280 and 390 px, light and dark, viewed; no sideways scroll at 390 px. Commit 02f8562. Not verified: Firefox and WebKit (the browsers of this Playwright version are not downloaded on this machine).
- [x] **T4** (S1, S3) `src/main.ts`, `src/style.css`, `tests/app.spec.ts` (or a new spec file): the strand rows on the welcome card, the Roadmap button and the dialog. *Verify:* checks file; the lead runs the end-to-end tests. *Owner:* role `implementer` through `code-loop` (Opus, medium); reviewer role `codex-review`. *Prompt:* prompts/T4.md, prompts/T4-checks.txt. *Par:* lane code; after T3
  Result: code-loop, writer Opus medium ($1.89 in two runs), Codex reviewed four times; one question round (the shared component came into scope for two fixes; heading "Choose a topic"); the last open P2 (the dialog's accessible name) fixed by the lead. Lead also replaced the repeated "Roadmap" and "Coming soon" labels on the welcome card by icons with a tooltip and a spoken name (the owner's interface rule; the lead's own prompt had wrongly allowed text). Commit cd4b6b4.
- [x] **T5** (S1-S4) the lead's review of T2 to T4: read each last diff, run the full unit and end-to-end suites and the build, apply the `~/.claude/codex.md` checklist, commit. *Verify:* test counts in the commit record. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T4
  Result: `npx tsc --noEmit` passes; 653 unit tests pass; `vite build` passes; `tests/roadmap.spec.ts` and `tests/strands.spec.ts` (7 tests) pass in installed Chrome. Full end-to-end runs in installed Chrome (`playwright.chrome.config.ts`, local and uncommitted): feature branch 97 of 102 passed; unchanged code 91 of 95 passed in the same setup; the failing tests differ from run to run. Two of them (`tests/app.spec.ts:1332`, `tests/flow.spec.ts:326`) failed more than once on the feature branch and never on the unchanged code while other jobs were also driving Chrome; repeated 10 times each with Chrome otherwise idle, both branches passed 30 of 30. One test asserted old wording (fixed). The lead read the whole diff of `src/roadmap/` and the three test files after the advisor's check; `tests/roadmap-data.test.ts` no longer reads the task documents (commit 822e91b). Not run: Firefox and WebKit (their builds for Playwright 1.63 are not on this machine). Commits 02f8562, cd4b6b4.
- [x] **T6** (S5) `README.md`, `help.html`, `src/whats-new.ts`, `package.json`, `package-lock.json`: documents, What's new and version 1.5.0 (`npm version 1.5.0 --no-git-tag-version`). *Verify:* `tests/version-sync.test.ts`; the lead reads both documents against the running page. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T5
  Result: README (new section 板块和路线图; first paragraph; 六级课程 says it is the Derivatives strand), `help.html` (section "Topics and roadmaps", nav link), What's new 1.5.0, version 1.5.0 by `npm version`; `tests/version-sync.test.ts` passes. Commit 3851c87. Not done: the lead has not read the documents against the live site (nothing is deployed).
- [x] **T7** (S6) `docs/design/DESIGN.md`, `scripts/design-capture.ts`, `reviews/context.md`: the design rules, the new captures, then a full design review. *Verify:* `visual-checker` (Sonnet, high) on the captures (more than four images); `design-reviewer` (Sonnet, high) report; the lead grades the findings and fixes P0 and P1. *Owner:* lead for the documents and the grading; agents as named. *Prompt:* prompts/T7-visual.md, reviews/context.md. *Par:* lane lead; after T6
  Result: DESIGN.md 5.5a and 5.5b; `scripts/design-capture.ts` gains states 17 to 19 (not run: it needs WebKit); full review by `design-reviewer` (Sonnet, high): 12 findings, no P0, 3 P1 fixed, 4 marked as Spec conflicts; `visual-checker` (Sonnet, high): 5 of 8 criteria pass, 1 real defect fixed for 390 px, 2 were the criteria's own error. Record: `reviews/release-review.md`; key frames in `evidence/`. Commit 3851c87. Open: on a phone with the keyboard closed the Roadmap icon pushes Skip to a second row (measured at 390, 360 and 320 px after the overlap fix of commit 822e91b); see G20. The review ran degraded: three lens skills and the impeccable detector were not available to the reviewer.
- [x] **A3** (S1-S7) `reviews/astra-code-review.md`, `reviews/rulings-code.md`: Astra reviews the code change, read-only, as the owner asked in the handover. *Verify:* the lead checks each finding in the code or the browser before acting. *Owner:* Codex `gpt-6.3-astra` (high), read-only sandbox. *Prompt:* prompts/A3.md. *Par:* lane lead; after T7
  Result: 10 findings (4 P1, 5 P2, 1 P3 as given); lead: 1 accepted as P1, 8 accepted or in part at P2/P3, 1 not checked yet; 6 fixed in commit 0f02bc0; after G26, items 5, 7 and 10 fixed in commit a3ecf1b (2 new end-to-end tests); item 6 (focus after auto-scroll, P3) left for 1.5.1, where the X1 version changes that behaviour (`reviews/rulings-code.md`).
- [x] **T10** (S3, S4, S5) `src/main.ts`, `src/style.css`, `src/formula.ts`, `tests/strands.spec.ts`, `tests/formula-speech.test.ts`, `tests/roadmap-data.test.ts`, `src/roadmap/charts.json` (by `roadmap/build_site_data.py`), `roadmap/v2/text-en.yaml`, `roadmap/v2/integrals.yaml`, `README.md`, `help.html`, `roadmap.html`, `src/whats-new.ts`, `docs/design/DESIGN.md`: the G20 move and the A3 fixes. *Verify:* `npx tsc --noEmit`; `npx vitest run`; `tests/strands.spec.ts` in Chromium; screenshots at 1280, 390 (keyboard open) and 320 px. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after A3
  Result: commit 0f02bc0. tsc passes; 656 unit tests pass in 44 files (3 new); `tests/strands.spec.ts` 4 of 4 pass in Chromium; the lead viewed the three screenshots (`evidence/g20-*.png`).
- [x] **X1** (S2) experiment for G25, worktree `../ap-calculus-practice-astra-chart`, branch `exp/astra-roadmap` cut from `feat/strands-roadmaps` at 8afd9d7: Astra makes the flowchart easier to read (`src/roadmap/layout.ts`, `chart.ts`, `roadmap.css`, `src/roadmap-page.ts`, `roadmap.html`, the roadmap tests); `charts.json` and the decision logic stay; wording only as a proposal table. *Verify:* `npx tsc --noEmit`, `npx vitest run`, `npm run build`, `tests/roadmap.spec.ts`; the lead captures before and after at 1280 and 390 px, light and dark, and shows them to the owner, who decides whether it goes into 1.5.0. *Owner:* Codex `gpt-6.3-astra` (high) as the writer, by the owner's request (not the default writer role). *Prompt:* scratchpad `astra-chart/common.md`, `X1.md` (copied to `prompts/X1.md` at the end). *Par:* own worktree, parallel to the G20 move (no shared files except the roadmap tests); after G25
  Result: commit 69032e1 on `exp/astra-roadmap` (not pushed, not merged). Astra ran 10 min; it reports tsc, 657 unit tests and the build pass; its sandbox blocked the browser. Astra changed: a guided walk (Yes / No / Continue buttons in the detail panel), the route from Start to the chosen box drawn in the accent colour with its line back to the start, a Start icon, dashed return lines for the other steps, one-line labels on wide screens, a "Show on chart" button in the panel, no node wording changes. Outside the brief: it bumped the version to 1.5.1 and edited README, `help.html`, DESIGN.md and its copy of this plan. Lead: `tests/roadmap.spec.ts` and `tests/strands.spec.ts` 27 of 27 pass in Chromium, Firefox and WebKit against that worktree's dev server; before and after captures of the integrals chart with A4 selected at 1280 px light and 390 px light and dark (`evidence/x1-*.png`), no sideways scroll in any. Not done: a design review of the new version; A3 items 5 and 7 are still open in it. The owner decides whether it goes into 1.5.0.
- [x] **T11** (S2, S3, S6) `src/roadmap/chart.ts`, `src/roadmap/roadmap.css`, `tests/roadmap.spec.ts`: A3 items 5, 7, 10 after G26; then the three-browser run, the design captures and the preview deployment. *Verify:* `npx vitest run`; `npx playwright test` (all three projects); `npm run design:capture` with a routine review of the touched states; the preview checked in WebKit (iPhone 13 profile). *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T10, G26
  Result: commit a3ecf1b. Full end-to-end run on 0f02bc0: 247 passed, 0 failed, 65 skipped (tests marked Chromium-only); the 9 strands and roadmap tests ran and passed in each browser. After a3ecf1b: `tests/roadmap.spec.ts` and `tests/strands.spec.ts` 33 of 33 in three browsers; 656 unit tests pass. Design captures: 57 in `artifacts/design/1.5.0` (states 17 to 19 included); the lead viewed the question card light and dark, keyboard open, correct feedback, first hint, the dialog and What's new: the route icon sits right of the title, the button row is Check, hint, Skip. The full design review of T7 stays valid (no new component). Preview: `npx wrangler pages deploy dist --project-name ap-calculus-practice --branch preview-1-5-0` gave https://preview-1-5-0.ap-calculus-practice.pages.dev; in WebKit (iPhone 13 profile) the footer shows v1.5.0, the Integrals link lands on `/roadmap#integrals` with the chart in view, the Roadmap button opens the dialog; production still shows no "Topics and roadmaps" in `/help`.
  Rerun on a3ecf1b (the deployed commit): full end-to-end run 252 passed, 1 failed, 65 skipped; design captures redone (57, states 17 to 19 included). The failure is `tests/app.spec.ts:1332` in Chromium (the first math-keyboard key press after the keyboard opens is lost: the field reads "·f′(5x)"). Repeated 10 times each in Chromium: a3ecf1b 2 failed, 8afd9d7 (before this session) 5 failed, `main` 7b971bf 8 failed. So it is in the released 1.4.0 and not from phase 1; whether students lose a key press or only the test does is not confirmed. Recorded as a follow-up outside this task.
- [x] **T12** (S1) `src/main.ts`, `roadmap.html`, `help.html`, `teacher.html`, `tests/strands.spec.ts`, `README.md`, `src/whats-new.ts`, `docs/design/DESIGN.md`: the site logo opens the first screen during a session (G27); the session stays, and "Continue practicing" returns to the same question; the logo on the other pages opens `/#topics`. *Verify:* tsc, unit tests, new end-to-end test in three browsers, the full run, a new preview, the owner's iPhone check again. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after G27
  Result: commit 1c767fc. tsc passes; 656 unit tests pass; `tests/strands.spec.ts` and `tests/roadmap.spec.ts` 36 of 36 in three browsers (1 new test); full run 255 passed, 1 failed, 65 skipped. The failure is `tests/app.spec.ts:1364` (Chromium): its frame shows the same lost first key ("·f′(5x)") as `tests/app.spec.ts:1332`; the test fix for both is commit 96d7e63 on `fix/keyboard-first-key` (cut from `main`, not merged here). Lead viewed the topics screen after a logo tap in WebKit (iPhone 13 profile). Preview redeployed (deployment 8ad5ca31, same address): in WebKit the logo shows the 4 topics, "Continue practicing" returns to the same question, and the logo on `/roadmap` opens the topics.
- [x] **T13** (S2, S4) prototype for G28, worktree `../ap-calculus-practice-roadmap`, branch `exp/roadmap-interactive` cut from 30953cb: `src/roadmap/walks.ts` (14 worked examples, 127 steps), `boxes.ts` (a formula for every box, shorter words for some), `tex.ts` (named parts), `stage.ts` (the example that goes round the loop), `chart.ts`, `roadmap.css`, `roadmap.html`, `tests/roadmap-walks.test.ts`. The questions, their order and `charts.json` do not change. *Verify:* the path of every example follows the chart and every line of it has the same numeric value (unit test); a walk through all examples in WebKit and Chromium at 320, 390 and 1280 px; the owner tries it. *Owner:* lead (session model) - an interaction design that the owner judges by using it. *Prompt:* n/a. *Par:* own worktree. Tried by the owner as a private page; answer G29. Left for T14 to T18: the end-to-end tests of the old detail panel (`tests/roadmap.spec.ts`, `tests/strands.spec.ts`), README, `help.html`, What's new, DESIGN.md 5.5b, the code review and the design review.
- [x] **T14** (S3) `src/style.css`: the button row under the answer keeps Check, hint and Skip on one row at 320 px in a wide font too. *Verify:* measured in three browsers at 320 px with the system font and with Verdana; the CI run. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane code; after G29
  Result: commit 46b9eaf. At 320 px (278 px inside) the row needs 236 px with the system font (268 before) and 259 px in Verdana (291 before); one row in Chromium, Firefox and WebKit in both fonts and with the text 6% larger. The CI run is checked in T18.
- [x] **T15** (S2, S3, S4) `src/roadmap/stage.ts`, `chart.ts`, `roadmap.css` (clean-up: fit again after a resize, Play stops when the reader scrolls, the scroll cue in the notes), `tests/roadmap.spec.ts`, `tests/strands.spec.ts`, `scripts/design-capture.ts` (states 17 to 19): the new behaviour under test. *Verify:* `npx tsc --noEmit`, `npx vitest run`, both spec files in three browsers. *Owner:* lead (session model) - the author of the prototype. *Prompt:* n/a. *Par:* lane code; after T14
  Result: commit 46b9eaf. `npx tsc --noEmit` passes; 698 unit tests pass in 45 files (42 new); `tests/roadmap.spec.ts` (15 tests, rewritten) and `tests/strands.spec.ts` (5 tests) pass in Chromium, Firefox and WebKit.
- [x] **T16** (S5, S6) `README.md`, `help.html`, `src/whats-new.ts`, `roadmap.html`, `docs/design/DESIGN.md`: the new roadmap; "until you reach the formula" goes (the limits loop ends at a number or ±∞). *Verify:* the lead compares each sentence with the running page; `tests/version-sync.test.ts`. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane docs; after G29
  Result: commit 46b9eaf. README (two paragraphs of the roadmap page rewritten), `help.html` (three ways to use a roadmap), What's new 1.5.0 (two items), the page intro, DESIGN.md 3.1, 5.5b and 7. "Until you reach the formula" is gone from all of them. The date of the What's new entry is set in T8.
- [x] **T17** (S2 to S6) code review and full design review (a new component and two new tokens). *Verify:* the lead checks each finding before acting; no P0 or P1 left. *Owner:* `reviewer` agent (Sonnet, high) for the code, `design-reviewer` agent for the design; grading by the lead. *Prompt:* prompts/T17-code.md, reviews/context-2.md. *Par:* lane review; after T15, T16
  Result: 8 code findings and 15 design findings, no P0, 6 given as P1; all fixed (`reviews/release-review-2.md`), 7 tests added or widened. No P0 or P1 open.
- [x] **T19** (S8, S5) `src/main.ts` (`leaveAnswer()`, used by `next()` and `openTopics()`), `src/whats-new.ts`, `tests/app.spec.ts`: the focus leaves the answer field before it is replaced. *Verify:* the new test fails before the change (Firefox, WebKit) and passes after it in three browsers; the tests of the keyboard, Skip and Next; CI; a new preview. *Owner:* lead (session model) - a small fix. *Prompt:* n/a. *Par:* lane code; after G30
  Result: commit 2bc3852. The new test failed before the change in Firefox and WebKit (question 1) and passes after it in three browsers. On the preview, with real taps in the Safari engine and in Chromium: 6 of 6 questions take the keys after Skip (before: 3 of 6 in the Safari engine). CI run 51238208421 on 2bc3852: success, 298 browser tests passed, 65 skipped. Preview: deployment c31cd408.
- [x] **T18** (S1 to S6) merge `exp/roadmap-interactive`, `docs/practice-strands` (31a26fd) and `fix/keyboard-first-key` (96d7e63) into `feat/strands-roadmaps`; push; the CI run must pass; new preview deployment. `main` and production stay as they are. *Verify:* `gh run view`; the preview checked in WebKit. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane code; after T17
  State 2026-12-23: merged and pushed (be05d4a, then a888a5f, e9b0cfc, 95addcb). The CI run of be05d4a passed the 320 px test that had failed in every earlier run, and failed three new tests: the dialog on a small phone (fixed in a888a5f: a real defect, 12 of 12 times in the production build) and a chart opened by its link in WebKit at two sizes (fixed in 95addcb: a real defect on slow connections, 6 of 30 cases with delayed files, 0 of 90 after the fix). Preview: deployment 4b2446cd. CI run 51233481464 on 95addcb: success, 295 browser tests passed, 65 skipped (Chromium-only), 698 unit tests and the math check passed: the first green run of this branch.
- [x] **T8** (S1-S6) release: fetch and compare `main` with its remote, merge by fast-forward, deploy to Cloudflare Pages, check the live `/`, `/roadmap.html` and `/help`. *Verify:* the live pages show 1.5.0 and the new section. *Owner:* lead (session model), after the owner says to release. *Prompt:* n/a. *Par:* lane lead; after T7 and the owner's word
  Result: 2026-12-23. What's new dated (62c3e99); CI run 51302869520 on it: success, 298 browser tests passed, 65 skipped. The account and teacher tests, which CI does not run: 42 of 42 on a local D1. `main` fast-forwarded from 7b971bf to 62c3e99 and pushed; production deployment fccff777, bundle `main-DTQmMikX.js`. Live checks in WebKit (iPhone 13 profile) and Chromium: footer v1.5.0, four topics, the three charts by their links with the first box in view and no formula error, the dialog, the logo and Continue practicing, Skip and typing (4 of 4), `/help` with the new section and without the old wording, the notes of 1.5.0 once for a learner who comes back with the question kept, `/teacher` 200.
- [x] **T9** (S2, S3) the owner checks the roadmap page and the dialog once on an iPhone (the chart at phone width, the dialog with the keyboard). *Verify:* the owner's answer. *Owner:* the owner. *Prompt:* n/a. *Par:* lane lead; BEFORE T8, on a preview build (corrected 2026-12-18: AGENTS.md puts the iPhone check before the release). Preview: https://preview-1-5-0.ap-calculus-practice.pages.dev (commit a3ecf1b; redeployed from 1c767fc on 2026-12-20 for G27); the check list is in the Opus lead's report of 2026-12-18 Updated 2026-12-23: the preview has commit 2bc3852 (deployment c31cd408, same address) with the interactive roadmap; the steps are: (1) the route icon beside Integrals on the first screen; answer three questions; choose a far box; Play, then Pause; (2) turn the phone on its side and back; (3) in practice, with the math keyboard open, the route icon at the right of the title: the dialog, one example to the end, close it, type an answer; (4) the site logo, then Continue practicing: the same question; (5) Skip on the keyboard bar, then a number key: the number must arrive (see the open point on Skip in the Acceptance part). Do not sign in on the preview: it uses the production database.
  Result: the lead asked the owner to answer "可以发布" when all eight steps on the iPhone were right; the owner answered "可以发布" on 2026-12-23. No report for each step.

Project obligations for phase 1:
- [x] **P1** Merge S1 to S7 into the standing Spec at acceptance: applies
  Result: `docs/spec.md`: F12.1 and F12.7 changed, F12.13 to F12.15 new, F21.1 changed, F23.9 new, F44 new (13 requirements), "Not doing" lines of F12 and F44; `Last merged` was unchanged since the check.
- [x] **P2** "Current conclusions" of `docs/research/practice-strands-site.md` and `first-move-charts.md`: applies
  Result: both documents, "Current conclusions (2026-12-23)".
- [x] **P3** README and `help.html` sync (C1): applies - T6
- [x] **P4** Version bump and What's new (C2): applies - T6
- [x] **P5** DESIGN.md and the design review (C3): applies, full review - T7
- [x] **P6** Deploy and live `/help` check (C6): applies - T8
  Result: see T8.
- [x] **P7** iPhone check (C4): applies (a dialog over the keyboard; the chart at phone width) - T9
  Result: see T9.

Project obligations of the documents-only part (done above): standing Spec bootstrap and merge; README and
none applied: no file that a user sees changed.

## Acceptance

Site phase 1, released on 2026-12-23 (1.5.0, commit 62c3e99). Every item passes:

| Spec | To Do | Evidence | Result |
|---|---|---|---|
| S1 | T4, T11, T12 | `tests/strands.spec.ts` "the welcome card lists four strands…", "the site logo opens the topics…"; live | pass in Chromium, Firefox and WebKit |
| S2 | T3, T7, T13, T15, T17 | `tests/roadmap.spec.ts` (19 tests: structure, three examples to their end, wrong answers, choosing a box, keyboard, Play, motion, anchors, 390 and 320 px); 127 steps at seven window sizes without a covered box or sideways scroll; `rg -n mermaid package.json src` finds nothing | pass in Chromium, Firefox and WebKit, on the dev server and on the production build; iPhone check by the owner (T9) |
| S3 | T4, T10, T11, T14, T15 | `tests/strands.spec.ts` (6 tests: the dialog is not a hint; on a small phone the first box is in view; the button at 390 px with the keyboard open; one row at 320 px, also in a wide font); `evidence/g20-*.png` | pass in Chromium, Firefox and WebKit; iPhone check by the owner (T9) |
| S4 | T2, T3, T13, T17 | `tests/roadmap-data.test.ts`, `tests/roadmap-walks.test.ts` (path and numeric value of every line of the 14 examples) | pass |
| S5 | T6, T16, T8 | `tests/version-sync.test.ts`; live `/help` has the new section, the live notes show 1.5.0 | pass |
| S6 | T7, T11, T16, T17 | `reviews/release-review.md`, `reviews/release-review-2.md`: no P0, no P1 open; `npm run design:capture` 57 captures of 2026-12-23 from the production build, changed states viewed | pass |
| S7 | T4 | `git diff --stat 7b971bf..62c3e99` over `src/progress.ts`, `src/storage.ts`, `src/sync.ts`, `src/compact-progress.ts`, `src/teacher*.ts`, `functions`, `migrations` is empty | pass |
| S8 | T19 | `tests/app.spec.ts` "after Skip on the phone keyboard the keys go into the new question" in three browsers; live 4 of 4 | pass; iPhone check by the owner (T9) |


Standing Spec merged: bootstrap B1 to B4, J1 (2026-12-18; `docs/spec.md` F1 to F43, C1 to C8); site phase 1,
S1 to S8 (2026-12-23; F12, F21, F23, F44).
GRSTA findings: none.
Closed point, found 2026-12-23 while checking the preview, not from this task (1.4.0 has it): in the Safari
engine (Playwright WebKit, iPhone 13 profile), after Skip on the bar of the math keyboard every second question
starts without focus in the answer field, and every key is lost until the student taps the field. Trace:
`next()` in `src/main.ts` moves the focus to `#next` before it replaces the field, but `updateControls()` has
already disabled that button (`busy`), so the focus does not move, and MathLive then refuses the focus of the
next field. Chromium is not affected; Firefox is. A real iPhone is not checked (T9, step 5). The owner took the fix
into 1.5.0 (G30, S8, T19).
Open or deferred, none blocks the task:
- No screen reader was tried on the roadmap.
- The flows of F1 to F43 are `draft`; the drift list in `docs/research/docs-and-code-drift.md` is not acted on.
- Preview deployments use the production D1 database: a database of their own is due before the first preview of
  the integrals phase.
- Nothing checks the CI result before a deployment except the person who deploys (the owner has not answered G4 of
  `origin/systemic-review`).
- `npm run test:math` cannot run on this Mac: `.venv` points to a Python that is no longer installed. CI runs it.
- `exp/astra-roadmap` (X1) is not used.
