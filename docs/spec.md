# AP Calculus Practice Spec

<!-- The standing Spec: the current requirements and flows of all features of this project. One per project.
     A task changes it only through the Spec change list of its task document, merged at acceptance (grsta skill).
     IDs (C1, F1, F1.1) are never renumbered and never used again. A retired item stays, marked with the task that retired it.
     No code location: a requirement and a flow step give behaviour, and no file path and no line number.
     Plain English. UI text is quoted in its own language. -->

<<<<<<< HEAD
Last merged: 2026-12-24 2026-12-24-two-tabs (S1 to S5). Changed on 2026-12-25 by 2026-12-25-accounts (version 1.7.0, released 2026-12-26). Changed on 2026-12-26 by 2026-12-26-practice-motivation (F47, version 1.8.0, released 2026-12-26, accepted 2026-12-27; F48, F13.1, F13.8, F19.6, version 1.9.0, released 2026-12-26). Changed on 2026-12-27 by the same task (F49, F50, F51, F12.9, F19.1, F27.2, F28.2, F31.1, F31.2, F31.7, F31.9, F40.4, F40.17, F47; version 1.10.0, released 2026-12-27)
=======
Last merged: 2026-12-24 2026-12-24-two-tabs (S1 to S5). Changed on 2026-12-25 by 2026-12-25-accounts (version 1.7.0, released 2026-12-26). Changed on 2026-12-26 by 2026-12-26-practice-motivation (F47, version 1.8.0, released 2026-12-26, accepted 2026-12-27; F48, F13.1, F13.8, F19.6, version 1.9.0, released 2026-12-26). Changed on 2026-12-27 by the same task (F49, F50, F51, F12.9, F19.1, F27.2, F28.2, F31.1, F31.2, F31.7, F31.9, F40.4, F40.17, F47; version 1.10.0, released 2026-12-27). Changed on 2026-12-27 by 2026-12-27-tiles-keyboard (F3.4, F3.12, F6.12, F15.11 to F15.14, F16.5, F16.6, F27.4, F50.2, F52, F53; version 1.12.0, released and accepted 2026-12-27). Merged on 2026-12-27: 2026-12-24-limits-strand (S1 to S28 without S20, F14.6; version 1.11.0, released and accepted 2026-12-27)
>>>>>>> origin/main
Describes: branch `main` at commit `078a204` (2026-12-24); site version 1.6.1, generator 3.0.0, curriculum `ap-calculus-1`

Bootstrap note: this file was made on 2026-12-18 from the code and the earlier task documents under
`docs/reviews/`, by four reading workers (one per code area) and a join script
(`docs/reviews/2026-12-18-practice-strands/bootstrap/`). Every flow of F1 to F43 is `draft`: none was checked against
the running product by this task. The drift between documents and code, the Spec history conflicts and
the open unknowns that the reading found are in `docs/research/docs-and-code-drift.md`.

## Feature index

<!-- One line per feature. A task reads this index and the project-wide part first, then only the sections it touches. -->

| ID | Feature | Status | Flow |
|---|---|---|---|
| F1 | Skill catalogue, levels and prerequisites | implemented | draft |
| F2 | Teacher configuration (initial level, disabled skills) | implemented | draft |
| F3 | Question generation (Basic and Mixed templates, seeds, domains) | implemented | draft |
| F4 | Abstract-function questions (f and g, symbolic only) | implemented | draft |
| F5 | Hints and the worked solution | implemented | draft |
| F6 | Answer parsing and grading | implemented | draft |
| F7 | Checker worker and its time limits | implemented | draft |
| F8 | Feedback after a wrong answer | implemented | draft |
| F9 | Skill-examples document generator | implemented | draft |
| F10 | Independent math corpus and SymPy check | implemented | draft |
| F11 | Level 6 skills: parametric, vector, polar | off by a switch | draft |
| F12 | Practice loop (start, check, next, skip, auto-advance) | implemented | draft |
| F13 | Result shown in the answer box | implemented | draft |
| F14 | Hint ladder | implemented | draft |
| F15 | Math keyboard (layout, abstract-function keys, confirm key) | implemented | draft |
| F16 | Second symbols: Shift, long press, bubble, first-use tip | implemented | draft |
| F17 | Phone layout with the keyboard open | implemented | draft |
| F18 | Progress panel and learning path | implemented | draft |
| F19 | Streak and celebration | implemented | draft |
| F20 | What's new window | implemented | draft |
| F21 | Help page (`help.html`) | implemented | draft |
| F22 | Saved-progress failure screen | implemented | draft |
| F23 | Theme, motion, dialogs and the design rules | implemented | draft |
| F24 | Mastery estimate, pass, Ready and repair | implemented | draft |
| F25 | FSRS scheduling and review dates | implemented | draft |
| F26 | Level unlock, prerequisites and the path view | implemented | draft |
| F27 | Choosing the next question | implemented | draft |
| F28 | Streak and practice-day counts | implemented | draft |
| F29 | Local storage, saving and the storage-failure screen | implemented | draft |
| F30 | Migration of old progress | implemented | draft |
| F31 | Progress code (DSP2, profile 5) and QR export | implemented | draft |
| F32 | Import, camera link and QR scan | implemented | draft |
| F33 | Restore backup and reset | implemented | draft |
| F34 | Notice on the old site address | implemented | draft |
| F35 | Sign-in with the account | implemented | draft |
| F36 | Online save and sync | implemented | draft |
| F37 | Two-copies conflict prompt | implemented | draft |
| F38 | Sign out | implemented | draft |
| F39 | Online store and server API | implemented | draft |
| F40 | Teacher page (`/teacher`) | implemented | draft |
| F41 | Teacher script (`npm run accounts`) | retired (2026-12-25-accounts) | draft |
| F42 | Class set-up double-click script | retired (2026-12-25-accounts) | draft |
| F43 | Local D1 and account end-to-end setup | retired (2026-12-25-accounts) | draft |
| F44 | Roadmap page and the interactive charts | implemented | verified |
| F45 | Release script (`npm run release`) | implemented | draft |
| F46 | The account on a device (start, first sign-in, copies set aside) | implemented | draft |
| F47 | Daily reminder and the Home Screen icon | implemented | draft |
| F48 | Sound of a correct answer | implemented | draft |
| F49 | Check-in: five a day, days in a row, the curve | implemented | draft |
| F50 | Keep practicing | implemented | draft |
| F51 | Leaderboard of the week | implemented | draft |
| F52 | Tile questions | implemented | draft |
| F53 | Copying a part of the question | implemented | draft |

## Project-wide requirements

- **C1 Documents follow the product.** A change that a user can see (behaviour, steps, button text, messages, curriculum or progress rules) updates `README.md` (Chinese) and the student help page `help.html` (English only) in the same change; outdated or conflicting statements are removed, not only added to. *From:* `AGENTS.md` "练习网站文档同步"
- **C2 Versions and What's new.** A change that a user can see raises the version and adds a What's new entry of the same version (English, 2 to 6 points); a change that no user sees does neither. *Accept:* `tests/version-sync.test.ts`. *From:* `AGENTS.md` "练习网站文档同步"
- **C3 Design rules and review.** `docs/design/DESIGN.md` is the rule for the interface; a change of the interface updates it or says why not. A change that raises the version passes the design review of `docs/design/review-workflow.md` (routine or full) with no P0 or P1 finding open before release. *From:* `AGENTS.md` "练习网站设计规范与发布前设计审核"
- **C4 iPhone check.** A change to the keyboard, to touch handling or to the safe area is confirmed once by the owner on a real iPhone before release. *From:* `AGENTS.md` "练习网站设计规范与发布前设计审核"
- **C5 Languages.** The student interface and the help page are in English; the README and the teacher's documents are in Chinese. *From:* `AGENTS.md` "练习网站文档同步"
- **C6 Hosting and cost.** The site is static, on Cloudflare Pages; fonts, the formula component and the grading worker are served with the site; it uses no paid API. Accounts are those of the home site: one Pages Function hands `/api/*` to its service (F39.13). A change to `help.html` is a change to the live page: it is built, tested, deployed, and the live `/help` is checked. Production is deployed with `npm run release -- --deploy` (F45), after the owner's yes. *From:* `README.md` "本地启动"; `AGENTS.md` "练习网站文档同步"; `2026-12-24-maintenance` S6
- **C7 Devices and access.** The site works on a computer and on a phone, follows the system light or dark setting, and gives formulas as text that a screen reader can read. *From:* `README.md` "学生操作"
- **C8 Where learning data lives.** Without sign-in, the learning state stays in the browser of that device; signed in to an account it is also saved online. The description of the site for search engines and link previews reads: "Practice limits, derivatives and integrals at your own level. Your progress is saved on your device, and online if you sign in. Reviews come when they are due." *From:* `README.md` first paragraph; `2026-10-22-accounts`; `2026-12-24-two-tabs` S5; `2026-12-24-limits-strand` S28.
- **C9 Previews have their own database.** *Retired (2026-12-25-accounts): a preview has no accounts service and no database (F39.13).* Preview deployments use their own D1 database, which holds test accounts only; no preview reads or writes the class database. *Accept:* the Cloudflare project names two databases, one for production and one for previews; an unknown code on a preview leaves its row in the preview database only. *From:* `2026-12-23-integrals-strand` S28.

## Features

### F1 Skill catalogue, levels and prerequisites

Status: implemented

Requirements:
- **F1.1** The strand Derivatives has 28 skills in 6 levels. Level 1: constant, power, sum, root. Level 2: exp, log, sin, cos. Level 3: product, quotient, tan, cot, sec, csc, combine. Level 4: chain, mixed. Level 5: implicit, inverse, asin, acos, atan, higher, nested, abstract. Level 6: parametric, vector, polar. *Accept:* `tests/curriculum.test.ts` "provides basic and mix templates for every skill"; `tests/learning-path.test.ts` (path order, not read in detail). *From:* `2026-12-23-integrals-strand` S1; before: `2026-10-21-practice-quality` S8.
- **F1.2** Prerequisites stay within the same or a lower level and form no cycle. Product no longer needs tan; tan, cot, sec, csc need quotient; asin and acos need inverse and root; atan needs inverse. *Accept:* `tests/curriculum.test.ts` "keeps prerequisites within level and acyclic". *From:* `2026-10-21-practice-quality` S8 (R8, R9).
- **F1.3** Every skill belongs to one strand; levels are counted inside the strand. Prerequisites stay inside the strand, in the same or a lower level, with no cycle. *Accept:* `tests/curriculum.test.ts` "holds the Integrals and Limits skills of the Spec, level by level, after the Derivatives skills"; "keeps prerequisites within level and acyclic". *From:* `2026-12-23-integrals-strand` S1; `2026-12-24-limits-strand` S1. The strand Integrals has 20 skills in 7 levels:

  | Level | Name | Skills (id: label) |
  |---|---|---|
  | 1 | The table | `int.power`: Powers of x; `int.exp`: Exponentials; `int.log`: 1/x; `int.trig`: Trig pairs; `int.arc`: arctan and arcsin forms |
  | 2 | Rewrite first | `int.sum`: Split, expand, divide; `int.linear`: Linear inside |
  | 3 | Substitution | `int.sub`: Polynomial inside; `int.sub-fn`: eˣ, ln x, trig or √x inside; `int.sub-log`: Results with ln; `int.sub-back`: An extra x |
  | 4 | Definite integrals | `int.def`: From the table; `int.def-sub`: With substitution |
  | 5 | By parts | `int.parts`: x times eˣ or trig; `int.parts-ln`: With ln x |
  | 6 | Polynomial fractions | `int.divide`: Divide first; `int.square`: Complete the square; `int.partial`: Partial fractions |
  | 7 | Improper integrals | `int.imp-inf`: To infinity; `int.imp-point`: Unbounded integrand |

  The strand Limits has 16 skills in 6 levels:

  | Level | Name | Skills (id: label) |
  |---|---|---|
  | 1 | Substitute | `lim.sub`: A number comes out; `lim.piece`: Piecewise, each side |
  | 2 | Infinite limits | `lim.pole`: Nonzero over zero; `lim.pole-fn`: Inside ln or e |
  | 3 | 0/0: simplify | `lim.factor`: Factor and cancel; `lim.frac`: A fraction inside a fraction; `lim.conj`: Conjugate; `lim.abs`: With \|x − a\| |
  | 4 | Trig, squeeze, continuity | `lim.sin`: sin u / u; `lim.squeeze`: Squeeze and oscillation; `lim.cont`: Find the constant |
  | 5 | x → ±∞ | `lim.inf`: Polynomials; `lim.inf-root`: Square roots; `lim.inf-exp`: Who grows faster |
  | 6 | With derivatives | `lim.diff`: The limit is a derivative; `lim.lhop`: L'Hôpital |

Flow (status: draft):

Trigger: any module that needs a skill reads `SKILLS`; no user action.
1. The module imports `SKILLS` or `skillById`.
   - Failure: an unknown id throws "Unknown skill".

States: none
Result: a fixed, ordered skill table.
Earlier live checks: `2026-10-21-practice-quality` Acceptance row S8, 2026-10-22.

Shared with other features: `SKILLS`, `skillById`, `CURRICULUM_VERSION` are read by progress and scheduling (F24 to F28), migration (F30), the progress code (F31, F32), the progress code (F31), the practice screen (F12), the teacher page (F40).

Not doing, or rejected:
- Reorder to the AP CED order (product and quotient before tan, chain before arcsin) - owner kept the current levels, then adjusted them by his own four points. *From:* `2026-10-21-practice-quality` G6, L8, L9.

### F2 Teacher configuration (initial level, disabled skills)

Status: implemented

Requirements:
- **F2.1** `sessionLength` is validated (1 to 100) but the continuous practice does not use it. *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F2.2** The config is fetched with `cache: "no-store"` when a practice starts; the session keeps that snapshot. *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F2.3** The teacher edits `public/practice-config.json` with `schemaVersion` 1, `revision`, `initialUnlockedLevel`, `disabledFamilies`, `sessionLength`. The shipped values are level 1, revision "2026-10-21-1", disabled `parametric`, `vector`, `polar`, length 12. *Accept:* no test found; check by hand (`tests/app.spec.ts` mocks the file). *From:* `2026-10-21-practice-quality` L12.
- **F2.4** A config is valid only when `schemaVersion` is 1, `revision` is a string, `initialUnlockedLevel` is an integer 1 to 6, `sessionLength` is an integer 1 to 100, and every `disabledFamilies` entry is a catalogue id. Otherwise the app throws "Invalid practice configuration. Please contact your teacher." *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F2.5** `initialUnlockedLevel` is where a new student starts; it is not a learning cap. A later raise lifts an existing student to that level. *Accept:* no test found for the raise; check by hand. *From:* the code (bootstrap).
- **F2.6** A disabled skill is skipped by the scheduler and the path, and counts as passed for unlocking. A level with no enabled skill shows "Not included". *Accept:* `tests/learning-path.test.ts` (level 6 off, not read in detail). *From:* `2026-10-21-practice-quality` L12, R9.
- **F2.7** `practice-config.json` can hold, for each strand but Derivatives, a starting level and a list of disabled skills: `"strands": {"limits": {"initialUnlockedLevel": 1, "disabledSkills": []}, "integrals": {"initialUnlockedLevel": 1, "disabledSkills": []}}`. Without an entry, a strand starts at level 1 with every skill on. The fields of F2.3 keep their meaning for Derivatives, and a page of version 1.5.0 or later still accepts the file. *Accept:* `tests/strand-config.test.ts` "starts Integrals at level 1 with every skill on when the file has no entry", "reads the start level and the disabled skills of Integrals", "reads the start level and the disabled skills of Limits beside those of Integrals", "accepts a strand that only a newer page knows" *From:* `2026-12-23-integrals-strand` S21; `2026-12-24-limits-strand` S16.

Flow (status: draft):

Trigger: the teacher edits the JSON and deploys; a student starts a practice.
1. The student starts a practice; the app fetches `/practice-config.json`.
   - Failure: a non-OK response throws "Configuration is unavailable."
2. `validateConfig` checks the object.
   - Failure: the invalid-configuration error above.
3. The session stores a structured clone of the config.

States: none
Result: the session follows the snapshot until the next start.
Earlier live checks: `2026-10-21-practice-quality` Acceptance row S8 (live config revision 2026-10-21-1).

Shared with other features: `/practice-config.json` is also read at the practice screen (F12) and the teacher page (F40) (teacher view). `disabledFamilies` is read by progress and scheduling (F24 to F28), the practice screen (F12), the teacher page (F40).

Not doing, or rejected:
- Hiding the level-6 row instead of a setting - owner chose the teacher setting. *From:* `2026-10-21-practice-quality` L12.

### F3 Question generation (Basic and Mixed templates, seeds, domains)

Status: implemented

Requirements:
- **F3.1** Every skill has Basic and Mixed templates. The registry has stable string keys `<skill>.<basic|mix>.<name>`; keys never repeat across or within skills. The example document counts 315 templates: 117 of Derivatives, 115 of Integrals and 83 of Limits. *Accept:* `tests/templates.test.ts` "covers every catalog skill with at least one template", "never reuses a template key"; `tests/curriculum.test.ts` "provides basic and mix templates for every skill". *From:* `2026-12-23-integrals-strand` S2; before: `2026-10-21-practice-quality` S6/S8 (the registry itself predates it; its task is not found).
- **F3.2** A question is generated from `(skill id, seed, options)`; the same seed gives the same question. The id is `<skill>:<template index>:<seed>`. *Accept:* `tests/generator-golden.test.ts` "compares only byte-identical template content". *From:* the code (bootstrap).
- **F3.3** Options choose the role (basic or mix), an exact template key, and a skill filter `ok`. A template opens only when all its `requires` pass `ok` and every pool has one usable member. With no open template the generator throws. *Accept:* `tests/template-options.test.ts` "opens only when every requirement and one member of each pool is allowed", "filters by role and key and records them on the question". *From:* `2026-10-21-practice-quality` S4.
- **F3.4** Numbers stay natural: prompt coefficients 1 to 5 (Basic) and 1 to 9 (Mixed); exponents 2 to 6, negative -1 to -4, fractional denominators 2 or 3; log and exp bases from {2, 3, 5, 10} ({2, 3, 5} for a quotient of two bases); inverse points from {-1, 0, 1, 2}; no repeated exponent in a sum; no function times itself. *Accept:* `tests/number-policy.test.ts` "keeps source numbers, exponents, bases, combinations, and inverse points natural". *From:* `2026-10-21-practice-quality` S1, S2.
- **F3.5** Every whole number in a simplified answer is below 100; a third-derivative answer allows up to 200. Each higher-derivative line has exactly one third-order template. *Accept:* `tests/number-policy.test.ts` "keeps every simplified answer integer below 100, or at most 200 for a third derivative", "has exactly one third-order template in each higher-derivative line". *From:* `2026-10-21-practice-quality` S1, G2.
- **F3.6** The answer is the symbolic derivative of the source tree unless a template gives its own `answers`. *Accept:* `tests/math.test.ts` "matches the independently constructed derivative for every direct-rule family and template". *From:* the code (bootstrap).
- **F3.7** A question records role, template key, derivative order, odd-root flag and `requiredSkills` (inferred from the source tree plus the template's `requires`, minus its own skill). *Accept:* `tests/skill-inference.test.ts` "finds only power in 3x^4", "adds nested when an abstract application sits inside a composite". *From:* `2026-10-21-practice-quality` S4, R4.
- **F3.8** Each question carries a sampling domain (variable, two intervals, optional curve, guards); the default domain text is "Use radians. Give an expression valid wherever the derivative exists." *Accept:* `tests/math.test.ts` "retains logarithm, inverse-trig, curve, and denominator-guard metadata". *From:* the code (bootstrap).
- **F3.9** The signature is `[skill id, template key, source]`; the fingerprint is `q2:` plus 8 hex digits of its SHA-256; older `q1:` forms map to it. *Accept:* `tests/legacy-fixtures.test.ts` "migrates the full v1 snapshot and frozen DSP1 / DSP2 profiles 1, 2 and 3". *From:* the code (bootstrap).
- **F3.10** Every Integrals skill has at least 2 Basic and 2 Mixed templates, with stable keys `<skill>.<basic|mix>.<name>`. The forms follow sections B to F of the teacher's Unit 6 list; table formulas (level 1) follow the integrals roadmap. A question records its answer kind (antiderivative or exact value) and the Integrals skills it uses, which the template declares; it never names a Derivatives skill, so an Integrals answer never moves a Derivatives estimate. *Accept:* `tests/integral-templates.test.ts` "%s has two Basic and two Mixed templates", "%s: names only Integrals skills that it declares"; `tests/generator-golden.test.ts` *From:* `2026-12-23-integrals-strand` S2.
- **F3.11** Numbers in Integrals questions stay natural: coefficients 1 to 9, exponents 2 to 6 (negative −1 to −4, fractions with denominator 2 or 3), and every whole number in the key is below 100. One template, `int.sub-back.basic.square`, has 12 as its coefficient: it takes the denominators 3 and 4 away. A definite integral has limits that give a key without a power above 100. *Accept:* `tests/number-policy.test.ts` "refuses an unnatural integrand" *From:* `2026-12-23-integrals-strand` S3.
- **F3.12** The reference answer of a typed Derivatives or Integrals question takes at most 20 taps on the math keyboard; a copied part (F53) and "+ C" are one tap each. The generator draws its numbers again otherwise. Limits, `parametric.basic.power_second`, the four polar templates, and templates that come only as tiles (F52) have no limit. The five parametric and polar templates are closed with their skills (`disabledFamilies` in `public/practice-config.json`): give them a shorter form before `parametric`, `vector` or `polar` is opened. *Accept:* `tests/key-count.test.ts` "stays at 20 for every typed template". *From:* 2026-12-27-tiles-keyboard S4.
- **F3.13** Every Limits skill has at least 2 Basic and 2 Mixed templates with stable keys `<skill>.<basic|mix>.<name>`; the forms are those of `forms.md` in the folder of the task. A question records its point, its side, and its expression, its two pieces or its two bounds. A two-sided question is never one that has values on one side only. It names only Limits skills, so an answer in Limits never moves a Derivatives or an Integrals estimate. *Accept:* `tests/limit-templates.test.ts` "has exactly the 83 keys of forms.md, with at least 2 Basic and 2 Mixed templates for each skill", "%s: carries the point, the form and only Limits skills". *From:* `2026-12-24-limits-strand` S2.
- **F3.14** Numbers in Limits questions stay natural: coefficients 1 to 9, exponents 1 to 6, a finite point that is a whole number from −9 to 9, a multiple of π/6 or π/4, or e; no whole number in the question or in the key is above 99. A constant question has exactly one k. *Accept:* `tests/number-policy.test.ts` "refuses an unnatural formula or point"; `tests/limit-templates.test.ts` "asks for exactly one k, also where k is squared". *From:* `2026-12-24-limits-strand` S3.

Flow (status: draft):

Trigger: the scheduler asks for a question of one skill, role and open-skill filter.
1. `generateQuestion` picks an open template with the seeded RNG.
   - Failure: no open template throws "No open ... template for <id>."
2. It draws a, b (1 to 5) and n (2 to 5), builds, then `finalize` derives answers, steps, hints and required skills.
3. If the source or answer is too complex, the generator retries up to 20 times.
   - Failure: after 20 tries it returns the fixed-seed fallback.

States: none
Result: a `Question` object that the grader and the page use.
Earlier live checks: `2026-10-21-practice-quality` Acceptance rows S1 to S3.

```mermaid
flowchart TD
A["Scheduler asks for a question"] --> B["Pick an open template by seeded RNG"]
B --> C{"Open template exists?"}
C -- no --> E["Error: No open template"]
C -- yes --> D["Draw a, b, n; build; finalize"]
D --> F{"Source and answer simple enough?"}
F -- yes --> G["Return question"]
F -- no --> H{"20 tries used?"}
H -- no --> B
H -- yes --> I["Fixed-seed fallback question"]
```

Shared with other features: progress and scheduling (F24 to F28) (the scheduler calls `generateQuestion` with `key`, `ok` and picks a different template from the last one, and rejects a fingerprint seen in the last 10). `Question` and `Verdict` types are used by storage and transfer. `GENERATOR_VERSION` is stored in each question.

Not doing, or rejected:
- Three-digit answer numbers (except third derivatives) - "答案至少不要出现三位数". *From:* `2026-10-21-practice-quality` G2.
- Questions about an unknown f, a table or a graph inside Integrals, and "write it as an integral in u" questions. *From:* `2026-12-23-integrals-strand` S4.
- Inside Limits: graphs, tables, given values of an unknown f (two bounds as formulas are in), "is f continuous?", written reasons, the Intermediate Value Theorem, limits of sums, and the forms ∞ − ∞, 0·∞, 1^∞, 0⁰ and ∞⁰. *From:* `2026-12-24-limits-strand` S4.
- Hidden tables, graphs, word problems, proofs. (Integrals left this list with 1.6.0.) *From:* `2026-12-23-integrals-strand` S4; `2026-10-21-practice-quality` G7; `README.md` heading 题目生成.

### F4 Abstract-function questions (f and g, symbolic only)

Status: implemented

Requirements:
- **F4.1** `abstract` has Basic templates `abstract.basic.inner`, `abstract.basic.outer` and Mixed templates `abstract.mix.product`, `abstract.mix.quotient`, `abstract.mix.composition`; one layer, no tables; the prompt is `h(x)=...` with label h'(x). *Accept:* `tests/abstract-templates.test.ts` "registers the decided basic and mixed templates", "sets f and g, h(x), h′(x), and the domain text on every question". *From:* `2026-10-21-practice-quality` S6, G7.
- **F4.2** Grading replaces f and g by three hidden concrete function pairs; the answer is correct only if every pair agrees. Each function is positive for all real u. *Accept:* `tests/abstract-grading.test.ts` "accepts the canonical answer for every S6 form", "rejects forms that are not the derivative". *From:* `2026-10-21-practice-quality` S6 (it states 3 to 4).
- **F4.3** Only abstract questions parse f and g (a second engine declares them as functions). The student must write `f(...)` or `f'(...)` with an argument; only orders 0 to 2 are accepted; a name not in the question is refused. *Accept:* `tests/abstract-grading.test.ts` "rejects a function without an argument", "rejects a function name outside the question", "still rejects f(x) on a non-abstract question", "reads both prime notations into Fn nodes". *From:* `2026-10-21-practice-quality` S6.

Flow (status: draft):

Trigger: the scheduler picks an `abstract` template; the student answers with the f, f', g, g' keys.
1. The student submits; `parseAnswer` builds `Fn` nodes.
   - Failure: "Write f(...) with its argument." gives status `invalid`.
2. `grade` compares source and answer under each of the 3 choices.
   - Failure: a mismatch on any choice returns that verdict at once.

States: none
Result: a Verdict (correct, incorrect, invalid, inconclusive).
Earlier live checks: `2026-10-21-practice-quality` Acceptance row S6, 2026-10-22.

```mermaid
flowchart TD
A["Student submits answer"] --> B["Parse answer into Fn nodes"]
B --> C{"Parse ok?"}
C -- no --> D["Status invalid: write f with argument"]
C -- yes --> E["Compare under next hidden pair"]
E --> F{"Values agree?"}
F -- no --> G["Return that mismatch verdict"]
F -- yes --> H{"All 3 pairs done?"}
H -- no --> E
H -- yes --> I["Domain check, then verdict"]
```

Shared with other features: the answer keyboard swaps tan, sec, csc, cot for f(), f'(), g(), g'() on these questions (the math keyboard (F15), not analysed); `Domain.functions` is the switch. `scripts/check_math.py` has its own abstract check.

Not doing, or rejected:
- Table-reading questions (values of f, f', g, g'), inverse values from a table - owner wants only the basic skill, "就像我们也没有图像题一样". *From:* `2026-10-21-practice-quality` G7.

### F5 Hints and the worked solution

Status: implemented

Requirements:
- **F5.1** Hint levels: 1 shows the skill rule, 2 adds the structure formula, 3 adds all steps as "WORKED SOLUTION"; a fourth request is blocked. *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F5.2** The structure line (hint 2) names u and v for product, quotient and combination skills, the base and exponent for a power, and u for a function. In Derivatives a second stored hint text is never shown; Integrals and Limits show it (F5.4, F5.5). *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F5.3** Default steps: the rule and formula, one step per differentiated sub-expression (at most 10), then "Apply the rule to this function. Equivalent unsimplified answers are accepted."; templates can give their own steps. *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F5.4** Integrals hints use the same three steps. Step 1 gives the rule in words. Step 2 names the parts of this question: u and du for a substitution; u, dv, du and v for parts; the rewritten integrand for a rewrite, a division, a completed square or partial fractions; the limit for an improper integral. Step 2 shows its sentence and, under it, its formula. Step 3 is the worked solution in the teacher's d(□) form, for example ∫2x(x²+1)⁴ dx = ∫(x²+1)⁴ d(x²+1); a definite integral keeps the limits in x. The solution always ends with the key, with + C where it belongs. A definite integral ends with the top limit, the bottom limit and the subtraction, each with its value; where an x is left after the substitution, the solution uses u and changes the limits; a formula wider than the screen goes on below, first before =, then before + − ·. *Accept:* `tests/integral-templates.test.ts` "%s: has three hint steps that render and end with the key", "%s: hint step 1 fits the question", "changes the limits when u has a name"; `tests/integrals.spec.ts` "the second hint shows its sentence above its formula, in Integrals only"; the owner read the examples (2026-12-24) *From:* `2026-12-23-integrals-strand` S5; `2026-12-24-limits-strand` S24.
- **F5.5** Limits hints use the same three steps. Step 1 gives the rule in words. Step 2 says what substituting gives in this question (a number, nonzero over 0⁺ or 0⁻, 0/0, ∞/∞, two pieces, a part that oscillates) and names the piece to work on, with its formula under the sentence. Where what substituting gives is the answer itself, or nearly, the sentence stops before it, for example "Which part grows faster?"; the two forms with bounds give the number in each bound. Step 3 is the worked solution; it ends with the answer. For DNE it shows the two different sides, or two sequences of points with different values. Where algebra works, the solution uses algebra and no step names L'Hôpital; `lim.lhop` checks 0/0 or ∞/∞ before it differentiates, and `lim.diff` names f and a and then uses f′(a). *Accept:* `tests/limit-templates.test.ts` "%s: has three hint steps that render and end with the answer", "%s: checks the form before each use of the rule", "%s: names f and a, and uses f′(a)"; `tests/limits.spec.ts` "the second hint shows the sentence of the question above its formula". *From:* `2026-12-24-limits-strand` S5, S24.

Flow (status: draft):

Trigger: the student presses "Hint?".
1. The page increments `hintsUsed` (maximum 3), records it and renders the panel.
   - Failure: none; at 3 uses the button is disabled.

States: no hint → hint 1 → hint 2 → worked solution
Result: a hint panel; a used hint turns a later correct answer into a not-first-try-without-hint result.
Earlier live checks: none

Shared with other features: `recordHint` in progress and scheduling (F24 to F28); the panel and buttons are in the practice screen (F12).
See also: F14 gives the interface side of the same behaviour.

Not doing, or rejected: none found.

### F6 Answer parsing and grading

Status: implemented

Requirements:
- **F6.1** An empty answer gives status `invalid` with "Enter an answer first." An answer over 2000 characters gives "Your expression is too long." A count other than the question's answer fields gives "Complete every answer field." *Accept:* `tests/grading-regression.test.ts` (invalid input, not read in detail). *From:* the code (bootstrap).
- **F6.2** The parser reads the raw LaTeX tree and allows only the question's variables, e, Pi and a whitelist of operators; limits: 200 nodes, depth 20, numbers up to 1e12, power exponents up to 100. Anything else gives "Use an evaluated expression with supported functions." *Accept:* `tests/math.test.ts` "round-trips generated LaTeX through the supported raw parser". *From:* the code (bootstrap); `README.md` heading 判分边界.
- **F6.3** A correct answer matches at 24 valid sample points within tolerance 1e-12 plus 1e-10 times the larger value (50-digit decimals; a mismatch is rechecked at 80 digits). *Accept:* `tests/grading-regression.test.ts` "accepts Pythagorean and reciprocal trigonometric equivalents". *From:* the code (bootstrap); `README.md` heading 判分边界.
- **F6.4** Sample points come from the question's intervals; up to 200 tries; each interval needs at least 4 valid points, else `inconclusive` "Not enough valid comparison points. Try another equivalent form or skip this question." *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F6.5** An answer undefined where the expected derivative exists gives `incorrect` ("domain"); a mismatch gives `incorrect` ("different"); a precision problem gives `inconclusive` "We could not verify this form reliably. Try an equivalent expression." *Accept:* `tests/numerical-boundary.test.ts` "does not penalize rounding near an algebraic domain boundary". *From:* the code (bootstrap).
- **F6.6** An extra denominator, root or logarithm that the question does not restrict is checked: provable gives a pass; a linear denominator whose root lies in the question domain is `incorrect` ("domain"); an unprovable one is `inconclusive` "This form may add a domain restriction. Try a form without extra denominators, roots, or logarithms." A logarithm of |u| or of an even power of u restricts u only to be non-zero; a logarithm of √u asks for the same as a logarithm of u; a sum such as 2 + sin x and a quotient of positive parts are proven positive; an odd power of u and a positive number times u ask for the same as u, so √(x³), ln(|x|³) and ln x + ln 2 for ln(2x) are accepted; in an antiderivative a linear factor whose root lies outside the domain of the integrand adds no restriction. The letter e after a number is Euler's number: 7e−7 is 7e − 7, not scientific notation, in the grader and in the answer box. Formulas with |u| and π display correctly and read back as the same expression. *Accept:* `tests/grading-regression.test.ts` "rejects a polynomial answer with a removable denominator hole", "proves a trig-sum denominator but keeps an unproven trig zero inconclusive", "accepts π/4 for the key π/4"; `tests/latex-display.test.ts` "reads absolute values, π and differences back as the same value". *From:* `2026-12-23-integrals-strand` S12; before: the code (bootstrap).
- **F6.7** An antiderivative question accepts every antiderivative of the integrand in any equivalent form. The answer may use the capital letter C. The site differentiates the answer numerically and compares it with the integrand at 24 points, with the tolerance and the interval rules of F6.3 and F6.4. *Accept:* `tests/integral-grading.test.ts` "∫ %s dx, key %s: %s"; `tests/integral-templates.test.ts` "compares answers on every interval of each question" *From:* `2026-12-23-integrals-strand` S7.
- **F6.8** An answer whose derivative is right but that has no added constant C is wrong. A number in the place of C is also wrong. The message says "Your antiderivative is right, but + C is missing." It counts like any other wrong answer. *Accept:* `tests/integral-grading.test.ts` "gives the constant message when bars and C are both missing", "accepts a constant inside a logarithm" *From:* `2026-12-23-integrals-strand` S8.
- **F6.9** An antiderivative that is right except for missing absolute value bars in a logarithm is correct. The message adds "Write ln|x|: x can be negative here." with the student's own argument in the place of x. Where the argument is always positive, as in ln(x² + 1), no reminder shows. An answer that lacks both the bars and C is wrong by F6.8. This is an exception to F6.5. *Accept:* `tests/integral-grading.test.ts` "adds no reminder for an argument that is always positive", "names the argument that can be negative, not the first logarithm" *From:* `2026-12-23-integrals-strand` S9.
- **F6.10** An exact-value question is correct only when the answer equals the key exactly (difference below 1e-30 at 50 digits): π/4, arctan 1 and 2.5 for 5/2 pass. A rounded decimal is wrong, whatever its length; when it is within 0.001 of the key the message is "Not quite. Give the exact value, not a decimal." An answer with C or x is not graded and says "The answer is a number: leave out x and C." *Accept:* `tests/integral-grading.test.ts` "key %s: %s", "does not take 7e-7 for a very small number", "keeps the Spec message when the variable is θ, and only for x and C" *From:* `2026-12-23-integrals-strand` S10.
- **F6.11** An improper question accepts a number (F6.10) or the word "diverges". "diverges" for a convergent integral and a number for a divergent one are wrong. ∞, or "diverges" together with anything else, is not graded and says "Write diverges when the integral has no finite value." *Accept:* `tests/integral-grading.test.ts` "grades a number", "limits the length before it reads the word" *From:* `2026-12-23-integrals-strand` S11.
- **F6.12** A function without brackets takes everything after it as its argument: sin x·2x is sin(x·2x). When such an answer is wrong and it would read another way with brackets, it is not graded, and the line says, for example, "Put brackets after sin, for example sin(x)·2x." *Accept:* `tests/missing-brackets.test.ts`. *From:* 2026-12-27-tiles-keyboard.
- **F6.13** A limit question accepts an exact number by the rules of F6.10 (a rounded decimal is wrong), ∞, −∞ or DNE. "+∞" counts as ∞. When the two sides have different limits, also −∞ and ∞, or when the values oscillate, the one correct answer is DNE. *Accept:* `tests/limit-grading.test.ts` "key %s: %s", "reads %s as ∞", "reads %s as −∞", "asks for the exact value". *From:* `2026-12-24-limits-strand` S7.
- **F6.14** DNE for an infinite limit is wrong and counts like any other wrong answer. The message says "Not quite. DNE is not enough here: the function goes to ∞ or to −∞. Say which." *Accept:* `tests/limit-grading.test.ts` "says why DNE is not enough, for one side and for two"; `tests/limits.spec.ts` "DNE for an infinite limit shows its message under the answer box". *From:* `2026-12-24-limits-strand` S8.
- **F6.15** In Limits these answers are not graded; they get a message and no record. ±∞, or ∞ or DNE together with anything else: "Write one answer: a number, ∞, −∞ or DNE." "undefined", "none" and "no limit": "Write DNE when the limit does not exist." An answer with a variable: "The answer is a number, ∞, −∞ or DNE: leave out x." A constant question answers ∞, −∞, DNE or a variable with "k is a number." On a physical keyboard "DNE", "does not exist", "infinity" and "oo" work, in small or capital letters. *Accept:* `tests/limit-grading.test.ts` "does not grade %s: one answer only", "asks for DNE instead of %s", "does not grade the variable in %s", "reads %s as DNE"; `tests/limits.spec.ts` "an answer that is not graded records nothing". *From:* `2026-12-24-limits-strand` S9.

Flow (status: draft):

Trigger: the student presses Check or Enter.
1. The page sends the question and the typed answers to the grader.
2. `grade` checks the field count and parses each answer.
   - Failure: status `invalid` with the parser message.
3. A normal question runs `numericMismatch`; then `finish` runs the domain check.
   - Failure: `incorrect` ("different" or "domain") or `inconclusive`.
4. The verdict returns; the page shows it and records the outcome.

States: none
Result: correct, incorrect, invalid or inconclusive (`README.md` heading 判分边界 says the last two leave the learning record unchanged).
Earlier live checks: `2026-10-21-practice-quality` Acceptance row S9; `docs/acceptance.md` row 4 (1,040 canonical grades).

```mermaid
flowchart TD
A["Page sends answers to grader"] --> B["Check field count, parse each answer"]
B --> C{"Parse ok?"}
C -- no --> D["Invalid: parser message"]
C -- yes --> E["Numeric comparison, then domain check"]
E --> F{"Result?"}
F -- mismatch --> G["Incorrect: different or domain"]
F -- cannot verify --> H["Inconclusive"]
F -- agrees --> I["Correct"]
D --> J["Page shows verdict, records outcome"]
G --> J
H --> J
I --> J
```

Shared with other features: `Verdict` is consumed by progress and scheduling (F24 to F28) (`recordOutcome`) and the practice screen (F12).

Not doing, or rejected:
- Formal symbolic proof of equality - numeric agreement is the method; "数值一致不是任意公式的形式证明". *From:* `README.md` heading 判分边界.

### F7 Checker worker and its time limits

Status: implemented

Requirements:
- **F7.1** Grading runs in a Web Worker that starts when a question appears; the 3 s calculation limit counts only after the worker is ready. *Accept:* `tests/grader-client.test.ts` "waits out a slow worker start before the calculation limit begins". *From:* `2026-10-21-practice-quality` R11, S9.
- **F7.2** A worker error or construction failure gives "The checker could not start. Please try again." *Accept:* `tests/grader-client.test.ts` "reports a worker error as a checker that could not start". *From:* `2026-10-21-practice-quality` S9.
- **F7.3** Start-up has its own 20 s limit: `inconclusive` "The checker is still loading. Try again in a moment."; the worker is kept. *Accept:* `tests/grader-client.test.ts` "reports a start that takes longer than 20 s without terminating the worker". *From:* `2026-10-21-practice-quality` R11.
- **F7.4** A calculation over 3 seconds gives `inconclusive` "This calculation took too long. Try a shorter equivalent answer." and terminates and replaces the worker. *Accept:* `tests/grader-client.test.ts` "keeps the 3 s calculation limit and replaces a terminated worker". *From:* `2026-10-21-practice-quality` S9.

Flow (status: draft):

Trigger: a question appears (warm-up); the student checks an answer.
1. `warm()` starts the worker; `check` waits for ready (20 s), posts the question, waits for the verdict (3 s).
   - Failure: timeout, error or exception gives the messages above.

States: not started → starting → ready; a timeout or an error resets to not started.
Result: a Verdict.
Earlier live checks: `2026-10-21-practice-quality` Acceptance row S9, 2026-10-22.

```mermaid
flowchart TD
A["Question appears: warm worker"] --> B["Student checks answer"]
B --> C{"Worker state?"}
C -- failed --> D["Inconclusive: checker could not start"]
C -- timeout 20 s --> E["Inconclusive: still loading"]
C -- ready --> F["Post question and answers"]
F --> G{"Verdict within 3 s?"}
G -- yes --> H["Return verdict"]
G -- no --> I["Inconclusive: took too long"]
F --> J{"Worker error?"}
J -- yes --> D
```

Shared with other features: the practice screen (F12) creates the one `Grader` (line 81) and calls `warm()` (line 430).

Not doing, or rejected: none found.

### F8 Feedback after a wrong answer

Status: implemented

Requirements:
- **F8.1** A wrong answer shows "Not quite." plus "Check the rule and the inner derivative." when the question needs chain or nested, else "Check the rule for each part." *Accept:* `tests/feedback.test.ts` "mentions an inner derivative only for chain or nested skills". *From:* the code (bootstrap).
- **F8.2** Feedback for Integrals questions speaks about the integral: a plain wrong answer says "Not quite. Differentiate your answer to check it." for an antiderivative and "Not quite. Check the antiderivative and the limits." for an exact value; a domain error does not mention the derivative. *Accept:* `tests/feedback.test.ts` "speaks about the integral in Integrals questions" *From:* `2026-12-23-integrals-strand` S13.
- **F8.3** Feedback after a plain wrong answer in Limits: "Not quite. Substitute again, and check the sign on each side." when x goes to a number from both sides, and without "on each side" for a one-sided limit; "Not quite. Check which term grows fastest." when x goes to ∞ or −∞; "Not quite. Make the two sides equal where the formula changes." for a constant question. *Accept:* `tests/feedback.test.ts` "speaks about the limit in Limits questions". *From:* `2026-12-24-limits-strand` S10, G15.

Flow (status: draft):

Trigger: a verdict of status `incorrect`.
1. The page reads the feedback code and the question's skills.

States: none
Result: one line under the answer.
Earlier live checks: none

Shared with other features: none besides the practice screen (F12).
See also: F13 gives the interface side of the same behaviour.

Not doing, or rejected: none found.

### F9 Skill-examples document generator

Status: implemented

Requirements:
- **F9.1** `scripts/skill-examples.ts` writes `docs/skill-examples.md`, `docs/skill-examples.html` and `public/skill-examples.html`. It makes one question per template with the seed `skill-examples-2026-09-19:<skill>:<template key>` and the production generator. *Accept:* no test found; check by hand (run the script). *From:* the code (bootstrap).
- **F9.2** Each question is verified (skill id, role, level, key, version, answer tree); the script fails on a count mismatch with the registry. *Accept:* no test found; check by hand. *From:* the code (bootstrap).

Flow (status: draft):

Trigger: the developer runs the script by hand.
1. The script generates and verifies every template, then writes the three files.
   - Failure: a throw naming the skill and template.

States: none
Result: the examples document (the checked-in copy says 64 skills, 315 templates and 315 questions).
Earlier live checks: none

Shared with other features: `public/skill-examples.html` is served with the site.

Not doing, or rejected: none found.

### F10 Independent math corpus and SymPy check

Status: implemented

Requirements:
- **F10.1** `npm run test:math` writes `artifacts/math-corpus.json` (100 seeds per template) and checks it with SymPy, not with the TypeScript derivative; exit 1 on failures, 2 on a corpus error. *Accept:* the command itself; no unit test. *From:* `2026-10-21-practice-quality` S3, S6.
- **F10.2** Every Integrals template passes an independent SymPy check on several seeds: the derivative of an antiderivative key equals the integrand, and a definite or improper key equals SymPy's value or its divergence. The examples document also lists one example of each Integrals template. *Accept:* `npm run test:math` in CI (2026-12-24: 11,200 Derivatives and 2,220 Integrals questions, 0 failures); `docs/skill-examples.md` *From:* `2026-12-23-integrals-strand` S6.
- **F10.3** Every Limits template passes an independent SymPy check on several seeds: both one-sided limits are computed from the question alone and give the key; bounds are checked to be in order near the point; a constant question is solved for k. The examples document lists one example of each Limits template. *Accept:* `npm run test:math` in CI (2026-12-27: 1,660 Limits questions, 0 failures); `docs/skill-examples.md`. *From:* `2026-12-24-limits-strand` S6.

Flow (status: draft):

Trigger: the developer runs `npm run test:math`.
1. `scripts/math-corpus.ts` writes the corpus; `scripts/check_math.py` checks each question by family rule.
   - Failure: up to 20 FAIL lines on standard error; exit 1.

States: none
Result: a summary line `checked=... unsupported=... failures=...`.
Earlier live checks: `2026-10-21-practice-quality` Acceptance rows S3, S6 (11,200 / 0 failures).

Shared with other features: the `artifacts/` output folder is ignored by git (stated in `README.md` heading 题目生成).

Not doing, or rejected:
- Shipping the test corpus to students - it stays in the ignored artifacts folder. *From:* `README.md` heading 题目生成.

### F11 Level 6 skills: parametric, vector, polar

Status: off by a switch

Requirements:
- **F11.1** The three skills have templates and a grader path; `disabledFamilies` turns them off, and removing the three ids turns them on. *Accept:* `tests/math.test.ts` "checks higher, parametric, vector, and polar answers with their family rules". *From:* `2026-10-21-practice-quality` L12.

Flow (status: draft):

Trigger: none while the switch is off.
1. A teacher removes the ids from `disabledFamilies` and deploys.

States: off → on (config edit)
Result: level 6 appears in the path.
Earlier live checks: none

Shared with other features: see F2.

Not doing, or rejected:
- Level 6 practice for now - "曲线和坐标现在先不要". *From:* `2026-10-21-practice-quality` L10, L12.

### F12 Practice loop (start, check, next, skip, auto-advance)

Status: implemented

Requirements:
- **F12.1** The welcome card has the title "Choose a topic" and lists four strands in this order: Limits, Derivatives, Integrals, Graphs and tables. The first three rows each carry a start control: "Start practicing", or "Continue practicing" when any skill has progress or a question is open, with a line "Level N · <skill>" (the skill of the open question, otherwise the next skill). The Graphs and tables row shows "Coming soon" and has no start control. The highlighted start button is that of the strand practised last; before any practice it is Limits. The spoken name of each start control also has its topic, for example "Limits: start practicing". The first three rows each have a "Roadmap" link to that chart (F44); the Graphs and tables row says in one line that its items are the table and graph questions of the three roadmaps. *Accept:* `tests/strands.spec.ts` "the welcome card lists four strands with three start controls and three roadmap links"; `tests/app.spec.ts` "welcome resumes practice and names the next skill when progress exists". *From:* `2026-12-24-limits-strand` S12, G10; before: `2026-12-23-integrals-strand` S14; `2026-12-18-practice-strands` S1.
- **F12.2** Start fetches `/practice-config.json` (no-store), builds a fresh session and renders the first question with focus in the answer field; global buttons are disabled while it runs. *Accept:* `tests/app.spec.ts` "delayed start config keeps global actions disabled until session starts". *From:* the code (bootstrap).
- **F12.3** Check answer (button, Enter in the field, or the keyboard's Check key) grades the visible field values, not the last draft. Enter with key repeat is ignored. *Accept:* `tests/flow.spec.ts` "immediate Enter grades the visible value before a delayed input event". *From:* the code (bootstrap).
- **F12.4** Losing focus never grades. A wrong or unreadable answer returns focus to the field and keeps the phone keyboard open. *Accept:* `tests/flow.spec.ts` "an incorrect answer restores focus to its original math field". *From:* the code (bootstrap).
- **F12.5** After a correct answer, Check answer and the hint button are hidden and "Next question →" is the only primary button and takes focus. Enter then continues. *Accept:* `tests/app.spec.ts` "correct answers make Next the sole primary action and Enter continues". *From:* 2026-09-26-design-system D1.
- **F12.6** After a correct answer a countdown runs 1.5 s, then moves to the next question once. The countdown stops when a dialog opens, the page is hidden, the answer is edited, or the question changes. After a correct answer with a reminder (F6.9) no countdown starts; the student goes on with "Next question →" or Enter. *Accept:* `tests/flow.spec.ts` "the 1.5-second countdown advances only once"; "opening a modal cancels an armed automatic advance"; "${interruption} cancels the countdown without restarting it"; `tests/integrals.spec.ts` "a correct answer without bars shows the reminder and starts no countdown". *From:* `2026-12-23-integrals-strand` S15; before: 2026-09-27-keyboard-polish G25 (was 3 s in 2026-09-26-design-system D1).
- **F12.7** Skip (shown as "Next question →" once the worked solution is shown) finishes the question as skipped and loads the next. Next keeps the phone keyboard open. After Skip on the bar of the math keyboard, and after the site logo and Continue practicing (F12.13), the answer field of the question has the focus and takes the next key, in Chromium, Firefox and Safari. *Accept:* `tests/app.spec.ts` "phone keyboard tab-row controls preserve focus and skip to another question"; "after Skip on the phone keyboard the keys go into the new question"; `tests/flow.spec.ts` "on a 390px viewport, the open math keyboard and input survive Next". *From:* 2026-09-26-keyboard-followups K9; `2026-12-18-practice-strands` S8.
- **F12.8** The next question scrolls the practice card to the top of the page. *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F12.9** When the scheduler pauses ("PRACTICE_PAUSE") the card shows "All caught up" with Independent / With practice / Skipped counts and "Keep practicing" (F50). *Accept:* `tests/accounts/motivation.spec.ts` "when nothing is new or due, Keep practicing goes on with learned skills". *From:* the code (bootstrap); the button: 2026-12-26-practice-motivation.
- **F12.10** After three failures on a skill a notice "Let's rebuild the idea..." appears under the actions. *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F12.11** Answer labels render as math (dy/dx, d²y/dx², r′ components); the "Use radians." domain line is hidden. *Accept:* `tests/notation.test.ts`; `tests/app.spec.ts` "mobile vector layout has no horizontal clipping". *From:* the code (bootstrap).
- **F12.12** A long formula shows the cue "Scroll to see the full formula →" only when it overflows. *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F12.13** During a session the site logo opens the welcome card and keeps the session: "Continue practicing" returns to the same question. The logo on the roadmap and help pages opens the welcome card too. A reload shows the open question. *Accept:* `tests/strands.spec.ts` "the site logo opens the topics during a session, and Continue practicing returns to the same question". *From:* `2026-12-18-practice-strands` S1 (G27).
- **F12.14** While a question is shown, a quiet "Roadmap" button at the right of the question title opens the chart (F44) of that question's strand in a dialog: the same examples, chart and stage as on the page, without the side list, with one sentence that says how to use it and a link "All roadmaps" to the page. The examples do not depend on the current question. The button is in the same place at every width and stays reachable when the phone's math keyboard is open; at 700 px and narrower it shows its icon only (the word is its accessible name). The dialog follows F23.3. Opening it is not a hint: it writes nothing to progress, the next correct answer still counts as independent, and the hint steps are unchanged. *Accept:* `tests/strands.spec.ts` "the Roadmap dialog opens and closes, and is not a hint"; "on a small phone the dialog opens with the first question and its box in view"; "the Roadmap button sits at the right of the question title and works with the phone keyboard open"; `tests/integrals.spec.ts` "the Roadmap button of an Integrals question opens the Integrals roadmap". *From:* `2026-12-23-integrals-strand` S16; before: `2026-12-18-practice-strands` S3.
- **F12.15** At 320 px Check, hint and Skip are on one row, also in a wide font. *Accept:* `tests/strands.spec.ts` "at 320 px Check, hint and Skip stay on one row". *From:* `2026-12-18-practice-strands` S3.
- **F12.16** The Limits row and the Integrals row of the topic card each have their own start control ("Start practicing" or "Continue practicing", with the line "Level N · <skill>") and no "Coming soon" mark. A session belongs to one strand and gives questions and reviews of that strand only. Each strand keeps its open question on this device: the student can change the strand and come back to the same question, and nothing is recorded as skipped. The streak, the segments of the day, the check-in and the count of the week cover all strands. "All caught up" names the strand. *Accept:* `tests/limits.spec.ts` "a change to Derivatives and back finds the same Limits question"; `tests/integrals.spec.ts` "changing the topic keeps the open question of each strand and records nothing"; "names the strand, and Keep practicing stays in it" *From:* `2026-12-23-integrals-strand` S14; `2026-12-24-limits-strand` S13.
- **F12.17** Every limit question shows the same line under the formula: "Give the exact value, ∞, −∞ or DNE." A constant question shows "Give the exact value of k." *Accept:* `tests/limit-templates.test.ts` "builds a limit question", "builds a question about the constant k"; `tests/limits.spec.ts` "a constant question shows its function above the question and asks for k". *From:* `2026-12-24-limits-strand` S11.

Flow (status: draft):

Trigger: the student presses Start / Continue (or Another session).
1. Config fetch and session creation.
   - Failure: "Configuration is unavailable." shown in the notice line; buttons re-enabled.
2. A question renders, `mountInputs` sets the keyboard layout for its variable and functions, focus goes to the field.
3. Check: grader returns a verdict; progress is recorded; the answer box shows it (F13).
   - Failure: a grader error shows in the notice line (`showError`); the field stays editable.
4. Correct: countdown, then Next. Wrong: edit and retry, ask a hint (F14), or Skip.

States: welcome ⇄ question (the site logo goes back to welcome); question (unchecked → correct | incorrect | invalid | inconclusive) → next question | All caught up
Result: the next question, or the summary card.
Earlier live checks: 2026-09-26-release (production smoke, production-smoke.png); 2026-09-26-whats-new T-items (live returning-user check).

```mermaid
flowchart TD
  A[Press Start or Continue] --> B[Fetch config, create session]
  B -->|fails| BF["Notice: Configuration is unavailable"]
  B --> C[Render question, set keyboard, focus field]
  C --> D[Check answer]
  D -->|grader error| DF["Notice shown, field stays editable"]
  D --> E{Verdict?}
  E -->|correct| F[Countdown, then Next]
  E -->|not correct| G{Student choice}
  G -->|edit and retry| D
  G -->|ask a hint| H[Hint panel]
  G -->|skip| I[Next question]
  F --> J{Scheduler pause?}
  I --> J
  J -->|no| C
  J -->|yes| K[All caught up card]
```

Shared with other features: the grader client (the checker worker (F7)), scheduling (progress and scheduling (F24 to F28)), session state in local storage (F29), header and footer buttons (account, transfer, restore, reset: other areas).

Not doing, or rejected:
- A "first move" choice item - dropped by the owner; items in every strand are typed-answer items like today's. *From:* `2026-12-18-practice-strands` S7 (G11).
- Marking the path of the current question on the chart - that would be a hint. *From:* `2026-12-18-practice-strands` S7 (G12).
- Fixed question count or Level / question-number bar - removed; streak and today count replace it. *From:* the code (bootstrap); `README.md` section 连对与今日题数.
- 12-question session cap - removed. *From:* `docs/acceptance.md` 2026-09-19 update.

### F13 Result shown in the answer box

Status: implemented

Requirements:
- **F13.1** On every device, with the keyboard open or closed, the verdict shows inside the first answer box: a check mark with "Correct" (green border, green box), "! Not quite" (amber border), "Check your input" (neutral border, for invalid and inconclusive). *Accept:* `tests/app.spec.ts` "phone keyboard shows in-field verdicts and clears them when the answer changes"; "answer-box results remain visible with ${view.name}". *From:* 2026-09-27-keyboard-polish S6, G11, G22.
- **F13.2** A correct answer shows a 3 px countdown line at the bottom of the box, driven by the same timer as F12. *Accept:* `tests/flow.spec.ts` "the 1.5-second countdown advances only once". *From:* 2026-09-27-keyboard-polish S6.
- **F13.3** For invalid or inconclusive answers, one line of caption under the box gives the reason, in the warning colour with no symbol. *Accept:* `tests/app.spec.ts` "phone keyboard keeps the in-field verdict and new hints above the keyboard". *From:* 2026-09-27-keyboard-polish G19, G21.
- **F13.4** Editing the answer clears the not-correct label and the caption at once. A correct verdict is not cleared by editing, but editing cancels the countdown. *Accept:* `tests/app.spec.ts` "phone keyboard shows in-field verdicts and clears them when the answer changes". *From:* 2026-09-27-keyboard-polish S6.
- **F13.5** The panel `#feedback` and `#auto-next` stay in the page but are only visually hidden; `#feedback` is an `aria-live` region and carries the "Not quite" explanation sentence for screen readers. *Accept:* `tests/app.spec.ts` "answer-box results remain visible with ${view.name}". *From:* 2026-09-27-keyboard-polish S6; `docs/design/DESIGN.md` 5.3.
- **F13.6** With several answer boxes only the first shows the verdict. *Accept:* no test found; check by hand. *From:* 2026-09-27-keyboard-polish S6.
- **F13.8** At the moment of a correct answer the box grows by 2 % for 220 ms and the check mark is drawn; not when the page is drawn again, and not with reduced motion. *Accept:* `tests/flow.spec.ts` "a correct answer moves the box, its check mark and the count once, and the button goes down". *From:* 2026-12-26-practice-motivation.
- **F13.7** A wrong "domain" verdict reads "Check the domain. Your expression is undefined...". *Accept:* no test found; check by hand. *From:* the code (bootstrap).

Flow (status: draft):

Trigger: a verdict arrives after Check.
1. `renderAnswerVerdict` sets `data-verdict` on the box, writes the label and the caption.
2. `#feedback` gets the status class and text.
   - Failure: none; a missing box returns early.

States: none → correct | incorrect | invalid | inconclusive → cleared on edit
Result: the student sees the verdict in the box; screen readers hear it.
Earlier live checks: 2026-09-27-keyboard-polish P5 (owner on a real iPhone, rounds 12 and 15).

Shared with other features: verdict statuses and `incorrectFeedbackText` (wrong-answer feedback (F8), grading area).
See also: F8 gives the rules behind this interface.

Not doing, or rejected:
- Feedback box and "Next in 3s" bar below the answer - removed from view. *From:* 2026-09-27-keyboard-polish G6, G11 (round 5).
- A bottom status bar inside the box (G11 first answer) - replaced by the in-box text. *From:* 2026-09-27-keyboard-polish G11.
- Different labels for invalid vs inconclusive ("Check your typing" / "Try another form") - one label kept, reason in the caption. *From:* 2026-09-27-keyboard-polish G22, G23.
- Symbol "i" before the caption. *From:* 2026-09-27-keyboard-polish G21.

### F14 Hint ladder

Status: implemented

Requirements:
- **F14.1** The hint button reads "Need a hint?", then "Show next hint", "Show solution", and "Solution shown" (disabled after the third press). *Accept:* `tests/app.spec.ts` "worked solution keeps Check and the text-button Next action". *From:* the code (bootstrap).
- **F14.2** Press 1 shows the rule, press 2 adds the structure formula, press 3 shows the worked steps. The panel is headed "HINT" or "WORKED SOLUTION". *Accept:* `tests/app.spec.ts` "worked solution keeps Check and the text-button Next action". *From:* the code (bootstrap).
- **F14.3** A hint cancels the auto-advance, records the hint in progress, and counts as assisted. The hint button hides after a correct answer. *Accept:* `tests/app.spec.ts` "${status} answers retain Check, hint, and Skip controls". *From:* `README.md` 学生操作.
- **F14.4** On a phone with the keyboard open the new hint scrolls into view just enough to show its start, and the keyboard stays open. *Accept:* `tests/app.spec.ts` "phone keyboard keeps the in-field verdict and new hints above the keyboard". *From:* 2026-09-26-design-system D8.
- **F14.5** The "Input guide" dialog (footer) lists typing rules and says it does not count as a hint. *Accept:* `tests/app.spec.ts` "${title} opens with heading focus and Tab reaches Close". *From:* the code (bootstrap).
- **F14.6** On a phone with the keyboard open each hint step, also the second and the third, scrolls into view above the keyboard, and the answer box stays visible. *Accept:* `tests/limits.spec.ts` "on a phone with the keyboard open every hint step comes into view". *From:* `2026-12-24-limits-strand`, design review of 1.11.0.

Flow (status: draft):

Trigger: the student presses the hint button (page or keyboard top bar).
1. Guard: ignored when busy or already at 3.
2. Record, save, render the panel, update the label.
   - Failure: errors from `persist` switch to temporary mode with a notice.

States: 0 hints → 1 → 2 → 3 (solution)
Result: hint panel under the actions.
Earlier live checks: none

Shared with other features: `recordHint` in progress and scheduling (F24 to F28); the keyboard top bar button (F15).
See also: F5 gives the rules behind this interface.

Not doing, or rejected: none found in the listed documents.

### F15 Math keyboard (layout, abstract-function keys, confirm key)

Status: implemented

Requirements:
- **F15.1** One page, four rows of nine units, no page tabs and no More page. *Accept:* `tests/math-keyboard-layout.test.ts` "provides one edit-toolbar layout with four rows of nine units". *From:* 2026-09-27-keyboard-polish S1 (replaces the two-page K1 of 2026-09-26-design-system).
- **F15.2** Primary keys sit at fixed grid positions; the variable key shows the question's variable (x, t, θ; x for curve questions). *Accept:* `tests/math-keyboard-layout.test.ts` "places every primary key and width at the specified grid position". *From:* 2026-09-27-keyboard-polish S1.
- **F15.3** Every math key is a LaTeX keycap in the same face as the question; placeholders are empty boxes. *Accept:* `tests/math-keyboard-layout.test.ts` "uses a KaTeX LaTeX face and the existing primary command for every math key". *From:* 2026-09-27-keyboard-polish S2, S4.
- **F15.4** Every key has a spoken name (aria-label), and a name that follows the alt while Shift is on. *Accept:* `tests/math-keyboard-layout.test.ts` "gives every alternate its face, insertion command, class, and spoken name"; `tests/visual-tokens.spec.ts` "one-page math keyboard geometry and primary tooltips match on phone and desktop". *From:* 2026-09-26-design-system K4; 2026-09-27-keyboard-polish R14.
- **F15.5** For questions that declare functions (abstract-function skill), the tan, sec, csc and cot keys become g(▫), f(▫), f′(▫), g′(▫); every other position stays. *Accept:* `tests/math-keyboard-layout.test.ts` "puts f, f prime, g and g prime in the four function positions"; "leaves every other key and position equal to the plain layout"; `tests/app.spec.ts` "abstract questions replace tan, sec, csc, cot with f and g keys". *From:* 2026-10-21-practice-quality S6.
- **F15.6** The bottom-right key reads "Check" before grading and "Next" after a correct answer, and does the same as Enter. Shift never changes it. *Accept:* `tests/math-keyboard-layout.test.ts` "keeps the Check key behavior and action names"; `tests/app.spec.ts` "phone keyboard enter key grades and advances in two taps". *From:* 2026-09-26-keyboard-followups K8.
- **F15.7** The top bar of the keyboard has "Hint?" and "Skip" on the left, a hide-keyboard icon on the right. Hint? hides when hints are used up; after a correct answer only the hide icon remains. These controls are handled in the capture phase and hidden from MathLive. *Accept:* `tests/app.spec.ts` "phone keyboard tab-row controls preserve focus and skip to another question". *From:* 2026-09-27-keyboard-polish S5 (moved from the tab row of 2026-09-26-keyboard-followups K9).
- **F15.8** The "Math keyboard" button under the answer shows or hides the keyboard. Focus on a field opens it on touch devices (`pointer: coarse`). The undo / redo / clipboard toolbar is removed (`editToolbar: "none"`). *Accept:* `tests/app.spec.ts` "practice has one site heading and an accessible SVG keyboard button". *From:* 2026-09-26-design-system K6.
- **F15.9** Keys give a pressed state without scaling; hover styles apply only with `(hover: hover) and (pointer: fine)`. *Accept:* `tests/motion.spec.ts` "normal motion and mobile heading and footer alignment". *From:* 2026-09-26-design-system K7, D2.
- **F15.10** Keys are 44 px high; the keyboard layer follows the visible viewport height so the last row is not cut off. *Accept:* `tests/math-keyboard.spec.ts` "the keyboard layer follows the visible height, so the last row stays on screen". *From:* 2026-09-27-iphone-viewport-storage S1.
- **F15.11** The keyboard follows the answer kind; all other keys keep their place. Antiderivative: the "." key becomes "+C": it puts + C at the end of the answer from any place, once; its second symbol is the decimal point. Improper: the sec and csc keys become one wide "diverges" key. Definite: the plain keyboard (F15.2). The improper keyboard is the same for convergent and divergent questions. A physical keyboard can type C and the word diverges. *Accept:* `tests/math-keyboard-layout.test.ts` "puts + C in the decimal position of antiderivative questions, with the point as its alternate", "puts one wide diverges key in the sec and csc positions of improper questions"; `tests/math-keyboard.spec.ts` "an antiderivative question is answered with the +C key", "diverges typed on a physical keyboard is graded as the word"; the owner's iPhone check (2026-12-24) *From:* `2026-12-23-integrals-strand` S17; the "+C" key 2026-12-27-tiles-keyboard.
- **F15.12** A function key adds its brackets and puts the caret inside; "(" right after it adds no second pair. One delete takes a function with empty brackets away. *Accept:* `tests/math-keyboard.spec.ts` "a function key opens its brackets, and one delete takes the empty ones away". *From:* 2026-12-27-tiles-keyboard.
- **F15.13** The arrow keys stop at the ends of the answer and never leave the field. A key works also after a tap elsewhere has taken the caret away. After e^▫ every digit stays in the exponent. *Accept:* `tests/math-keyboard.spec.ts` "a key works after a tap elsewhere has taken the caret away", "holding the power key squares, and e keeps every digit in its exponent". *From:* 2026-12-27-tiles-keyboard.
- **F15.14** The reference answer of every typed template can be entered with the keyboard and is graded correct. *Accept:* `tests/typed-answers.spec.ts`. *From:* 2026-12-27-tiles-keyboard.
- **F15.15** In Limits the sec key becomes ∞ and the csc key becomes DNE; every other key keeps its place, and the two new keys have no second symbol. −∞ is the minus key and then ∞. DNE replaces what is in the field, and one delete takes it away. The keyboard is the same for every question of Limits, constant questions included, so it gives no hint. *Accept:* `tests/math-keyboard-layout.test.ts` "puts ∞ and DNE in the sec and csc positions, without a second symbol"; `tests/math-keyboard.spec.ts` "minus and then the ∞ key is graded as −∞", "the DNE key replaces the whole answer and one delete takes it away"; the owner's try on the live site (2026-12-27). *From:* `2026-12-24-limits-strand` S14.

Flow (status: draft):

Trigger: the student taps "Math keyboard", or focuses the field on a touch device.
1. `layoutsFor(vars, functions)` is set when a question mounts.
2. MathLive shows the keyboard; a MutationObserver adds Hint?, Skip, hide and the first-use tip each time MathLive rebuilds it.
3. A key types, inserts LaTeX, or runs an action; the Check key calls submit or next.
   - Failure: if MathLive internals needed by F16 are missing, the long press does nothing (`writeShiftCountWithoutRender` returns false).

States: hidden → shown → hidden; shown key sets: plain, abstract-function, antiderivative (C), improper (diverges), Limits (∞, DNE)
Result: the typed expression in the field.
Earlier live checks: 2026-09-27-keyboard-polish P5 (owner's iPhone, rounds 12 to 16); 2026-09-27-iphone-viewport-storage P5 (round 8).

```mermaid
flowchart TD
  A[Tap Math keyboard or focus field on touch] --> B[Set layout at question mount]
  B --> C{Question declares functions?}
  C -->|yes| D[Abstract layout with f and g keys]
  C -->|no| E[Plain layout]
  D --> F[Show keyboard, add Hint Skip hide]
  E --> F
  F --> G[Key types, inserts, or acts]
  G -->|MathLive internals missing| H["Long press does nothing"]
  G --> I[Check key calls submit or next]
```

Shared with other features: MathLive keyboard singleton `window.mathVirtualKeyboard`; the answer parser and grader that accept the same typed forms (grading area).

Not doing, or rejected:
- Two-page keyboard with Main / More tabs - replaced by one page plus Shift. *From:* 2026-09-27-keyboard-polish G10 (round 2).
- Cube-root key - removed; type `^(1/3)`. *From:* 2026-09-27-keyboard-polish Spec "删除".
- Undo / redo / clipboard toolbar. *From:* 2026-09-26-design-system K6.
- Hover tooltips such as "Type +" on keys. *From:* 2026-09-26-design-system K3.

### F16 Second symbols: Shift, long press, bubble, first-use tip

Status: implemented

Requirements:
- **F16.1** Each key with a second symbol (alt) can type it by tapping ⇧ first, or by holding the key until the bubble shows, then releasing on the key. Sliding off the key cancels. *Accept:* `tests/math-keyboard.spec.ts` "long press inserts alts, cancels after moving away, and exposes its bubble". *From:* 2026-09-27-keyboard-polish S3, G12, G17.
- **F16.2** The hold time is 450 ms; a move of more than 8 px before then cancels the hold. *Accept:* `tests/math-keyboard.spec.ts` "long press inserts alts, cancels after moving away, and exposes its bubble". *From:* 2026-09-27-keyboard-polish S3.
- **F16.3** ⇧ applies to the next key; two taps lock it; another tap unlocks it. The three states have an off, on and locked icon. Action keys, delete, left and Check do not change under ⇧. *Accept:* `tests/math-keyboard.spec.ts` "one-shot Shift, lock, and unlock use the lowercase alternate layer"; "Shift leaves delete, cursor-left, and Check actions unchanged". *From:* 2026-09-27-keyboard-polish G15, G20, R19.
- **F16.4** A finger tap on ⇧ survives the compatibility mouseup that iOS sends. *Accept:* `tests/math-keyboard.spec.ts` "a finger tap on shift survives the compatibility mouseup iOS sends". *From:* 2026-09-27-keyboard-polish R19.
- **F16.5** Alt symbols: sin / cos / tan → sin⁻¹ etc. (type arcsin, arccos, arctan); sec / csc / cot → squares; fraction → ÷; power → squared; root → square root of the variable; "(" → absolute value; e^▫ → e; ln → log with a base, in Integrals ln\|▫\|; digits → letters x y z / u v w / r s t; 0 → θ; "." → π. *Accept:* `tests/math-keyboard-layout.test.ts` "gives every alternate its face, insertion command, class, and spoken name"; "can enter every answer operator head using a primary or alternate key". *From:* 2026-09-27-keyboard-polish S1, G17.
- **F16.6** Alts are printed faintly on keys only at a width of 700 px or more, never on action keys; phones print only two: ▫² on the power key, and ln\|▫\| on ln in Integrals. *Accept:* `tests/math-keyboard.spec.ts` "a phone prints only ▫² on the power key, 700 px and more every alt, and never on action keys". *From:* 2026-09-27-keyboard-polish G24 (round 12).
- **F16.7** On the first keyboard open a hint line "Hold a key or tap ⇧ for more" shows in the top bar; it disappears after the first real alt use (long press or ⇧) and stays dismissed in the local store key `apcalc.keyboardAltTipSeen`. *Accept:* `tests/app.spec.ts` "first-use keyboard alt tip disappears after Shift and stays dismissed after reload". *From:* 2026-09-27-keyboard-polish G18.
- **F16.8** A long-press leaves no system context menu. *Accept:* `tests/math-keyboard.spec.ts` "long press inserts alts, cancels after moving away, and exposes its bubble". *From:* 2026-09-27-keyboard-polish R19, P5.
- **F16.9** The long press writes MathLive's private `_shiftPressCount`; a guard test fails if the 0.110 internals change. *Accept:* `tests/math-keyboard.spec.ts` "MathLive 0.110 shiftPressCount setter re-renders keycaps for the long-press bridge". *From:* 2026-09-27-keyboard-polish R12; `docs/design/DESIGN.md` 6.5.

Flow (status: draft):

Trigger: pointer down on a key with an alt (long press) or on ⇧.
1. Timer starts; after 450 ms the shift count is set without re-render and the bubble shows.
   - Failure: the keyboard hides or a second pointer arrives, so the press is cancelled and the bubble fades.
2. Release on the key: MathLive's own pointerup types the alt; the count resets.

States: ⇧ off → one-shot → locked → off; press idle → timing → fired → released
Result: the alt symbol in the field; the tip is dismissed.
Earlier live checks: 2026-09-27-keyboard-polish P5 round 15 (owner's iPhone: one tap holds ⇧, long press types the alt).

```mermaid
flowchart TD
  A[Pointer down on key or shift] --> B{Which control?}
  B -->|shift| C[Shift state changes]
  B -->|key with alt| D[Timer starts]
  D --> E[After 450 ms: set count, show bubble]
  E -->|keyboard hides or second pointer| F[Press cancelled, bubble fades]
  E --> G[Release on key: alt typed, count reset]
  C --> H[Next key types alt]
```

Shared with other features: the keyboard (F15).

Not doing, or rejected:
- Printing alt text on keys on phones - "too crowded and ugly". *From:* 2026-09-27-keyboard-polish round 4 (G16).
- Showing arcsin on the shifted trig keys - the key shows sin⁻¹ and types arcsin. *From:* 2026-09-27-keyboard-polish round 4.
- A tab bar or More page for variables. *From:* 2026-09-27-keyboard-polish round 2.

### F17 Phone layout with the keyboard open

Status: implemented

Requirements:
- **F17.1** At 700 px or less with the keyboard open, the action bar (Check, hint, Next) is visually hidden, not removed (Next must stay focusable), and the page leaves room equal to the keyboard height plus a space token. *Accept:* `tests/app.spec.ts` "mobile keyboard keeps the answer above keys, hides, and grades". *From:* 2026-09-26-keyboard-followups D9.
- **F17.2** The answer and its caption stay above the keyboard (margin 16 px); the page scrolls only when the keyboard covers them. *Accept:* `tests/math-keyboard.spec.ts` "typing a power or a root does not scroll the page unless the keyboard covers the answer". *From:* 2026-09-27-iphone-viewport-storage S4.
- **F17.3** A scroll the browser makes by itself within 500 ms after a key press is undone. *Accept:* `tests/math-keyboard.spec.ts` "a scroll the browser makes by itself right after a key is undone". *From:* 2026-09-27-iphone-viewport-storage R6.
- **F17.4** Keys that select a placeholder leave MathLive's hidden input alone while the keyboard is open. *Accept:* `tests/math-keyboard.spec.ts` "keys that select a placeholder leave the hidden input alone while the keyboard is open". *From:* 2026-09-27-iphone-viewport-storage R8.
- **F17.5** The key block stays on screen across several questions. *Accept:* `tests/math-keyboard.spec.ts` "the key block stays on screen across several questions". *From:* 2026-09-27-iphone-viewport-storage S1.
- **F17.6** Root container of the keyboard is transparent, so the question stays visible. *Accept:* `tests/app.spec.ts` "mobile visual representatives: 360, 390 keyboard, 430, landscape, and 200% zoom". *From:* 2026-09-26-release K1, K2′.

Flow (status: draft):

Trigger: MathLive fires `geometrychange`.
1. The keyboard height goes into `--practice-keyboard-height` and `body.keyboard-open` toggles.
2. `keepAnswerVisible` runs on the next frame.

States: keyboard closed → open → closed
Result: the answer, caption and new hints stay visible above the keyboard.
Earlier live checks: 2026-09-27-iphone-viewport-storage P5 (iPhone round 8: "没问题了"); 2026-09-26-release (production 390 px check).

Shared with other features: `window.mathVirtualKeyboard` (F15).

Not doing, or rejected:
- Debug panel `?debug=viewport` - removed after use. *From:* 2026-09-27-iphone-viewport-storage D6, T16.

### F18 Progress panel and learning path

Status: implemented

Requirements:
- **F18.1** A collapsible "Progress" panel with the title "Level N · K skills ready" lists the levels of one strand (F18.7): six for Limits, six for Derivatives, seven for Integrals; each level opens to its skills and per-skill status. Open state survives re-render. *Accept:* `tests/app.spec.ts` "path uses singular skill counts and shows a level with no enabled skill as a plain row"; "path says one skill ready when a level has a single enabled skill". *From:* `2026-12-23-integrals-strand` S18; before: the code (bootstrap).
- **F18.2** Level names of Derivatives: The foundations, Essential functions, Products & quotients, The chain rule, Beyond the basics, Curves & coordinates. Those of Integrals and Limits are in F1.3. *Accept:* `tests/ux-refresh.spec.ts` "help and integrated path at ${width}px". *From:* `2026-12-23-integrals-strand` S18; before: the code (bootstrap).
- **F18.3** Skill status reads Locked, Ready, Rebuilding, "Basic ✓ · N%", "Learning · N%", or "Not started"; a started skill with a due date shows "Review <date>". *Accept:* `tests/learning-path.test.ts`; `tests/compact-progress.test.ts`. *From:* 2026-10-21-practice-quality S4.
- **F18.4** A level whose skills are all turned off shows "Not included" as a plain row. *Accept:* `tests/app.spec.ts` "path uses singular skill counts and shows a level with no enabled skill as a plain row". *From:* the code (bootstrap).
- **F18.5** The current question's skill is marked `aria-current="step"`. *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F18.6** Level 6 shows when the teacher configuration includes any of its skills; otherwise it is "Not included". *Accept:* `tests/app.spec.ts` "level ${item.level} ${item.label} accepts its answer fields". *From:* the code (bootstrap).
- **F18.7** The Progress panel shows one strand: that of the current session, or the last one practised; before any practice it shows Limits. A three-part switch, Limits, Derivatives and Integrals, changes the panel; it fits one line at 320 px. Titles, levels, statuses and review dates work as in F18.1 to F18.5, with the level names of F1.3. *Accept:* `tests/limits.spec.ts` "before any practice the panel shows Limits; after an answer in Derivatives that strand is in front", "at 320 px the switch has three parts on one line and changes only the panel"; `tests/integrals.spec.ts` "each strand shows its own level, and the last one practised is in front". *From:* `2026-12-24-limits-strand` S15; before: `2026-12-23-integrals-strand` S18.

Flow (status: draft):

Trigger: the student opens Progress; a render happens after each question.
1. `render` reads which levels are open and rebuilds.

States: closed → open; level collapsed → expanded
Result: levels, counts and statuses.
Earlier live checks: none

Shared with other features: mastery and unlock logic (progress and scheduling (F24 to F28), scheduler area); `SKILLS` (the skill catalogue (F1)).
See also: F26 gives the rules behind this interface.

Not doing, or rejected: none found.

### F19 Streak and celebration

Status: implemented

Requirements:
- **F19.1** The card header shows "N in a row". The five segments of the day (F49.2) have replaced "N practiced today". *Accept:* `tests/activity.test.ts`; `tests/flow.spec.ts` "every success celebrates from five, with full-screen celebration from ten". *From:* the code (bootstrap); `README.md` 连对与今日题数.
- **F19.2** At streak 5 or more, each correct first try without a hint plays a pulse and eight sparks on the streak badge. *Accept:* `tests/flow.spec.ts` "every success celebrates from five, with full-screen celebration from ten". *From:* the code (bootstrap).
- **F19.3** At streak 10 or more, each such success also plays a full-screen confetti canvas for 1.6 s, 100 pieces. It is removed on render, on hide, and when the page is hidden. *Accept:* `tests/flow.spec.ts` "every success celebrates from five, with full-screen celebration from ten". *From:* 2026-09-26-design-system D7 (cancelled; kept as is).
- **F19.4** With `prefers-reduced-motion: reduce` the streak count still updates but no sparks, pulse or confetti play. *Accept:* `tests/flow.spec.ts` "reduced motion keeps the streak without full-screen animation". *From:* `docs/design/DESIGN.md` section 7.
- **F19.5** A wrong first try, a hint or a skip resets the streak; a retry does not extend it. *Accept:* `tests/activity.test.ts`. *From:* `README.md` 连对与今日题数.
- **F19.6** The number jumps once each time it grows. *Accept:* `tests/flow.spec.ts` "a correct answer moves the box, its check mark and the count once, and the button goes down". *From:* 2026-12-26-practice-motivation.

Flow (status: draft):

Trigger: a verdict recorded as a first-try correct without hint.
1. `updateActivity(true)` rewrites the badge and starts the effects.

States: streak < 5 → 5 to 9 (badge) → 10 or more (badge and confetti)
Result: celebration, then the countdown to Next.
Earlier live checks: none

```mermaid
flowchart TD
  A[First-try correct, no hint] --> B[Rewrite streak badge]
  B --> C{Streak at least 5?}
  C -->|no| D[Badge only]
  C -->|yes| E[Pulse and sparks]
  E --> F{Streak at least 10?}
  F -->|no| G[Countdown to Next]
  F -->|yes| H{Reduced motion?}
  H -->|yes| G
  H -->|no| I[Confetti 1.6 s]
  I --> G
```

Shared with other features: streak and daily counts in progress and in the export snapshot (transfer area).
See also: F28 gives the rules behind this interface.

Not doing, or rejected:
- Lower celebration frequency (D7). *From:* 2026-09-26-design-system D7 (owner kept every success at 10 or more).

### F20 What's new window

Status: implemented

Requirements:
- **F20.1** Release notes ship in code, newest first, one entry per version; the newest entry must equal the `package.json` version. *Accept:* `tests/whats-new.test.ts` "are strictly newest first with valid, unique versions"; "match the app version from package.json"; `tests/version-sync.test.ts` "newest What's new entry matches package.json". *From:* 2026-09-26-whats-new W0, W1.
- **F20.2** A returning learner (saved progress exists, a read marker exists) sees every entry newer than the marker once, in a dialog titled "What's new", closed by ✕, Esc or "Got it". *Accept:* `tests/whats-new.spec.ts` "a returning learner sees every unread note once"; "only notes newer than the last one read are listed, and Escape closes them". *From:* 2026-09-26-whats-new W2, W4.
- **F20.3** A first visit shows nothing and records the newest version. A device with no saved progress does the same. *Accept:* `tests/whats-new.spec.ts` "a first visit shows no notes and records the current version". *From:* 2026-09-26-whats-new W3.
- **F20.4** A progress link on a device with progress shows the import step instead of the notes. *Accept:* `tests/whats-new.spec.ts` "a progress link on a device with progress shows the import step, not the notes". *From:* 2026-09-26-whats-new W5.
- **F20.5** If browser storage for the marker is blocked, practice opens and no note shows. *Accept:* `tests/whats-new.spec.ts` "practice still opens when browser storage for the notes is blocked". *From:* 2026-09-26-whats-new W5.
- **F20.6** The footer button "What's new · v<version>" reopens all entries and returns focus to the answer on close. *Accept:* `tests/whats-new.spec.ts` "the footer shows the version, reopens all notes, and returns focus to the answer". *From:* 2026-09-26-whats-new W6, W7.
- **F20.7** The marker lives in the local store key `apcalc.whatsNewSeen`, not in progress, exports or backups. *Accept:* `tests/whats-new.spec.ts` "the read marker stays out of saved progress and exports". *From:* 2026-09-26-whats-new W8.

Flow (status: draft):

Trigger: page load after `render`.
1. Read the marker; decide first visit, returning learner or skip.
2. Write the marker, then open the dialog with the unseen entries.
   - Failure: a write error means no dialog (the learner is not nagged on every load).

States: unseen → shown → seen
Result: dialog with notes; later loads show nothing.
Earlier live checks: 2026-09-26-whats-new T-items (live returning-user check, `live-returning-390-light.png`).

```mermaid
flowchart TD
  A[Page load after render] --> B[Read marker]
  B --> C{Marker readable?}
  C -->|storage blocked| D[No dialog]
  C -->|yes| E{Saved progress?}
  E -->|no| F[Write newest version, no dialog]
  E -->|yes| G{Progress link?}
  G -->|yes| H[Import step, no notes]
  G -->|no| I{Unseen entries?}
  I -->|no| J[Nothing]
  I -->|yes| K[Write marker, open dialog]
  K -->|write fails| D
```

Shared with other features: the shared `modal` helper (F23); `__APP_VERSION__` from `vite.config.ts`.

Not doing, or rejected:
- Service worker to detect new versions - not needed; `/` is `must-revalidate`. *From:* 2026-09-26-whats-new R1.
- A notice for every deploy - only for entries that add a version. *From:* 2026-09-26-whats-new Q2.

### F21 Help page (`help.html`)

Status: implemented

Requirements:
- **F21.1** A static English page "How to use" with sections Answering, Your path, Roadmaps, Saving online, Move progress, and a link back to practice. The section Roadmaps names the four topics, the three ways to use a roadmap (follow an example, watch it, ask a box), the Roadmap button, and that opening a roadmap is not a hint. It shares the site header and brand mark. *Accept:* `tests/ux-refresh.spec.ts` "help and integrated path at ${width}px"; `tests/visual-tokens.spec.ts` "brand mark geometry and favicon match on Main and Help". *From:* 2026-09-26-docs-sync U2.
- **F21.2** The page describes the single-page keyboard, alts, ⇧, long press, the f / g keys, hints, streaks, and What's new. Page text is English only. *Accept:* no test found; check by hand. *From:* 2026-09-26-docs-sync U1, U3; 2026-09-27-keyboard-polish S7.
- **F21.3** A user-visible change must update README and `help.html` in the same release. *Accept:* no test found; check by hand. *From:* 2026-09-26-docs-sync U3.
- **F21.4** Footer "How to use" links to `/help.html`. *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F21.5** The help page explains Integrals: + C, absolute values, exact values, "diverges", the C and diverges keys, and that each topic has its own levels. `README.md` says the same in Chinese. The version is 1.6.0 with a What's new entry. *Accept:* `tests/integrals.spec.ts` "the input guide explains C, absolute values and diverges"; `tests/version-sync.test.ts` "newest What's new entry matches package.json"; the live `/help` equals the build (2026-12-24) *From:* `2026-12-23-integrals-strand` S27.
- **F21.6** The help page explains Limits: ∞, −∞ and DNE, when DNE is not enough, exact values, and the two keys. `README.md` says the same in Chinese. The version is 1.11.0 with a What's new entry. *Accept:* `tests/limits.spec.ts` "the input guide names the keys of Limits"; `tests/version-sync.test.ts`; the live `/help` equals the build (2026-12-27). *From:* `2026-12-24-limits-strand` S23.

Flow (status: draft):

Trigger: the student follows the footer link.
1. `help.html` loads the help page (F21), which only imports the shared stylesheet.

States: none
Result: the guide.
Earlier live checks: 2026-09-26-docs-sync U4 (live hash check of `/help`).

Shared with other features: sections Saving online and Move progress document other areas.

Not doing, or rejected: none found.

### F22 Saved-progress failure screen

Status: implemented

Requirements:
- **F22.1** If saved progress does not open within 5 s, or fails, a screen shows "We couldn’t open your saved progress." with "Reload" and "Continue without saving". *Accept:* `tests/app.spec.ts` "when opening saved progress ${failure}, practice asks for a reload". *From:* 2026-09-27-iphone-viewport-storage S3, G1, D3.
- **F22.2** "Continue without saving" starts a temporary session with the notice "Temporary session: export progress before leaving." *Accept:* `tests/app.spec.ts` "when opening saved progress ${failure}, practice asks for a reload". *From:* 2026-09-27-iphone-viewport-storage D3.
- **F22.3** Any other start error shows "We couldn’t open practice." with "Try again". *Accept:* no test found; check by hand. *From:* the code (bootstrap).

Flow (status: draft):

Trigger: page load.
1. Load state within 5 s.
   - Failure: the screen above; Reload reloads, Continue sets temporary mode.

States: loading → ready | failure screen → ready (temporary)
Result: normal practice, or the failure screen.
Earlier live checks: 2026-09-27-iphone-viewport-storage P5 (owner's iPhone).

```mermaid
flowchart TD
  A[Page load] --> B[Load state within 5 s]
  B -->|ready| C[Normal practice]
  B -->|timeout or fail| D[Failure screen]
  D --> E{Student choice}
  E -->|Reload| F[Page reloads]
  E -->|Continue without saving| G[Temporary session]
```

Shared with other features: storage, migration, account load in local storage (F29), accounts (F35, F36, F38) (other areas).
See also: F29 gives the rules behind this interface.

Not doing, or rejected:
- Auto-entering temporary mode on timeout - rejected; the student must choose. *From:* 2026-09-27-iphone-viewport-storage G1.

### F23 Theme, motion, dialogs and the design rules

Status: implemented

Requirements:
- **F23.1** The page follows the system light or dark setting; theme tokens meet WCAG AA text and control-border contrast in both themes; the smallest text is 12 px. *Accept:* `tests/contrast.test.ts` "the required text and status pairs meet WCAG AA in both themes"; "control borders meet the non-text contrast minimum in both themes"; `tests/visual-tokens.spec.ts`. *From:* 2026-09-26-design-system S2; `docs/acceptance.md` 2026-09-25.
- **F23.2** With reduced motion the app drops movement and scaling (button press, dialog slide, keyboard slide, bubble scale, confetti) and keeps colour and opacity changes. *Accept:* `tests/motion.spec.ts` "reduced motion keeps color and opacity transitions without scale". *From:* 2026-09-26-design-system D3.
- **F23.3** Dialogs use a native `<dialog>`; the focus goes to the title, Tab reaches the close ✕, Esc closes. Opening one hides the keyboard and cancels the countdown. Only one dialog is open. *Accept:* `tests/app.spec.ts` "${title} opens with heading focus and Tab reaches Close". *From:* 2026-09-26-design-system D5.
- **F23.4** The page has one `h1` (the site title); footer links share a baseline. *Accept:* `tests/app.spec.ts` "practice has one site heading and an accessible SVG keyboard button"; `tests/motion.spec.ts` "normal motion and mobile heading and footer alignment". *From:* 2026-09-26-design-system D6.
- **F23.5** Formulas carry speakable `aria-label` text. *Accept:* `tests/app.spec.ts` "formula aria labels use speakable text". *From:* `README.md` 学生操作.
- **F23.6** Layout breakpoints: 900 px and 700 px (phone), further rules at 430 and 320 px; the header and footer respect the safe-area insets. *Accept:* `tests/app.spec.ts` "mobile visual representatives: 360, 390 keyboard, 430, landscape, and 200% zoom". *From:* 2026-09-26-design-system S1 (DESIGN.md section 4).
- **F23.7** A release that raises the version runs `npm run design:capture`; a full review (new component, token or principle change) uses the `design-reviewer` agent; P0 and P1 findings must be cleared first; a finding in conflict with a task Spec goes back to Grill. *Accept:* no test found; check by hand. *From:* 2026-09-26-design-system S4; 2026-09-27-keyboard-polish S8.
- **F23.8** A header notice moves users from the old host `ap-derivative-practice.pages.dev` to the new address. *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F23.9** The design rules hold the roadmap chart (shapes, tokens, marks, the phone frame, the stage, the two piece colours, the motion that explains a step) and the strand rows. *Accept:* `tests/contrast.test.ts` "the pieces of a roadmap example stay readable on the mark and in the current box"; `npm run design:capture` covers the welcome card, the roadmap page and the dialog. *From:* `2026-12-18-practice-strands` S6.

Flow (status: draft):

Trigger: any page load or dialog open.
1. Media queries and tokens apply without scripts; `modal` runs the dialog.

States: none
Result: consistent theme, motion and dialog behaviour.
Earlier live checks: 2026-09-26-release (390 and 1280 px, light and dark).

Shared with other features: the dialogs used by sign-in, transfer, restore and reset (other areas).

Not doing, or rejected:
- Three independent design reviewers - replaced by one `design-reviewer`. *From:* 2026-09-27-keyboard-polish round 10, 11.
- Prettier for the whole repo. *From:* 2026-09-27-housekeeping-instructions G1 (outside UI, no further note).
- Upstream issue about MathLive tab accessibility - needs owner consent to publish. *From:* 2026-09-26-design-system "本轮不做" U-R9.

### F24 Mastery estimate, pass, Ready and repair

Status: implemented

Requirements:
- **F24.1** Each skill has a mastery estimate (the chance the student applies the skill correctly); an unseen skill starts at a value set by its level. *Accept:* tests/mastery.test.ts, "raises a single skill by K(1 − m) in logit space". *From:* 2026-10-21-practice-quality S4.
- **F24.2** Every recorded question updates each enabled skill it uses, in logit space: full step for the primary skill, half for the others, step shrinking with earlier primary questions down to a floor. *Accept:* tests/mastery.test.ts, "uses half the step for component skills and decays K with observations". *From:* 2026-10-21-practice-quality S4.
- **F24.3** A wrong combined answer lowers the lowest estimate most. *Accept:* tests/mastery.test.ts, "blames the lowest estimate most on a wrong combined answer". *From:* 2026-10-21-practice-quality S4.
- **F24.4** A skill passes at the pass threshold, and stays passed. One first-try correct answer passes a level 1 or 2 skill; level 3 and up need two. *Accept:* tests/mastery.test.ts, "passes L1 and L2 after one correct answer but L3+ only after two". *From:* 2026-10-21-practice-quality G5, S4.
- **F24.5** A passed skill is Ready at the Ready threshold (owner chose 85 percent), and stays Ready. *Accept:* tests/progress.test.ts, "keeps a passed basic line and unlocked level after a mixed-line miss". *From:* 2026-10-21-practice-quality L4.
- **F24.6** A passed skill below the weak threshold enters repair ("Rebuilding") until it is back at the pass threshold. A skill that never passed does not enter repair. *Accept:* tests/progress.test.ts, "starts repair only after a miss takes the estimate below 60%". *From:* 2026-10-21-practice-quality S4.
- **F24.7** A first correct answer without a hint is good; a wrong answer or a teaching hint is not good. A question records at most once; invalid or inconclusive answers record nothing. *Accept:* tests/progress.test.ts, "counts rule help before submission as assisted Again, not independent mastery". *From:* 2026-10-21-practice-quality S4.
- **F24.8** A saved skill with no mastery value is seeded on first read: Ready 0.92, passed 0.82, repair 0.55, else the level start value. *Accept:* tests/mastery.test.ts, "seeds old line states in the Spec order". *From:* 2026-10-21-practice-quality S4, S7.

Flow (status: draft):

Trigger: the student submits a first answer, or opens a hint.
1. The app decides good or not good and records the question once.
   - Failure: an invalid or inconclusive verdict, or an already recorded question, changes nothing.
2. The app updates the mastery of each enabled skill the question uses.
3. The app sets passed, Ready and repair flags, then raises the unlocked level.
States: not started → learning → passed → Ready; passed → repair → passed
Result: updated skill state, unlocked level and update time.
Earlier live checks: none (simulation and unit tests only)

```mermaid
flowchart TD
A[Student submits first answer or hint]
B{Valid verdict, not yet recorded?}
Z[Nothing changes]
C[Record question once]
D[Update mastery of each enabled skill]
E{Estimate at or above pass threshold?}
F[Set passed flag]
G{Estimate at or above Ready threshold?}
H[Set Mixed passed]
I{Passed and below repair limit?}
J[Set repair flag]
K[Raise unlocked level]
A-->B
B-->|no|Z
B-->|yes|C
C-->D
D-->E
E-->|yes|F
E-->|no|I
F-->G
G-->|yes|H
G-->|no|I
H-->I
I-->|yes|J
I-->|no|K
J-->K
```

Shared with other features: `Progress`, `SkillState` (src/progress.ts:39-76); `Question.primarySkill`, `requiredSkills`; `Config.disabledFamilies` (teacher configuration area).

Not doing, or rejected:
- Diagnostic checks of Ready prerequisites after a miss, and the two-correct rebuild rule - replaced by the estimate. *From:* 2026-10-21-practice-quality G3, G4

### F25 FSRS scheduling and review dates

Status: implemented

Requirements:
- **F25.1** Review timing uses `ts-fsrs` 5.4.2 (FSRS-6.0): target retention 0.9, maximum interval 180 days, no fuzz, short-term steps on. *Accept:* tests/progress.test.ts, "creates an unmastered progress snapshot with the locked scheduler identity". *From:* 2026-10-21-practice-quality S4.
- **F25.2** The primary skill's card updates once per recorded question, only when the card is due: Good for a good answer, Again otherwise. *Accept:* tests/progress.test.ts, "records one unassisted due answer as one Good FSRS review". *From:* 2026-10-21-practice-quality S4.
- **F25.3** A good combined question also gives each due component skill one Good review. *Accept:* no test found; check by hand. *From:* 2026-10-21-practice-quality L5.
- **F25.4** The path shows each reviewed skill's next review time. *Accept:* no test found; check by hand. *From:* the code (bootstrap).

Flow (status: draft):

Trigger: a question is recorded (F24).
1. At or after the due time, the app asks FSRS for the next card and stores it.
2. For a good combined question, the same for each due component card.
States: FSRS states 0 to 3 (new, learning, review, relearning)
Result: a new `due` time on each updated card.
Earlier live checks: none

Shared with other features: card fields are in the progress code (F31) and the online copy (accounts area).

### F26 Level unlock, prerequisites and the path view

Status: implemented

Requirements:
- **F26.1** Each strand has its own unlocked level. It starts at the teacher's level for that strand (`initialUnlockedLevel` for Derivatives, F2.7 for the other strands); a higher teacher level gives no mastery to any skill. *Accept:* tests/progress.test.ts, "does not synthesize mastery merely because initialUnlockedLevel is higher"; `tests/strand-progress.test.ts` "starts at the teacher level and passes over disabled skills", "opens the next Limits level and leaves the other strands as they were". *From:* `2026-12-23-integrals-strand` S19; `2026-12-24-limits-strand` S17; before: the code (bootstrap).
- **F26.2** The next level of a strand opens when every enabled skill of the level has passed; a level with all skills disabled is skipped; an open level never closes. The last level is that of the strand. The rules of F26.3, F26.4 and F24 apply inside the strand. An answer changes only skills of its own strand. *Accept:* tests/progress.test.ts, "unlocks the next level when every enabled basic line has passed", "skips a fully disabled level without treating its skills as mastered", "keeps an already unlocked level open after a later error"; `tests/strand-progress.test.ts` "opens the next Integrals level and leaves Derivatives as it was", "answers in Integrals change no Derivatives skill, and only the shared counts". *From:* `2026-12-23-integrals-strand` S19; before: 2026-10-21-practice-quality S4, S8.
- **F26.3** A skill opens for new work when its level is unlocked and each prerequisite passed; a disabled prerequisite never blocks. *Accept:* no test found for the disabled case; check by hand. *From:* 2026-10-21-practice-quality S8.
- **F26.4** Mixed work for a skill opens after its Basic line passed and one Mixed template has its prerequisites met. *Accept:* tests/progress.test.ts, "chooses basic, mixed, repair, and due-review roles with their branch reasons". *From:* 2026-10-21-practice-quality S4.
- **F26.5** The path lists each level with a title and "N of M skills ready", "Locked · preview skills" or "Not included" (all skills disabled). Skill status reads "Locked", "Ready", "Rebuilding", "Basic ✓ · NN%", "Learning · NN%" or "Not started". *Accept:* tests/app.spec.ts, "path uses singular skill counts and shows a level with no enabled skill as a plain row". *From:* 2026-10-21-practice-quality S4 (status text), L12.

Flow (status: draft):

Trigger: a question is recorded or chosen.
1. The app raises `unlockedLevel` while all enabled skills of the level have passed, up to the last level of the strand.
States: level locked → unlocked (never back)
Result: more skills open to selection.
Earlier live checks: none

Shared with other features: skill catalog, levels, prerequisites (the skill catalogue (F1)); `Config.initialUnlockedLevel`, `disabledFamilies` (teacher configuration area).
See also: F18 gives the interface side of the same behaviour.

### F27 Choosing the next question

Status: implemented

Requirements:
- **F27.1** For the skills of the session's strand only, the app takes the first rule that has an open template: (1) targeted Basic work for a skill in repair after two other questions, highest estimate first; (2) due review of a passed skill not in repair, earliest due first (Mixed when open, else Basic); (3) one turn in three, Mixed for a passed, not Ready skill; (4) new Basic work in catalog order; (5) Mixed for another passed, not Ready skill; (6) any other due card, at least 60 seconds after its last review. *Accept:* tests/progress.test.ts, "chooses basic, mixed, repair, and due-review roles with their branch reasons"; `tests/strand-progress.test.ts` "never gives an Integrals review in a Derivatives session", "never gives a Derivatives review in an Integrals session". *From:* `2026-12-23-integrals-strand` S20; before: 2026-10-21-practice-quality S4 (Mixed phase set during T3).
- **F27.2** When no rule gives a question and the student has not chosen "Keep practicing" (F50), practice pauses and the page shows "All caught up" until a card is due. *Accept:* tests/progress.test.ts, "pauses rather than recycling Ready skills before due, but reviews them when due". *From:* README 连对与今日题数 (no task document found).
- **F27.3** Finishing a question raises the sequence number, and adds one to the other-questions count of each skill in repair. A skip that was not recorded counts as skipped and sets the streak to 0. *Accept:* tests/activity.test.ts, "skipping breaks streak without counting an answer and no session limit terminates practice". *From:* the code (bootstrap).
- **F27.4** In a line (Basic or Mixed of a skill) that has templates with tiles (F52), the first question comes with tiles, and so does the one after a wrong typed answer. Every other one is typed, and a Spaced review always is. In "Keep practicing" the two take turns. *Accept:* `tests/tiles.test.ts` "comes first in a line, once, and after a wrong typed answer", "never comes in a spaced review". *From:* 2026-12-27-tiles-keyboard.

Flow (status: draft):

Trigger: the student starts practice or finishes a question.
1. The app raises the unlocked level and lists the enabled skills at or below it.
2. The app tries the six rules in order.
   - Failure: with no result it throws `PRACTICE_PAUSE`; the session ends and "All caught up" shows.
3. The app adds the question to the recent list.
States: chosen → answered → recorded → closed; or paused
Result: a question with a reason, or a paused session.
Earlier live checks: none

```mermaid
flowchart TD
A[Start practice or finish question]
B[Raise unlocked level, list enabled skills]
C{Rule 1: repair work open?}
D{Rule 2: due review open?}
E{Rule 3: Mixed turn, one in three?}
F{Rule 4: new Basic work open?}
G{Rule 5: Mixed for passed skill?}
H{Rule 6: other due card?}
Q[Question with reason]
P["All caught up, practice paused"]
A-->B
B-->C
C-->|yes|Q
C-->|no|D
D-->|yes|Q
D-->|no|E
E-->|yes|Q
E-->|no|F
F-->|yes|Q
F-->|no|G
G-->|yes|Q
G-->|no|H
H-->|yes|Q
H-->|no|P
```

Shared with other features: question generation (question generation (F3), question generation (F3)); the `Session` object (practice session area).

### F28 Streak and practice-day counts

Status: implemented

Requirements:
- **F28.1** The streak ("in a row") adds one for each first correct answer without a hint; a first wrong answer, a hint or a skip sets it to 0; a retry, invalid or inconclusive answer changes nothing. *Accept:* tests/activity.test.ts, "counts first answers once, never retries, invalid input, or inconclusive results". *From:* README 连对与今日题数 (no task document found).
- **F28.2** The app counts the solved questions of each local calendar day of the device and keeps 31 days. A question counts once, when its answer is right: also a corrected one and one after a hint; not one after the worked solution, and not a skip. (Until 1.9.0 every answered question counted; the days that a copy has kept from then stay as they are.) *Accept:* tests/activity.test.ts, "uses local calendar days, retains at most 31, and exports both counters exactly"; `tests/streak.test.ts` "the fifth solved question of a day is the check-in; wrong ones and skips are none". *From:* 2026-12-26-practice-motivation.
- **F28.3** Both counters are in the exported snapshot. An old snapshot without them reads as zero; a malformed or far-future day key is refused. *Accept:* tests/activity.test.ts, "accepts old snapshots without activity counters and rejects malformed new counters". *From:* README 连对与今日题数.

Flow (status: draft):

Trigger: a question is recorded (F24).
1. The app updates `streak` and the day count.
States: none
Result: the header shows "N in a row" and the segments of the day (F49).
Earlier live checks: none

Shared with other features: the practice header and the streak celebration (practice screen area; src/main.ts:491-512).
See also: F19 gives the interface side of the same behaviour.

### F29 Local storage, saving and the storage-failure screen

Status: implemented

Requirements:
- **F29.1** Progress and the current session live in IndexedDB database `derivative-studio`, store `state`. The state, the backup, the account record (F46.1), the last state of an older page, the time of a sign-out and the state from before the update have names that hold the progress format and the number of skills: `state-f4-s64`, `backup-f4-s64`, `account-f4-s64`, `older-page-f4-s64`, `signed-out-f4-s64` and `before-update-f4-s64`. So a version with a new format or more skills has records of its own. At its first start it gives the records of the version before it its own names, unchanged, and the old names are gone; those of 1.6.0 to 1.10.0 are `latest`, `latest-backup`, `user`, `older-page`, `signed-out` and `before-update`. `latest` now holds the version that the device belongs to, and `pre-migration` and `backup` are there without a value; every older page removes them when it signs out. `current` is shared with a page of version 1.5.0 (F30.8). `aside:<account id>` and `kept:<account id>` (F46.7) belong to an account and keep their names in every version. The state is empty, but there, when there is no progress. The account record holds the time of the sign-in, which tells two sign-ins apart (F36.14); `latest-account` of 1.6.x, which holds a login code, is deleted unread. The old database name is kept so that old records survive the rename. *Accept:* `tests/storage.test.ts` "saves and loads the current state through the storage adapter", "keeps the parked session of another strand, and drops it when progress is replaced", "the records of version %s", "saves nothing and changes nothing after a later version", "removes the account record of 1.6.1, which holds a login code"; `docs/reviews/2026-12-24-limits-strand/evidence/upgrade-1.10.0.spec.ts`. *From:* `2026-12-24-limits-strand` S19; before: `2026-12-24-two-tabs` S3; `2026-12-23-integrals-strand` S22; README 项目改名与旧进度.
- **F29.2** The app saves 150 ms after a change, when the page is hidden, and at page close. *Accept:* no test found for the 150 ms debounce; check by hand. *From:* the code (bootstrap).
- **F29.3** After saved progress opens, the app asks the browser once for persistent storage without delaying the first screen; an error counts as "not granted". *Accept:* tests/storage.test.ts, "returns false instead of throwing when persist rejects" (and four neighbouring cases). *From:* 2026-10-21-practice-quality S5, L6.
- **F29.4** If saved progress does not open within 5 seconds, or fails, the page shows "We couldn’t open your saved progress." with a Reload button and a secondary "Continue without saving"; it never enters a temporary session by itself. *Accept:* tests/app.spec.ts, "when opening saved progress ${failure}, practice asks for a reload". *From:* 2026-09-27-iphone-viewport-storage S3, G1.
- **F29.5** In a temporary session nothing is written, the notice reads "Temporary session: export progress before leaving.", and import is refused. A save that fails in use also turns on the temporary session with "Storage is unavailable. You can keep practicing, but export your progress before leaving." *Accept:* tests/app.spec.ts, "when opening saved progress ${failure}, practice asks for a reload" (checks the notice). *From:* 2026-09-27-iphone-viewport-storage S3.
- **F29.6** Two tabs of this version never replace each other's progress. An answer, a hint or a skip is added to the newest saved progress, also when another tab saved it. A tab that comes back to the front after another tab has saved shows the newest progress and the question that is open there; nothing is recorded as skipped, and only an answer that was typed and not checked is given up. A tab with nothing new writes nothing when it is hidden or closed. After a sign-in, a sign-out, an import, a reset or a restored backup in one tab, the other tab goes on with the new state and the new account. *Accept:* `tests/two-tabs.spec.ts` (all); `tests/storage.test.ts` "two tabs of this version"; random histories, `docs/reviews/2026-12-24-two-tabs/evidence/two-tabs-fuzz.mjs`, also with `ACCOUNTS=busy` (made for 1.6.1: its account part uses the code login and it does not run against 1.7.0). *From:* `2026-12-24-two-tabs` S1.

Flow (status: draft):

Trigger: the student opens the page.
1. The app loads the practice configuration, then reads local state within the timeout.
   - Failure: timeout or error shows the reload screen; Reload reloads; "Continue without saving" starts a temporary session.
2. The app validates and migrates the saved state (F30) and writes it back if it changed.
   - Failure: any thrown error shows "We couldn’t open practice." and "Your saved progress has not been changed." with Try again.
3. With no saved state the app starts fresh progress.
4. When its tab becomes visible or its window gets the focus, the page looks for progress that another tab has saved (F29.6). When there is some, it shows it, closes an open dialog and syncs.
5. Each answer, hint, skip and draft is saved in one step that looks for newer progress first.
   - Another tab has saved: an answer, a hint or a skip goes on top of it; a draft is not saved.
   - The student has signed out in the other tab: nothing is recorded, and the page shows the fresh state.
   - Failure: the save fails; the page becomes a temporary session (F29.5).
States: opening → ready | reload screen → temporary
Result: the first screen.
Earlier live checks: 2026-09-27-iphone-viewport-storage, Acceptance row S3: no real-device failure could be triggered; accepted by test. `2026-12-24-two-tabs` (2026-12-24, live 1.6.1, Chromium and WebKit): steps 4 and 5 with two tabs, and the upgrade beside an open tab of 1.6.0.

```mermaid
flowchart TD
A[Student opens page]
B[Load configuration, read local state]
C{Opens within timeout?}
R["Reload screen shown"]
T{Student choice}
D[Reload page]
U[Start temporary session]
E[Validate and migrate saved state]
F{Saved state valid?}
X["Could not open practice, Try again"]
G{Saved state exists?}
H[Start fresh progress]
I[First screen]
A-->B
B-->C
C-->|no|R
R-->T
T-->|Reload|D
T-->|Continue without saving|U
C-->|yes|G
G-->|no|H
G-->|yes|E
E-->F
F-->|no|X
F-->|yes|I
H-->I
U-->H
```

Shared with other features: the account record in the same store; `loadState`, `saveState`, `replaceState`, `saveBackup` also serve sync and the conflict prompt (accounts area); `STORAGE_TIMEOUT_MS` also limits sign-out (src/main.ts:343-349).
See also: F22 gives the interface side of the same behaviour.

### F30 Migration of old progress

Status: implemented

Requirements:
- **F30.1** Every entry (start-up, backup restore, DSP1 and DSP2 import) goes through `migrateProgress`: it checks the identity (curriculum, scheduler, algorithm, FSRS parameters) for the stated format, migrates by steps, stamps the current identity and validates. *Accept:* tests/migrate.test.ts, "migrates all frozen v1 progress inputs to the latest format". *From:* 2026-10-21-practice-quality S7.
- **F30.2** An unknown identity or different FSRS parameters is refused ("Unsupported review settings. No progress was changed.") and nothing changes. *Accept:* tests/migrate.test.ts, "rejects current-format data with a stale identity". *From:* 2026-10-21-practice-quality S7.
- **F30.3** A newer format is refused with "Reload the page to update, then try again." *Accept:* tests/migrate.test.ts, "reports data from a newer format with an update instruction". *From:* 2026-10-21-practice-quality S7.
- **F30.4** v1 to v2: a Ready skill becomes Basic passed (`legacy`) with a fresh Mixed line; a skill that was Ready in its evidence window, or sits below the unlocked level, keeps Basic passed; cards, streak, days, queues and unlocked level carry over; a saved v1 session is dropped. *Accept:* tests/migrate.test.ts, "maps a v1 Ready skill to a legacy-passed basic line and a fresh mixed line". *From:* the v1-to-v2 task (not read); README 在设备之间迁移.
- **F30.5** v2 to v3: mastery is seeded from the lines, the diagnostic queue is cleared, and the unlocked level rises to the level of every Basic-passed skill. *Accept:* tests/migrate.test.ts, "seeds mastery and line flags from the frozen format-2 local state". *From:* 2026-10-21-practice-quality S7.
- **F30.6** A migration that changes the stored state commits in one transaction: the original is kept as the state from before the update (F29.1) when a page of version 1.5.0 or before wrote it or none is kept yet, and the new state goes to `current` and to the state of this version. The state from before the update is separate from the backup. When another tab has upgraded first, or its student has signed out since, this tab writes nothing and goes on with what is stored. *Accept:* `tests/storage.test.ts` "replaces pre-migration only for a format upgrade and leaves backup alone", "goes on with the state of the tab that upgraded first", "does not bring a student back who signed out while this tab was upgrading". *From:* `2026-12-24-limits-strand` S25; before: `2026-12-24-two-tabs` S3; `2026-12-23-integrals-strand` S22; `2026-10-21-practice-quality` S7.
- **F30.7** Progress format 4 holds an unlocked level for each strand. Format 3 migrates without loss: the old level becomes the Derivatives level, every Derivatives skill, card, estimate, streak and day count stays the same, and Integrals starts empty. Formats 1 and 2 still migrate through 3. A saved open question survives. The skill list can only grow at its end; a copy with more skills than the page knows is refused with the "Reload the page to update" message, so a later strand needs no new format. A copy of versions 1.6.0 to 1.10.0 (48 skills) keeps every value and its open questions, and Limits starts empty at level 1. *Accept:* `tests/migrate.test.ts` "gives a copy from a page with fewer strands the new strand at level 1"; `tests/legacy-fixtures.test.ts` "keeps every value that version 1.5.0 read from each frozen fixture", "keeps every value and both open questions of a state of version 1.6.0", "keeps every value, the check-ins and the week of a state of version 1.10.0, saved and online" *From:* `2026-12-23-integrals-strand` S22; `2026-12-24-limits-strand` S18.
- **F30.8** A page of an older version that is still open in another tab cannot replace the newer progress on the device. When only the older page was used after the update, its practice goes on in the new page; when both were used, the new page's progress stays, the practice of the older page becomes the backup, and a signed-in student whose older page has saved online is asked which copy to keep, so that neither replaces the other without a question. After a sign-out on the older page the new page saves nothing more, says so, and does not show that progress again. Practice of another student who is signed in on the older page is never offered as the backup, a sign-out on the new page is not undone by an older page that still holds that student, and an empty state does not replace a backup. Only a page of version 1.5.0 or before is followed in this way. From the first start of a later version, a page of 1.6.0 or of any version after it saves nothing more on the device: at its next save it goes on as a temporary session, with the notice of a sign-out in another tab and a reload, or the notice of a temporary session (F29.5). When such a page signs out before that, its practice from then on is the progress of the device at the next start. When the site goes back to an older version, that version opens no newer progress. When the site comes forward again, the progress and the sign-in are there, and an open page of this version goes on without a notice. If a page of the older version has practised in the meantime, from a state of version 1.5.0, the newer practice of the two goes on and the other one becomes the backup. Practice of an account goes only to that account, also after the site went back (F46.7). *Accept:* `tests/storage.test.ts` "cannot replace the newer progress when it saves its old state", "leaves its later practice as the backup", "goes on with its practice when this version was not used after the update", "does not bring a student back who signed out here", "does not offer another student's practice as the backup", "get the names of this version at the first start, and its open page saves nothing more", "take the place of this version when its open page signs out and goes on", "stay the newer progress when a page of 1.5.0 goes on after both updates", "keep the practice of an account for that account only when the site went back and somebody else went on", "do not count when that version starts once more after this one", "leave the newer progress alone when the site went back and an open page only saved its old state", "give the backup the practice of this version when the site went back and that version went on"; random histories, `docs/reviews/2026-12-24-limits-strand/evidence/older-versions-fuzz.mjs`. *From:* `2026-12-24-limits-strand` S26; before: `2026-12-24-two-tabs` S2; `2026-12-23-integrals-strand` S22.

Flow (status: draft):

Trigger: the app opens saved state, restores a backup or decodes a code.
1. The app reads the format version and checks the identity for it.
   - Failure: invalid data, unsupported identity, unsupported settings, or a newer format each show their own message and change nothing.
2. The app runs v1 to v2, v2 to v3, then v3 to v4.
3. The app stamps the current identity and validates.
States: format 1 → 2 → 3 → 4
Result: format 4 progress.
Earlier live checks: `2026-12-23-integrals-strand` T16 (2026-12-24, live site: format 3 to 4 with an open 1.5.0 tab, Chromium and WebKit).

```mermaid
flowchart TD
A[Open saved state, restore, or decode]
B{Format valid and not newer?}
C{Identity known and settings match?}
Z[Message shown, nothing changes]
D{Starting format 1?}
E[Migrate v1 to v2]
F[Migrate v2 to v3]
I[Migrate v3 to v4]
G[Stamp current identity, validate]
H[Format 4 progress]
A-->B
B-->|no|Z
B-->|yes|C
C-->|no|Z
C-->|yes|D
D-->|yes|E
D-->|no|F
E-->F
F-->I
I-->G
G-->H
```

Shared with other features: sync and the online copy use the same format (accounts area); compact profiles (F31).

### F31 Progress code (DSP2, profile 5) and QR export

Status: implemented

Requirements:
- **F31.1** "Export progress" (in "Move your progress") shows a copyable code `DSP2.<checksum>.<body>`; the body is the profile 6 array, zlib level 9, Base64URL. *Accept:* tests/transfer.test.ts, "round-trips a small self-contained progress code". *From:* `2026-12-23-integrals-strand` S23; before: 2026-10-21-practice-quality S7.
- **F31.2** The snapshot carries FSRS cards, mastery per mille, observation counts, Basic and Mixed lines, the unlocked level of each strand, streak, practice days, check-in days and the count of the week (F49, F51), recent fingerprints and update time. It carries no name, account, current question, draft, attempt history or last template. *Accept:* tests/progress.test.ts, "exports progress without current question, draft, or attempt history". *From:* `2026-12-23-integrals-strand` S23; before: docs/progress-payload-review.md ("不包含的内容"); 2026-10-21-practice-quality S7.
- **F31.3** The QR holds a link `https://ap-calculus-practice.pages.dev/#progress=<payload>`; the payload is in the URL fragment, so the server does not receive it. The app builds the direct link and a denser `DSA2` form, and uses the one with the smaller QR version. *Accept:* tests/compact-progress.test.ts, "keeps the migrated full fixture below 2000 chars in one QR version 30 or lower". *From:* README 在设备之间迁移.
- **F31.4** Error correction is M when M stays at version 30 or lower, else L. *Accept:* tests/compact-progress.test.ts, "keeps the migrated full fixture below 2000 chars in one QR version 30 or lower". *From:* docs/progress-payload-review.md.
- **F31.5** Only a snapshot that does not fit one QR splits into `DSQ1` frames (at most 700 characters each, at most 188 frames); the screen shows "QR n of N" with Previous and Next. *Accept:* tests/transfer.test.ts, "creates multiple frames for a large but valid progress snapshot". *From:* README 在设备之间迁移.
- **F31.6** The screen offers Copy code ("Copied." or "Select and copy the code above."), Save QR image (PNG), and the note that the code is a snapshot and anyone with it can read the progress. *Accept:* tests/app.spec.ts, "constant first question: zero, blur, export/import, restore, and damaged code". *From:* README 在设备之间迁移.
- **F31.7** Profiles 1 to 5 and DSP1 stay readable; only profile 6 encodes. Each profile's identity and skill order are frozen. *Accept:* tests/legacy-fixtures.test.ts, "migrates the full v1 snapshot and frozen DSP1 / DSP2 profiles 1, 2 and 3"; `tests/compact-progress.test.ts` "round-trips profile 6 and rejects newer or malformed profile data". *From:* `2026-12-23-integrals-strand` S23; before: 2026-10-21-practice-quality S7.
- **F31.8** `scripts/qr-size-audit.ts` measures size, QR version and decode for fixture snapshots and fails if decode changes a snapshot; `scripts/capture-fixtures.ts` froze the committed legacy fixtures once and must not be rerun. *Accept:* run by hand (`node --import tsx scripts/qr-size-audit.ts`); no test runs it. *From:* docs/progress-payload-review.md.
- **F31.9** The profile carries the level of each strand and the length of its skill list; the list only grows at its end. The code of 95 fully started skills stays below 10,000 characters (online limit 16,384). F31.3 and F31.4 stay true for progress that fits one QR code; a student with full progress in all three strands gets several QR pictures by F31.5 (about 9 in the worst case). *Accept:* `tests/compact-progress.test.ts` "round-trips all 64 skills and three levels, in several QR pictures", "reads the code that version 1.6.0 made, with Limits at level 1", "holds 95 fully started skills in less than 10,000 characters", "refuses the code of a page with a longer skill list as newer" *From:* `2026-12-23-integrals-strand` S23; `2026-12-24-limits-strand` S21.

Flow (status: draft):

Trigger: the student presses "Move progress", then "Export progress".
1. The app saves current state.
2. The app builds the snapshot, encodes it and splits it into QR frames.
   - Failure: the modal shows the error text.
3. The app shows the code and draws the QR.
States: closed → code shown → QR frame n of N
Result: a code and one or more QR images.
Earlier live checks: none in the documents read.

```mermaid
flowchart TD
A[Press Move progress, then Export]
B[Save current state]
C[Build snapshot, encode, split into QR frames]
D{Encoding succeeds?}
Z[Modal shows error]
E[Show code]
F{One QR frame?}
G[Draw single QR]
H[Draw QR n of N with Previous and Next]
A-->B
B-->C
C-->D
D-->|no|Z
D-->|yes|E
E-->F
F-->|yes|G
F-->|no|H
```

Shared with other features: `makePortableProgress`, `encodeProgress`, `decodeProgress` also serve sync and `saveBackup` (accounts area); the `#progress=` fragment is read at boot (F32).

### F32 Import, camera link and QR scan

Status: implemented

Requirements:
- **F32.1** "Import progress" takes a pasted code, a camera scan, or chosen QR images (each at most 10 MB, scaled to at most 1600 px). A review step shows export time, the unlocked level of each strand that has progress, skills started, Basic passed and Ready counts, streak and today's count. *Accept:* tests/app.spec.ts, "cross-context transfer preserves FSRS fields and imports a generated QR image", "the import review shows a level for each strand that has progress". *From:* `2026-12-23-integrals-strand` S24; before: README 在设备之间迁移 (no task document found).
- **F32.2** If the snapshot has older activity than the device, the review step warns that importing replaces current progress; histories are never merged. *Accept:* no test found; check by hand. *From:* README 在设备之间迁移.
- **F32.3** "Replace with this progress" saves current state, replaces it, and keeps the old state as the backup. Importing the same code onto an unchanged imported state does nothing. *Accept:* tests/storage.test.ts, "treats an identical explicit snapshot as idempotent after a prior import". *From:* `2026-12-23-integrals-strand` S22; before: README 在设备之间迁移.
- **F32.4** A damaged, incomplete or mismatched code or frame is refused with a plain message and changes nothing; frames of different snapshots, conflicting frames, missing frames and a wrong whole-code checksum are refused; a valid preview is cleared when the code changes. *Accept:* tests/transfer.test.ts, "rejects frames from a different transfer session"; tests/app.spec.ts, "valid import preview is cleared before a damaged code is reviewed". *From:* the code (bootstrap).
- **F32.5** A QR link on a device with no saved state installs the progress and starts practice. With saved state or a temporary session, it opens the import review, and confirming also starts practice. The fragment is cleared from the address bar. A damaged link opens the import screen with an error and changes nothing. *Accept:* tests/progress-link.spec.ts, "camera link restores progress on a fresh device and starts practice", "camera link asks before replacing existing practice and resumes after confirmation", "damaged camera link does not overwrite existing progress". *From:* README 在设备之间迁移.

Flow (status: draft):

Trigger: the student presses "Import progress", or opens a link with `#progress=`.
1. The student gives a code, scans, picks images or opens a link; the app collects frames until the code is whole.
   - Failure: a bad frame shows an error in the modal and clears the preview.
2. The app decodes, migrates and validates the code, then shows the review.
3. On confirm the app replaces local state and keeps the old state as backup.
   - Failure: in a temporary session: "Local storage is unavailable. Import cannot safely replace progress."
States: input → preview → replaced
Result: the new progress is installed; practice starts with a new question.
Earlier live checks: none in the documents read.

```mermaid
flowchart TD
A[Paste, scan, pick images, or open link]
B[Collect frames until code is whole]
C{Frame valid?}
Z[Error shown, preview cleared]
D[Decode, migrate, validate, show review]
E{Link on fresh device?}
F[Install progress, start practice]
G[Student confirms replace]
H{Temporary session?}
Y["Import cannot safely replace progress"]
I[Replace state, keep old as backup]
A-->B
B-->C
C-->|no|Z
C-->|yes|D
D-->E
E-->|yes|F
E-->|no|G
G-->H
H-->|yes|Y
H-->|no|I
```

Shared with other features: `signedInNote()` and the sync controller (accounts area); `boot()` and the `hashchange` listener handle `#progress=` (src/main.ts:1869-1875).

### F33 Restore backup and reset

Status: implemented

Requirements:
- **F33.1** "Restore backup" asks first, then swaps the current state and the backup in one transaction, so a second restore switches back. With no backup: "There is no saved backup to restore." An invalid backup leaves both untouched. *Accept:* tests/storage.test.ts, "swaps current and backup atomically on restore". *From:* `2026-12-23-integrals-strand` S22; before: README 在设备之间迁移.
- **F33.3** Signed in to an account that has a copy which the student chose against before the sign-in was complete (F46.8), the sheet also offers "Restore the copy you did not choose"; that copy and the current state change places. No other account is offered it. *Accept:* `tests/account-state.test.ts` "a copy that the student chose against"; `tests/accounts/account.spec.ts` "offers the copy that was not chosen after No, to that account only". *From:* `2026-12-25-accounts`.
- **F33.2** "Reset progress" asks first ("Start fresh?"), keeps the old state as the backup and starts fresh progress. *Accept:* tests/app.spec.ts, "immediate MathLive draft survives reset and restore". *From:* `2026-12-23-integrals-strand` S22; before: the code (bootstrap).

Flow (status: draft):

Trigger: the student presses "Restore backup" or "Reset progress" in the footer.
1. The app shows a confirm window.
2. On confirm the app saves current state, then swaps or resets.
   - Failure: the modal shows the error and the state does not change.
States: confirm → done
Result: the practice screen with restored or fresh progress.
Earlier live checks: none

Shared with other features: `sync?.localSaved()` (accounts area).

### F34 Notice on the old site address

Status: implemented

Requirements:
- **F34.1** On host `ap-derivative-practice.pages.dev` the page shows a notice that the project moved, telling the student to export with Move progress and import at the new address. Old snapshots, including FSRS state, still import. *Accept:* no test found; check by hand. *From:* README 项目改名与旧进度 (no task document found).

Flow (status: draft):

Trigger: the page loads on the old host.
1. The page shows the notice above the main content.
States: none
Result: a visible notice.
Earlier live checks: none

Shared with other features: export (F31) and import (F32).

### F35 Sign-in with the account

Status: implemented

Requirements:
- **F35.1** *Retired (2026-12-25-accounts).* A signed-out student sees a "Sign in" button next to Move progress; practice without an account stays the default. *Accept:* `tests/accounts/account.spec.ts` "signs in and shows the student name". *From:* `2026-10-22-accounts` S4, A3.
- **F35.2** *Retired (2026-12-25-accounts).* The sheet has one field "Login code", the approved privacy sentence and a "Sign in" button. *Accept:* same test. *From:* `2026-10-22-accounts` S4, S8.
- **F35.3** *Retired (2026-12-25-accounts).* A login code is a prefix of 2-8 capital letters plus 10 random characters of Crockford Base32, shown `PREFIX-XXXX-XXXX-XX`; input ignores case, spaces and hyphens and reads O as 0 and I or L as 1 in the random part only. *Accept:* `tests/account-code.test.ts` "ignores case, whitespace, and hyphens". *From:* `2026-10-22-accounts` S2, G2.
- **F35.4** *Retired (2026-12-25-accounts).* A code that fails local normalization shows "This code doesn't match a student. Check the code on your slip." under the field (`aria-invalid`) with no server call; the button reads "Signing in…" during the request. *Accept:* `tests/accounts/account.spec.ts` "shows the message for a code that does not exist". *From:* `2026-10-22-accounts` S4, R6 P1-2.
- **F35.5** *Retired (2026-12-25-accounts).* Failures map to messages: 429 "Too many attempts. Wait 10 minutes, then try again."; offline "You're offline. Connect to the internet, then try again."; other "Online saving is unavailable right now. Try again later."; newer-version copy "Reload the page to update." *Accept:* `tests/account-client.test.ts` "maps HTTP failures to typed errors". *From:* `2026-10-22-accounts` S3, S4.
- **F35.6** *Retired (2026-12-25-accounts).* A slip QR opens `/#login=<code>`; the page reads it at boot and on `hashchange`, clears the address bar at once, and opens the sheet with the code filled; if signed in it shows "Already signed in". The fragment never goes to the server. *Accept:* `tests/accounts/account.spec.ts` "a sign-in link fills the code field and leaves the address bar". *From:* `2026-10-22-accounts` S4.
- **F35.7** *Retired (2026-12-25-accounts).* Signed in, the header shows a status (dot and text "Saved online", "Saving…", "Offline: saved on this device", or a stop message; never truncated at 375 and 320 px) and a button "Signed in as <name>"; the footer shows "Signed in as <name>" only; the welcome card says "Your work is saved on this device and online." *Accept:* `tests/accounts/account.spec.ts` "at 390 px the signed-in header is one line without page scroll". *From:* `2026-10-22-accounts` S4, R6 P1-1, P2-3, P2-7.
- **F35.8** *Retired (2026-12-25-accounts).* At 430 px and below the brand name hides for signed-in students only, and the Move progress label reads "Move". *Accept:* `tests/accounts/account.spec.ts` "at 390 px the brand name shows while signed out". *From:* `2026-10-22-accounts` R6 P2-6, T10b.
- **F35.9** *Retired (2026-12-25-accounts).* The account sheet lists name, class, status and last online save, or "Nothing to save yet". *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` S4, R6 P3-10.
- **F35.10** *Retired (2026-12-25-accounts).* The device keeps code, name, class, prefix and the sync mark (revision, `updatedAt`) in IndexedDB database `derivative-studio`, store `state`, key `account`; a temporary session (storage failed) does not write it; a stored account starts a sync at boot. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` S4.
- **F35.11** A signed-out student sees a "Sign in" button next to Move progress; practice without an account stays the default. The button goes to `/api/start?to=practice` and the home site brings the student back. *Accept:* `tests/accounts/account.spec.ts` "signs in through the home, shows the name and saves practice". *From:* `2026-12-25-accounts`.
- **F35.12** Only in a page from an iPhone Home Screen icon (`navigator.standalone`) a form with username and password opens in the page. The page computes the key from them and sends the key; the password is not sent. The button rests while the request runs; the messages are "The username or password is not right.", "Too many tries. Wait 10 minutes, then try again.", "No connection. Try again." *Accept:* `tests/accounts/account.spec.ts` "the Home Screen icon signs in with the form in the page"; `tests/key.test.ts`. *From:* `2026-12-25-accounts`.
- **F35.13** A sign-in that did not finish (`/?signin=again`) opens "Sign-in did not finish." with "Sign in" and "Practice without an account"; the address is cleaned. *Accept:* `tests/accounts/account.spec.ts` "says when a sign-in did not finish". *From:* `2026-12-25-accounts`.
- **F35.14** Signed in, the header shows a status (dot and text "Saved online", "Saving…", "Offline: saved on this device", "Not saved online yet", or a stop message; never truncated) and a button named "Signed in as <name>"; the footer shows "Signed in as <name>"; the welcome card says "Your work is saved on this device and online." At 430 px and below the brand name hides for signed-in students only. No width scrolls sideways, also with a 40-letter name. *Accept:* `tests/accounts/account.spec.ts` "at … px a long name leaves the page without a horizontal scroll". *From:* `2026-12-25-accounts`.
- **F35.15** The account sheet lists name, classes, status and last online save (or "Nothing to save yet"). *Accept:* `tests/accounts/account.spec.ts` "signs in through the home, shows the name and saves practice". *From:* `2026-12-25-accounts`.
- **F35.16** A sign-in that fails after the site knows the session (the answer about who is signed in cannot be used, or a later step fails) opens "Sign-in did not finish." with the reason, once for each reason. No answer at all about who is signed in says nothing. *Accept:* `tests/account-state.test.ts` "a sign-in that fails after the answer about who is signed in"; `tests/accounts/account.spec.ts` "says why a sign-in did not finish after the home has signed in". *From:* `2026-12-25-accounts`.

Flow (status: draft):

Trigger: the student selects "Sign in".
1. In a browser the page goes to `/api/start?to=practice`; the home site signs the student in and returns to the practice page with the cookie `signed-in`.
   - Failure: the address `/?signin=again` shows "Sign-in did not finish."
2. From a Home Screen icon the form opens in the page and posts the key to `/api/session`.
   - Failure: the matching message appears under the fields.
3. The page asks `/api/me` and goes on with the first sign-in (F46).

States: signed out → signing in → signed in
Result: the header shows the name and the sync status.
Earlier live checks: none for this flow.

```mermaid
flowchart TD
  A["Student selects Sign in"] --> B{"Home Screen icon?"}
  B -->|no| C["Go to the home site, come back"]
  B -->|yes| D["Form in the page, send the key"]
  C --> E["Ask who is signed in"]
  D --> E
  E --> F["First sign-in (F46)"]
```

Shared with other features: the account on a device (F46); sync (F36); the API door (F39.13).

Not doing, or rejected:
- Signing in inside the practice page in a normal browser - the home site does it once for all sites. *From:* `2026-12-25-accounts`.

### F36 Online save and sync

Status: implemented

Requirements:
- **F36.1** Local IndexedDB stays the primary store; the online copy is a DSP2 progress code stored as text with a server revision, never decoded by the server. *Accept:* `tests/account-client.test.ts` "saves with the account ID and the base revision, never in the URL", "decodes the online progress". *From:* `2026-10-22-accounts` S1, R3; `2026-12-25-accounts`.
- **F36.2** "Changed" means `progress.updatedAt` differs from the mark; a draft or current-question save does not count; copy order uses the server revision, never device clocks. *Accept:* `tests/sync.test.ts` "does not trust device clocks: an older updatedAt online still counts as newer". *From:* `2026-10-22-accounts` S5, R3.
- **F36.3** After an earlier sync: same revision unchanged = nothing; same revision changed = upload; newer revision unchanged = download with no prompt; newer revision changed = prompt (adopt when copies are equal). *Accept:* `tests/sync.test.ts` "newer revision, changed: prompt". *From:* `2026-10-22-accounts` S5, A1.
- **F36.4** First sign-in on a device: empty account and no local progress = nothing; empty account with local progress = upload; account with progress and none local = download; both = prompt (adopt when equal). An account the teacher emptied takes this device's progress. *Accept:* `tests/sync.test.ts` "account with progress, progress here: prompt". *From:* `2026-10-22-accounts` S5, A2, T2.
- **F36.5** Equal copies compare the encoded progress at one shared export time; "no learning progress" means `sequence` 0 and no skills. *Accept:* `tests/sync.test.ts` "ignores the export time of a round trip". *From:* `2026-10-22-accounts` S5.
- **F36.6** After a change the page waits 5 s with no new change, then saves once; answer and Next within the wait make one save. *Accept:* `tests/sync.test.ts` "makes the answer and Next of one question one save". *From:* `2026-10-22-accounts` L2, S5.
- **F36.7** One server call runs at a time; a change during a save waits for one later save. *Accept:* `tests/sync.test.ts` "never runs two saves at once". *From:* `2026-10-22-accounts` T3.
- **F36.8** On `visibilitychange` to hidden and on `pagehide`, a waiting change is saved at once with `keepalive`. *Accept:* `tests/sync.test.ts` "flush saves a waiting change now with keepalive". *From:* `2026-10-22-accounts` S5, R5.
- **F36.9** Status is "Saving…" while a save waits or runs, "Offline: saved on this device" when the browser is offline or a request fails; the `online` event retries; practice continues offline. *Accept:* `tests/account-client.test.ts` "goes offline and retries with the waiting change when the network returns". *From:* `2026-10-22-accounts` S5, A4.
- **F36.10** *Retired (2026-12-25-accounts).* After a 401 on a save the sync stops with "This code no longer works. Ask your teacher for a new one." and local progress stays; a copy from a newer site version stops it with "Reload the page to update." *Accept:* `tests/account-client.test.ts` "stops after a 401 and keeps this device progress". *From:* `2026-10-22-accounts` S5, A5.
- **F36.11** A silent download keeps the old local backup; only a copy replaced by the student's choice becomes the backup. *Accept:* `tests/account-client.test.ts` "keeps the backup on a silent download and replaces it only on a chosen one". *From:* `2026-10-22-accounts` T3r.
- **F36.12** A sync response that arrives after a save moved the mark is discarded and asked again. *Accept:* no test found; check by hand. *From:* the code (bootstrap).
- **F36.13** Signed in, the Reset, Import and Restore backup confirmations add "You're signed in, so your online progress changes too." *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` S5.
- **F36.14** Two tabs of one signed-in student share the mark of the last online save. A tab that is not up to date decides nothing about the online copy: it opens no conflict prompt and downloads nothing. When it takes the newer progress over, it syncs as after a reload. An answer from the server counts only for the sign-in that asked for it, and a new sign-in to the same account is another one: its first sync compares the two copies. *Accept:* `tests/account-client.test.ts` "a tab that is not up to date"; `tests/accounts/account.spec.ts` "two tabs of a signed-in student share the progress, the online copy and the sign-out". *From:* `2026-12-24-two-tabs` S4.
- **F36.15** A 401 to a look or a save ends the account on the device (F46.3). A copy from a newer site version stops the sync with "Reload the page to update." *Accept:* `tests/account-client.test.ts` "hands an ended session to the page, from a look and from a save". *From:* `2026-12-25-accounts`.
- **F36.16** Every save names the account of the record. An answer for another account, or 409 `other_account`, takes the account of this page off it (F46.4). *Accept:* `tests/account-client.test.ts` "hands another account to the page, from a look and from a save"; `tests/account-state.test.ts` "does not save over the new account from a tab that still shows the old one". *From:* `2026-12-25-accounts`.
- **F36.17** Two copies that both hold no learning progress are no choice: nothing is asked. *Accept:* `tests/sync.test.ts` "newer revision, changed, nothing learned on either side: no choice to make". *From:* `2026-12-25-accounts`.
- **F36.18** "Saved online" shows only when the server has the progress that the page shows; otherwise "Saving…" while a save waits, else "Offline: saved on this device" or "Not saved online yet". *Accept:* `tests/account-state.test.ts` "\"Saved online\"". *From:* `2026-12-25-accounts`.

Flow (status: draft):

Trigger: progress changes, the page opens with a stored account, the page hides, or the browser goes online.
1. `persist()` stores locally, then `localSaved()` shows "Saving…" and requests a save if `updatedAt` changed.
2. After 5 s of quiet one `PUT /api/progress` runs with the last revision.
   - Failure: the status becomes "Offline: saved on this device"; the next change or the `online` event retries.
3. A saved answer stores the new revision and `updatedAt`; status "Saved online".
4. A 409 answer with another revision goes through the decision table, but only on a tab that has the newest progress of the device (F36.14).

States: saved → saving → saved | offline | stopped
Result: both copies agree, or the conflict prompt opens (F37).
Earlier live checks: `2026-10-22-accounts` P6 (2026-10-22: device A saved 8 s after the answer, device B got the progress).

```mermaid
flowchart TD
  A["Progress changes"] --> B["Store locally, show Saving"]
  B --> C["Wait 5 s of quiet"]
  C --> D["PUT progress with last revision"]
  D --> E{"Request result?"}
  E -->|failure| F["Offline status, retry later"]
  E -->|saved| G["Store revision, Saved online"]
  E -->|409| H["Run decision table"]
  H --> I{"Table action?"}
  I -->|prompt| J["Open conflict prompt"]
  I -->|other| K["Apply none, adopt, upload or download"]
```

Shared with other features: `Progress.updatedAt`, `makePortableProgress`, `encodeProgress`, `decodeProgress` (the progress code (F31, F32), DSP2); `replaceState` and `backup` in local storage (F29); Move progress.

Not doing, or rejected:
- Ordering by device clock - clocks can be wrong. *From:* `2026-10-22-accounts` R3.
- A save at most once per 20 s - replaced by one save per question. *From:* `2026-10-22-accounts` L2.
- Merging two histories. *From:* `2026-10-22-accounts` S5.

### F37 Two-copies conflict prompt

Status: implemented

Requirements:
- **F37.1** When both sides changed and the copies differ, "Two copies of your progress" shows "This device" and "Online copy": last practice ("Unknown" when no time), the unlocked level of each strand that has progress, skills started. *Accept:* `tests/accounts/account.spec.ts` "two devices that both practised ask which copy to keep". *From:* `2026-12-23-integrals-strand` S24; before: `2026-10-22-accounts` S5.
- **F37.2** "Use the online copy" and "Keep this device's copy"; the losing copy goes to the local backup and "Restore backup" brings it back. *Accept:* same test. *From:* `2026-10-22-accounts` S5, T3r.
- **F37.3** The prompt does not say which copy is newer. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` R6 item 15.
- **F37.4** A prompt closed with the close button stays unresolved until the next sync event; no data is lost. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` T3r.

Flow (status: draft):

Trigger: the decision table returns "prompt" (after a sync, a 409 save, or the sign-out save).
1. The sheet opens.
2. "Use the online copy" downloads and replaces local progress.
3. "Keep this device's copy" saves the device copy on the online revision.
   - Failure: the message from `signInFailureMessage` shows.

States: prompt open → resolved
Result: one copy remains; the other is in the local backup.
Earlier live checks: none found.

```mermaid
flowchart TD
  A["Decision table returns prompt"] --> B["Open conflict sheet"]
  B --> C{"Student choice?"}
  C -->|online| D["Download, replace local progress"]
  C -->|device| E["Save device copy on online revision"]
  D --> F{"Call failed?"}
  E --> F
  F -->|yes| G["Show failure message"]
  F -->|no| H["One copy remains, other in backup"]
```

Shared with other features: the `backup` key and "Restore backup" (the practice screen (F12)).

Not doing, or rejected:
- A "newer" hint - clocks are not trusted. *From:* `2026-10-22-accounts` R6 item 15.

### F38 Sign out

Status: implemented

Requirements:
- **F38.1** The account sheet has a subtle "Sign out" under "Signing out saves your progress online, then removes it from this device." *Accept:* `tests/accounts/account.spec.ts` "sign-out saves first, then clears this device and ends its session". *From:* `2026-10-22-accounts` S4, A7, R6 P2-8; `2026-12-25-accounts`.
- **F38.2** Sign out saves online, then ends the session of this device, then removes every state, backup and account record from IndexedDB, keeping only the time of the sign-out (F30.8) and the marks of F29.1. When the session cannot be ended, nothing is cleared. Practice that another tab saved after the online save is set aside (F46.7). Clearing is limited to 5 s and skipped in a temporary session. *Accept:* `tests/account-state.test.ts` "saves, ends the session, then clears the device", "sets aside what another tab saved after the online save"; `tests/storage.test.ts`. *From:* `2026-12-25-accounts`; `2026-12-24-limits-strand` S27.
- **F38.3** Without a connection: "You are still signed in. Connect to the internet, then sign out." *Accept:* `tests/accounts/account.spec.ts` "sign-out without a network clears nothing". *From:* `2026-12-25-accounts`.
- **F38.4** Practice waits while sign out runs. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` T3.
- **F38.5** A change during the sign-out save keeps the device state and shows "Your progress changed while signing out, so it's still on this device. Sign out again to finish." *Accept:* `tests/account-client.test.ts` "says that progress changed while the sign-out save was pending". *From:* `2026-10-22-accounts` T3.
- **F38.6** *Retired (2026-12-25-accounts).* When the teacher replaced the code and the device has unsaved changes, sign out refuses with an export-first message; the button becomes "Remove progress and sign out" and the next press removes the progress. *Accept:* no test (retired). *From:* `2026-10-22-accounts` T3r.
- **F38.7** A conflict during the sign-out save opens the prompt and does not clear. *Accept:* `tests/account-client.test.ts` "opens the conflict prompt when the sign-out save sees a newer copy". *From:* `2026-10-22-accounts` T3r.
- **F38.8** `/?signout=<v>` runs sign out at once and then goes to `/api/out`; when the value is not accepted, or empty, also with `quiet=1`, the page shows "Sign out?" with "Sign out" and "Stay signed in". With `quiet=1` and an accepted value it asks nothing and sets aside what it cannot save. The address is cleaned. *Accept:* `tests/accounts/account.spec.ts` "a sign-out that the home started runs at once and goes back there", "a sign-out without the value of the home waits for the button", "an address without the value of the home signs nobody out by itself". *From:* `2026-12-25-accounts`.
- **F38.9** Sign out ends the session of this device only. With an open question (F46.6) nothing is saved, and the practice stays on the device as nobody's. *Accept:* `tests/account-state.test.ts` "ends the session of a device with an open question and leaves its practice". *From:* `2026-12-25-accounts`.
- **F38.10** A save is sent only when something changed since the last one. A tab that still shows another account ends no session: it goes to the account that is signed in. *Accept:* `tests/account-state.test.ts` "sign-out, more"; `tests/accounts/account.spec.ts` "an old tab that signs out leaves the session of the next person". *From:* `2026-12-25-accounts`.
- **F38.11** Too many tries (429) and a failing service have their own texts after "You are still signed in."; when the session has ended and only clearing the device failed, the page says "You are signed out." *Accept:* `tests/accounts/account.spec.ts` "too many saves at sign-out have their own text", "says that the session has ended when only the clearing failed". *From:* `2026-12-25-accounts`.

Flow (status: draft):

Trigger: the student selects "Sign out", or the page opens with `?signout`.
1. Practice is blocked and the waiting save is cancelled.
2. One online save runs.
   - Failure: the page says that the student is still signed in and keeps everything; with `quiet=1` the copy is set aside later.
3. `POST /api/signout`.
   - Failure: the same; nothing is cleared.
4. Storage is cleared and a fresh state renders; from a link the page goes to `/api/out`.

States: signed in → signing out → signed out | blocked
Result: the device holds no record and no progress of the student.
Earlier live checks: none for this flow.

```mermaid
flowchart TD
  A["Sign out"] --> B["Block practice, cancel waiting save"]
  B --> C["One online save"]
  C --> D{"Saved?"}
  D -->|no| E["Say so, keep everything"]
  D -->|conflict| F["Open conflict prompt"]
  D -->|yes| G["End the session"]
  G -->|failed| E
  G -->|ended| H["Clear the device"]
```

Shared with other features: `leaveAccount` in local storage (F29, F46).

Not doing, or rejected:
- A red danger sign-out button with no explanation. *From:* `2026-10-22-accounts` R6 P2-8.

### F39 Online store and server API

Status: implemented

Requirements:
- **F39.1** *Retired (2026-12-25-accounts).* Three Pages Functions: `POST /api/session`, `PUT /api/progress`, `POST /api/teacher`; other methods give 405 with `Allow`. Every answer is JSON with `Cache-Control: no-store`. *Accept:* `tests/accounts/api-smoke.spec.ts` "answers unsupported methods with no-store". *From:* `2026-10-22-accounts` S1.
- **F39.2** *Retired (2026-12-25-accounts).* Session returns name, class name, class prefix, revision, online copy (or `null`) and `updatedAt` (`null` when empty). *Accept:* `tests/functions/session.test.ts` "returns the online copy and its revision". *From:* `2026-10-22-accounts` S1.
- **F39.3** *Retired (2026-12-25-accounts).* Progress takes `{ code, baseRevision, progress, updatedAt }`; it writes only when the stored revision equals `baseRevision`, then adds 1 and stores progress, `updated_at` and server `saved_at`; a stale base gives 409 with the current copy. *Accept:* `tests/functions/progress.test.ts` "returns 409 with the online copy when the base revision is stale". *From:* `2026-10-22-accounts` S1, R3.
- **F39.4** *Retired (2026-12-25-accounts).* The progress text must match `DSP2.<8 hex>.<URL-safe Base64>`; `baseRevision` (at least 0) and `updatedAt` must be safe integers; otherwise 400. A wrong-clock `updatedAt` is stored as sent. *Accept:* `tests/functions/progress.test.ts` "rejects missing or invalid fields with 400". *From:* `2026-10-22-accounts` S1.
- **F39.5** *Retired (2026-12-25-accounts).* A body over 16,384 bytes gives 413 (declared length checked before reading, bytes after); bad JSON gives 400; a database error gives 503 `unavailable`. *Accept:* `tests/functions/session.test.ts` "rejects a body over 16 KB in UTF-8 bytes with 413". *From:* `2026-10-22-accounts` S1, T1r.
- **F39.6** *Retired (2026-12-25-accounts).* The server stores only the SHA-256 hash of the normalized code. *Accept:* `tests/account-code.test.ts` "hashes known vectors with SHA-256". *From:* `2026-10-22-accounts` S2.
- **F39.7** *Retired (2026-12-25-accounts).* Failed attempts are counted per IP hash (`CF-Connecting-IP`, IPv6 by /64) per 10-minute window; at 60 failures the next request from that key, even with a correct code, gets 429 with `Retry-After`. Correct sign-ins do not count. One counter covers session, progress and teacher. *Accept:* `tests/functions/guessing.test.ts` "blocks the 61st failed sign-in from one IP until the window ends". *From:* `2026-10-22-accounts` S3, T1r.
- **F39.8** *Retired (2026-12-25-accounts).* 30 students signing in from one IP with 20 typing errors get no 429. *Accept:* `tests/functions/guessing.test.ts` "lets 30 students sign in and make 20 typing errors without a 429". *From:* `2026-10-22-accounts` S3.
- **F39.9** *Retired (2026-12-25-accounts).* Each recorded failure deletes counter rows older than the previous window. *Accept:* `tests/functions/guessing.test.ts` "starts a new count after the window ends". *From:* `2026-10-22-accounts` S3.
- **F39.10** *Retired (2026-12-25-accounts).* Schema: `classes`, `students` (`code_hash` UNIQUE, class cascade delete, revision default 0), `teacher` (one row, `id = 1`), `login_failures`; all `IF NOT EXISTS`. *Accept:* `tests/helpers/d1-sqlite.ts` loads it for every Function test. *From:* `2026-10-22-accounts` S1.
- **F39.11** Functions run only for `/api/*`. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` L1, T10b.
- **F39.12** *Retired (2026-12-25-accounts).* D1 is bound as `DB`, database `ap-calculus-practice`, output `./dist`. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` S1, T9.
- **F39.13** One Pages Function hands every `/api/*` request unchanged, with `CF-Connecting-IP`, to the entrypoint `PracticeDoor` of the service bound as `HOME`. Only production has the binding; without it the answer is 503 with a JSON error and `Cache-Control: no-store`. *Accept:* `tests/functions/api.test.ts`. *From:* `2026-12-25-accounts`.

Flow (status: draft):

Trigger: a browser calls an `/api/` address.
1. The function hands the request to the accounts service and returns its answer.
   - Failure: no binding gives 503 `unavailable`.

States: none
Result: the answer of the service.
Earlier live checks: none for this flow.

Shared with other features: sign-in (F35), sync (F36), sign out (F38), the teacher page (F40).

Not doing, or rejected:
- Accounts, sessions or a database in this repository - they belong to the home site. *From:* `2026-12-25-accounts`.

### F40 Teacher page (`/teacher`)

Status: implemented

Requirements:
- **F40.1** *Retired (2026-12-25-accounts).* `teacher.html` asks for a teacher code; it is `noindex` (meta and `X-Robots-Tag` on `/teacher` and `/teacher.html`). *Accept:* no test (retired). *From:* `2026-10-22-accounts` S6.
- **F40.2** *Retired (2026-12-25-accounts).* Messages: 400, 401, 413 "This teacher code doesn't work."; 429 "Too many attempts. Wait 10 minutes, then try again."; other "Class progress is unavailable. Try again later." *Accept:* same test. *From:* `2026-10-22-accounts` S6.
- **F40.3** *Retired (2026-12-25-accounts).* The code stays in `sessionStorage` key `teacher-code`; a stored code opens the grid at load; "Close" clears it; a rejected code is forgotten. *Accept:* no test (retired). *From:* `2026-10-22-accounts` S6.
- **F40.4** The grid has one row per student grouped by class (class headings only for all classes); fixed columns Name, Last practice, This week (F40.17), Level; then one column per skill of the chosen strand (F40.11) in catalog order under "Level n" groups; skills of families off in `public/practice-config.json` do not show. *Accept:* `tests/teacher-grid.test.ts` "uses catalog order and leaves disabled families out", "shows the columns, level groups, levels and cells of the strand". *From:* `2026-12-23-integrals-strand` S25; before: `2026-10-22-accounts` S6, G6.
- **F40.5** A cell shows mastery percent in a band (below 0.6, below 0.8, below 0.85, else); a skill not started (no `lastSeen`, not basic-passed) is blank. *Accept:* `tests/teacher-grid.test.ts` "reads mastery, percent, and band for each started skill". *From:* `2026-10-22-accounts` S6.
- **F40.6** Row states: no online copy shows blank cells; a copy from a newer site version shows "Reload the page to update"; a damaged copy shows "Can't read", per row. *Accept:* `tests/teacher-grid.test.ts` "marks empty, unreadable, and newer rows without stopping the grid". *From:* `2026-10-22-accounts` S6.
- **F40.7** Class filter; sort by name (default) or last practice (newest first, no time last); student count (each student once), loaded time, "Refresh", "Sign out". *Accept:* `tests/teacher-grid.test.ts` "sorts by name by default and by newest practice on request". *From:* `2026-10-22-accounts` S6, G5.
- **F40.8** Names are HTML-escaped; a numeric D1 `id` is accepted. *Accept:* `tests/teacher-grid.test.ts` "escapes student and class names". *From:* `2026-10-22-accounts` T4.
- **F40.9** The name column stays in view on horizontal scroll, the Name header stays above other headers, the selects are 44 px tall in WebKit; the page changes no data. *Accept:* `tests/accounts/teacher.spec.ts` "shows the classes and the grid, with a student of two classes in both" (heights and width; the fixed column is checked by hand). *From:* `2026-10-22-accounts` S6, A8, R6 P2-4, P2-5.
- **F40.10** *Retired (2026-12-25-accounts).* `POST /api/teacher` returns every class (by prefix) and every student (by class prefix, then name) with id, prefix, name, revision, progress, `updatedAt`, `savedAt`; one teacher code opens all classes. The teacher code has 16 characters, shown in groups of four. *Accept:* `tests/functions/teacher.test.ts` "orders classes by prefix and students by class prefix, then name". *From:* `2026-10-22-accounts` G5, G7, S2.
- **F40.11** A "Topic" selector (Limits, Derivatives, Integrals) beside the class filter chooses the strand of the grid; the choice lasts for the tab. The Level column and the skill columns are those of the chosen strand. The first choice is Derivatives. *Accept:* `tests/accounts/teacher.spec.ts` "shows the skills of Limits, also for a student whose page is older". *From:* `2026-12-23-integrals-strand` S25; `2026-12-24-limits-strand` S22.
- **F40.12** The page is `noindex` and reads `GET /api/teacher`. Somebody who is not signed in goes to `/api/start?to=teacher`; a student reads "This page is for teachers." *Accept:* `tests/accounts/teacher.spec.ts` "somebody who is not signed in goes to the home", "a student reads that the page is for teachers", "goes to the home when the session has ended meanwhile". *From:* `2026-12-25-accounts`.
- **F40.13** A student of two classes is in both class groups and counts once; a student with no class is under "No class". *Accept:* `tests/teacher-grid.test.ts` "shows a student of two classes in both, and once when one class is chosen", "lists a class that only a student names, and a student without a class". *From:* `2026-12-25-accounts`.
- **F40.14** Beside a student whom this account may give a new slip, "New code" links to the home site's page for that person. *Accept:* `tests/teacher-grid.test.ts` "links to a new slip only for a student that the teacher may give one". *From:* `2026-12-25-accounts`.
- **F40.15** Without a connection: "No connection. Try again." with "Try again"; what was loaded stays. "Sign out" goes to `/?signout=` (F38.8). *Accept:* `tests/accounts/teacher.spec.ts` "offers to try again without a connection, and signs out through the practice page". *From:* `2026-12-25-accounts`.
- **F40.16** A page that is left keeps nothing of a class; one that the browser shows again from its cache asks the service again. *Accept:* `tests/accounts/teacher.spec.ts` "shows nothing of the class in a page that was left and comes back". *From:* `2026-12-25-accounts`.
- **F40.17** "This week" shows "N solved" and "N check-ins" of the week that runs in Singapore, or "—" for a student who has solved nothing in it. A teacher sees the own classes, the owner all. *Accept:* `tests/teacher-grid.test.ts` "shows what each student has solved this week, and the days with a check-in". *From:* 2026-12-26-practice-motivation.

Flow (status: draft):

Trigger: the teacher opens `/teacher`.
1. The page calls `/api/teacher`, then loads `practice-config.json`.
   - Failure: 401 goes to the home site; 403 shows "This page is for teachers."; anything else shows its message and "Try again".
2. The grid renders; filter and sort re-render with no request.
3. "Refresh" repeats the request; "Sign out" goes to the practice page to sign out.

States: loading → grid | forbidden | error
Result: the teacher sees the class grid.
Earlier live checks: none for this flow.

```mermaid
flowchart TD
  A["Open /teacher"] --> B["Call teacher API"]
  B -->|401| C["Go to the home site"]
  B -->|403| D["For teachers only"]
  B -->|no answer| E["Message and Try again"]
  B -->|ok| F["Render grid"]
```

Shared with other features: `validateConfig` in the skill catalogue (F1); the design rules (F23) tokens.

Not doing, or rejected:
- A one-row summary per student. *From:* `2026-10-22-accounts` G6.
- Several teachers. *Retired (2026-12-25-accounts): every teacher account sees its classes.* *From:* `2026-10-22-accounts` G7.
- Editing students on the page. *From:* `2026-10-22-accounts` A8.

### F41 Teacher script (`npm run accounts`)

Status: retired (2026-12-25-accounts)

Requirements:
- **F41.1** Commands `create-class`, `add-students`, `reissue`, `delete-student`, `delete-class`, `teacher-code`, `report`, `list`; options `--local` (local D1; default remote) and `--out <dir>`. *Accept:* `tests/accounts-script.test.ts` "builds class, reissue, delete, and teacher-code statements". *From:* `2026-10-22-accounts` S7, G1.
- **F41.2** `add-students` reads one name per line (trims; skips blanks; refuses duplicates ignoring case and an empty file; refuses a name already in the class), makes one code per student, writes a print sheet (name, class, formatted code, "Keep this slip. You need the code to sign in on a new device.", link, QR) and a CSV, and only then writes names and code hashes to D1. *Accept:* `tests/accounts-script.test.ts` "refuses duplicate names". *From:* `2026-10-22-accounts` S7, G3, A9.
- **F41.3** The slip link is `https://ap-calculus-practice.pages.dev/#login=<formatted code>`. *Accept:* `tests/accounts-script.test.ts` "builds the sign-in link from the formatted code". *From:* `2026-10-22-accounts` S4, S7.
- **F41.4** `reissue` gives a new code, keeps student id and progress, writes the new slip before the update, and refuses zero or several matches. *Accept:* `tests/accounts-script.test.ts` "builds class, reissue, delete, and teacher-code statements". *From:* `2026-10-22-accounts` A5.
- **F41.5** `delete-student` and `delete-class` delete only after the teacher types `DELETE`. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` A5.
- **F41.6** `teacher-code` replaces the stored hash and prints the new code once; the old code stops. *Accept:* same SQL test as above. *From:* `2026-10-22-accounts` S7, G7.
- **F41.7** `report [PREFIX]` writes one self-contained HTML file with one teacher grid for each strand that has progress in the class (inline styles, no external requests, A4 landscape print) as `report-<date>.html`. In print every skill column fits the width of the page, and each later strand starts on a new page. *Accept:* `tests/accounts-script.test.ts` "inlines the styles and makes no external requests", "prints one grid for each strand with progress in the class". *From:* `2026-12-23-integrals-strand` S26; before: `2026-10-22-accounts` G5, S7.
- **F41.8** Default output is `~/Documents/20_Study/AP Calculus/accounts-private/`; the script refuses a folder inside any worktree of this repository (symlinks resolved), uses mode 700 for the folder and 600 for files, and never overwrites a file. *Accept:* `tests/accounts-script.test.ts` "lists every checkout of the repository, not only this one". *From:* `2026-10-22-accounts` S7, T5.
- **F41.9** Names reach wrangler only in a private temporary SQL file; read queries carry no names; `WRANGLER_WRITE_LOGS` is `false`; SQL values escape single quotes; a prefix outside 2-8 letters is refused before any SQL. *Accept:* `tests/accounts-script.test.ts` "adds students with escaped names". *From:* `2026-10-22-accounts` T5.

Flow (status: draft):

Trigger: the teacher runs `npm run accounts -- <command>` after `npx wrangler login`.
1. Parse arguments; read class and students through `wrangler d1 execute --json`.
   - Failure: "accounts: wrangler d1 execute failed" with a login hint; exit code 1.
2. Write private files, then run the SQL file.
   - Failure: files are removed if writing fails; D1 stays unchanged.
3. Print the written paths.

States: none
Result: classes and students in D1; slips, CSV and reports in the private folder.
Earlier live checks: `2026-10-22-accounts` P6, T5 (2026-10-22; live create, add, delete-class, teacher-code on a temporary class). P7 (first real class) is open; unsure whether done.

Shared with other features: login codes (F35), the teacher page (F40), the design rules (F23), the teacher page (F40), `public/practice-config.json`.

Not doing, or rejected:
- Names only on the laptop - the owner chose names on the server. *From:* `2026-10-22-accounts` G3.
- Automatic deletion of old data. *From:* `2026-10-22-accounts` A5.

### F42 Class set-up double-click script

Status: retired (2026-12-25-accounts)

Requirements:
- **F42.1** `scripts/new-class.command` lists classes, asks for a prefix (2-8 letters, upper-cased, re-asks) and a class name (skipped for an existing class; empty name uses the prefix). *Accept:* no test found; check by hand (T11 records a local run). *From:* `2026-10-22-accounts` T11.
- **F42.2** It takes a dragged names file, or opens a new `names-<prefix>.txt` in TextEdit on an empty answer; a missing or empty file stops it. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` T11.
- **F42.3** It runs `add-students` and opens the slip page for printing, except when `ACCOUNTS_OUT` is set. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` T11.
- **F42.4** When the remote database is unreachable it offers `npx wrangler login`. `ACCOUNTS_LOCAL=1` uses the local database. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` T11.

Flow (status: draft):

Trigger: the teacher double-clicks the file.
1. List classes.
   - Failure: the teacher may log in; declining ends the window.
2. Ask prefix and name; create the class if new.
3. Get the names file; run `add-students`; open the slips.

States: none
Result: slips and a code CSV in the private folder; the slip page opens.
Earlier live checks: `2026-10-22-accounts` T11 (local run, 2026-10-22).

```mermaid
flowchart TD
  A["Teacher double-clicks file"] --> B["List classes"]
  B --> C{"Database reachable?"}
  C -->|no| D["Offer wrangler login"]
  D -->|declined| E["Window ends"]
  D -->|accepted| B
  C -->|yes| F["Ask prefix and name"]
  F --> G{"Class exists?"}
  G -->|no| H["Create class"]
  G -->|yes| I["Skip create"]
  H --> J{"Names file dragged?"}
  I --> J
  J -->|no| K["Open new names file"]
  J -->|yes| L["Run add-students"]
  K --> L
  L --> M["Open slip page"]
```

Shared with other features: calls F41.

Not doing, or rejected: none found.

### F43 Local D1 and account end-to-end setup

Status: retired (2026-12-25-accounts)

Requirements:
- **F43.1** `npm run db:local` runs the migration with `wrangler d1 execute --file` (not `migrations apply`, which waits for a confirmation), then loads a seed: class `TEST`, two test students, a test teacher code (invented values). *Accept:* `tests/accounts/api-smoke.spec.ts` "signs in with a seed code". *From:* `2026-10-22-accounts` T1b.
- **F43.2** `npm run test:e2e:accounts` builds, runs `db:local`, starts `wrangler pages dev dist` on `127.0.0.1:8788`, and runs `tests/accounts/` in Chromium and WebKit with one worker. *Accept:* the run itself. *From:* `2026-10-22-accounts` T1b.
- **F43.3** `npm run dev` forwards `/api` to `http://127.0.0.1:8788`. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` T1b.
- **F43.4** Function unit tests call the handlers directly with a D1 adapter over `node:sqlite`. *Accept:* `tests/helpers/d1-sqlite.ts`. *From:* `2026-10-22-accounts` R4.

Flow (status: draft):

Trigger: a developer runs `npm run db:local` or `npm run test:e2e:accounts`.
1. Create the local tables and seed rows.
   - Failure: "[db:local]" message, exit code 1.

States: none
Result: a local D1 with the seed class.
Earlier live checks: `2026-10-22-accounts` T1b (2026-10-22, 8 API tests).

Shared with other features: `vite.config.ts` (three page inputs including `teacher.html`), `tests/helpers/account-seed.ts`.

Not doing, or rejected:
- `@cloudflare/vitest-plugin` - a `node:sqlite` adapter, no new dependency. *From:* `2026-10-22-accounts` R4.

### F44 Roadmap page and the interactive charts

Status: implemented

Requirements:
- **F44.1** A static English page "Roadmaps" (`/roadmap.html`) with the site header, a link back to practice, and three sections that `#limits`, `#derivatives` and `#integrals` open. *Accept:* `tests/roadmap.spec.ts` "the three anchors open their sections". *From:* `2026-12-18-practice-strands` S2.
- **F44.2** Each section draws one chart as a flowchart with a loop: a start; the yes-or-no decisions one under the other; beside each decision the one step that its "yes" leads to; the last "no" leads to the last step; from every step a line goes back to the start; the end is where the first decision says yes. The limits chart has a second end, "the limit is ±∞". One exception: the decision "Can a factor go into d(□)?" has its "no" beside it (the quiet stop box) and its "yes" below. A decision, a step and an end have different shapes, and every decision shows the words "yes" and "no" on its two lines. *Accept:* `tests/roadmap-layout.test.ts`; `tests/roadmap.spec.ts` "each section shows every node of its chart, its formulas, its examples and its side list". *From:* `2026-12-18-practice-strands` S2 (G15, G17, G18).
- **F44.3** Under its words, every box except the loop box shows a formula that has the look the box is about. In the rules, the first piece (u, or A) and the second piece (v, or B) have one colour each, and the same pieces have the same colours in the examples. *Accept:* `tests/roadmap-walks.test.ts` "every box of a chart is reached by an example, and every box has its algebra". *From:* `2026-12-18-practice-strands` S2 (G28).
- **F44.4** Above each chart is a row of worked examples: 4 for limits, 5 for derivatives, 5 for integrals; one is always open. The stage (beside the chart; in one column at the bottom of the window, over the chart) shows its expression with the piece in question marked, and the question of the box that the example stands on. The student answers Yes or No. The right answer moves the example on, and its reason stays in view above the next question or step; a wrong answer shows the reason and stays. After a step, one button goes on: to the next question, or back to the top with what is left. "Round N" counts the trips round the loop. The last step offers Again and Next example. Back goes back one step. *Accept:* `tests/roadmap.spec.ts` "the right answers take the … example … to its end"; "a wrong answer gives the reason and keeps the example where it is"; "a right Yes keeps its reason in view above the step that it leads to". *From:* `2026-12-18-practice-strands` S2 (G28, G29).
- **F44.5** Play goes through the rest of the example by itself. A pointer, a key that scrolls, a button of the stage, scrolling, or leaving the page stops it. *Accept:* `tests/roadmap.spec.ts` "Play goes through the example by itself, and anything else stops it". *From:* `2026-12-18-practice-strands` S2.
- **F44.6** Choosing a box (click, tap, Enter or Space) opens an example at a step that stands on this box: the open example when it has one, otherwise the first that has, and then the stage says that the example is new. The start box starts the example again; the loop box shows the moment the example goes back to the top. Every box can take keyboard focus in the order of the loop. *Accept:* `tests/roadmap.spec.ts` "choosing a box opens an example that stands on it"; "Tab goes through the boxes in loop order, and Enter and Space choose one". *From:* `2026-12-18-practice-strands` S2.
- **F44.7** The notes button shows the full words, the note and the finished examples of the current box. *Accept:* `tests/roadmap.spec.ts` "the notes give the full words, the note and the finished examples of the box". *From:* `2026-12-18-practice-strands` S2.
- **F44.8** When the example moves on, the piece travels along the lines, and the line behind it takes the accent colour. Parts of the expression that stay move to their new place; a part that is used twice leaves from one place to both. The expression changes with the answer, not after the trip; a new action ends the motion at once in the final state. With reduced motion nothing moves. *Accept:* `tests/roadmap.spec.ts` "the piece travels, and nothing is left behind; with reduced motion nothing travels". *From:* `2026-12-18-practice-strands` S2.
- **F44.9** The current box is never left under the stage: also when a chart is opened by its link, on a slow connection, in the dialog, after Notes, and for a box that gets the keyboard focus. At 390 px and at 320 px the whole chart fits the width and the page does not scroll sideways. *Accept:* `tests/roadmap.spec.ts` "at … px nothing scrolls sideways and the current box is never under the stage"; "at … px a chart that is opened by its link shows the first question and its box"; "on a phone the keyboard focus is never on a box under the stage". *From:* `2026-12-18-practice-strands` S2.
- **F44.10** The chart is real text: a screen reader reads each chart as an ordered list (the start, then each decision with its yes step and its no step, then back to the start). The reason and the next question are read out when they change; the current box is marked as the current step. *Accept:* `tests/roadmap.spec.ts` "a decision describes its yes and no targets to keyboard users". *From:* `2026-12-18-practice-strands` S2.
- **F44.11** Under the chart is its side list, "Handle these first, then enter the loop": what you see, and what to do. *Accept:* `tests/roadmap.spec.ts` "each section shows every node …". *From:* `2026-12-18-practice-strands` S2.
- **F44.12** The page loads no third-party diagram library; formulas use the renderer that the site already has. *Accept:* `rg -n "mermaid" package.json src` finds nothing. *From:* `2026-12-18-practice-strands` S2.
- **F44.13** The structure, the words and the notes of the charts are data that a script makes from that task's folder. The formulas of the boxes and the 14 examples (127 steps) are written for the site. A decision has a yes and a no target, every box is reached from the start, every step leads back, a chart has at most 6 decisions (limits 3, derivatives 5, integrals 5), and every line of an example has the same numeric value as the example as given. *Accept:* `tests/roadmap-data.test.ts`; `tests/roadmap-walks.test.ts`. *From:* `2026-12-18-practice-strands` S4.

Flow (status: verified 2026-12-23, production build and preview in WebKit, Chromium and Firefox; iPhone check by the owner):

Trigger: the student opens the page, a "Roadmap" link of the welcome card, or the Roadmap button of a question.
1. The first example of the chart stands on the first question.
2. The student answers Yes or No.
   - Failure: a wrong answer shows "Look again." and the reason; the example stays.
3. The example goes to the next question or to a step, and the expression changes.
4. After a step, the button takes what is left back to the top (step 2), or the example ends.
5. At the end: Again, or Next example.

States: question ⇄ step → end; playing or resting
Result: the student has seen every piece of the expression reach a table formula (or the value of the limit).

Shared with other features: the welcome card and the dialog (F12), the dialog rules and the tokens (F23), the help page (F21).

Not doing, or rejected:
- A classification tree with up to six branches at one decision - the owner wants small yes-or-no decisions in a loop. *From:* `2026-12-18-practice-strands` G15.
- A diagram library (Mermaid) - 2.6 MB, fixed colours, no focus order. *From:* `2026-12-18-practice-strands` S2.
- Codex's guided walk without an expression (`exp/astra-roadmap`) - replaced by the worked examples. *From:* `2026-12-18-practice-strands` G29.

### F45 Release script (`npm run release`)

Status: implemented

Requirements:
- **F45.1** `npm run release` only checks. It prints each check with its result and exits 0 only when all pass; otherwise it names every reason and exits 1. It changes nothing except that it runs `git fetch`. An unknown option is refused. *Accept:* `tests/release.test.ts` "names every reason at once, and at most 10 files", "does not write the index", "deploys with no option except --deploy". *From:* `2026-12-24-maintenance` S1.
- **F45.2** It refuses when the branch is not `main`, when the tree has a changed or an untracked file, when `main` and `origin/main` differ after the fetch (it says how many commits each has alone), and when an installed package does not have the version of `package-lock.json`. *Accept:* `tests/release.test.ts` "repository checks", "package check". *From:* `2026-12-24-maintenance` S2.
- **F45.3** The tests on GitHub decide. The script takes the newest ancestor of HEAD, HEAD included, that has a `push` run of `check.yml`. Every such run of this commit must be finished with success, and every file that differs between this commit and HEAD must be a file that cannot enter the build or the server functions: a file in `docs/`, or a Markdown file in the root. Everything else refuses: no run, a run that is still going, a failed or cancelled run, any other file. *Accept:* `tests/release.test.ts` "tests on GitHub", "facts of a temporary repository", "sources of the build". *From:* `2026-12-24-maintenance` S3.
- **F45.4** `npm run release -- --deploy` runs the same checks, then builds in a temporary folder that holds only the files of the checked commit, without the documents, checks that HEAD, the tree and the installed packages are still the same, and deploys `dist` to the branch `main` with the commit of HEAD. A step that fails stops the steps after it. *Accept:* `tests/release.test.ts` "deployment". *From:* `2026-12-24-maintenance` S4.
- **F45.5** After the deployment it waits, at most 5 minutes, until `/`, `/help`, `/roadmap` and `/teacher` have the bytes of the build. Then `/api/me` without a cookie must answer 401 `no_session` (at most 3 tries); the check without `--deploy` asks the live site nothing. Then it prints the version, the commit and the name of the main bundle. When they do not match in time it names the pages, says that the live site can have changed and how to go back, and exits 1. *Accept:* `tests/release.test.ts` "passes when a live page becomes equal at the third try", "times out with the names of the pages and the way back", "fails when the accounts service does not answer behind the site". *From:* `2026-12-24-maintenance` S5; `2026-12-25-accounts`.

Flow (status: draft):

Trigger: the lead runs `npm run release` in the folder that has `main`; with `--deploy` only after the owner's yes.
1. Read the branch, the tree, `origin/main`, the installed packages and the runs on GitHub; print one line for each check.
   - Failure: a line with ✗ and its reason; "Refused. Nothing was deployed."; exit code 1.
2. Without `--deploy`: "All checks passed. Nothing was deployed." and the command that deploys.
3. With `--deploy`: build, check again, deploy.
   - Failure before the deployment: "Stopped. Nothing was deployed."; exit code 1.
4. Compare the live pages with the build every 5 seconds.
   - Failure: the pages that differ and the way back in the Cloudflare dashboard; exit code 1. The script does not roll back by itself.

States: refused; checked; deployed and equal; deployed and not equal
Result: production has the build of a commit whose sources passed the tests.
Earlier live checks: `2026-12-24-maintenance` V4 (2026-12-24): steps 1 and 2 on `main` and on the history of 1.6.0, and the comparison of step 4 with the live site. `2026-12-24-two-tabs` T10 (2026-12-24): the whole flow, the release of 1.6.1.

Shared with other features: the tests of `check.yml` (F10).

Not doing, or rejected:
- A green run on the deployed commit itself - a release ends with documents-only commits that skip the tests. *From:* `2026-12-24-maintenance`, `docs/research/release.md`.
- Files under `tests/` and `scripts/` after the tested commit - the owner permits documents only. *From:* `2026-12-24-maintenance` G2.
- An automatic rollback, and a deployment from GitHub on a tag. *From:* `2026-12-24-maintenance`, `docs/research/release.md`.

### F46 The account on a device (start, first sign-in, copies set aside)

Status: implemented

Requirements:
- **F46.1** The device keeps of an account its ID, name, username, classes, the sync mark, and whether the question of F46.6 is open, under the key `user`; no password, key or code. *Accept:* `tests/account-state.test.ts` "keeps what an account needs, and no password or key". *From:* `2026-12-25-accounts`.
- **F46.2** At the start and when the page comes to the front: no record and no cookie `signed-in` gives no request; otherwise the page asks `/api/me`. Without an answer it goes on with the device copy and asks again on `online`. *Accept:* `tests/account-state.test.ts` "the start of the page". *From:* `2026-12-25-accounts`.
- **F46.3** A record without the cookie (also without a network), or a 401, is an ended session: the copy of the account leaves the page before anything of it shows, and "You were signed out." offers "Sign in again" and "Practice without an account". *Accept:* `tests/account-state.test.ts` "a session that has ended"; `tests/accounts/account.spec.ts` "says when the session has ended, and keeps unsaved practice for the return". *From:* `2026-12-25-accounts`.
- **F46.4** Another account: the copy of the old one leaves the page first, then the first sign-in of the new one runs. *Accept:* `tests/account-state.test.ts` "another account"; `tests/accounts/account.spec.ts` "another account takes the place of the first". *From:* `2026-12-25-accounts`.
- **F46.5** First sign-in: a copy set aside for this account comes first; then practice that belongs to nobody opens the question (practice means at least one answered question, also one that another window has just saved); with no practice the online copy is loaded. *Accept:* `tests/account-state.test.ts` "a copy that was set aside". *From:* `2026-12-25-accounts`.
- **F46.6** "Is this practice yours?": while it is open nothing is saved online or loaded, in no tab, also after a reload; it cannot be closed. "Yes, save it to my account" merges by F36.4 or F37; "No" makes it the backup of the device until the account leaves, which the dialog says, and takes the online copy, or an empty one. *Accept:* `tests/accounts/account.spec.ts` "asks once whether the practice is yours, in every tab and after a reload", "No keeps the practice as the backup of this device". *From:* `2026-12-25-accounts`.
- **F46.7** A copy that is not online when it leaves the page is set aside as `aside:<account id>` with its mark and time, without a name, one for each account, for 180 days (it is removed by age only when the time of the server, from the `Date` header of an answer, agrees with the clock of the device); somebody else's sign-out does not touch it. It is compared with the online copy by its own mark at the next sign-in to the account. *Accept:* `tests/account-state.test.ts` "a copy that was set aside"; `tests/storage.test.ts`. *From:* `2026-12-25-accounts`.
- **F46.8** A copy that the student chooses against before the sign-in is complete is kept as `kept:<account id>`: offered only to that account (F33.3), not overwritten by "No", removed when the account leaves. *Accept:* `tests/account-state.test.ts` "a copy that the student chose against", "a kept copy of a sign-in that never finished". *From:* `2026-12-25-accounts`.
- **F46.9** A tab whose session another tab saw end says "You were signed out." too; after a sign-out it says nothing. *Accept:* `tests/account-state.test.ts` "a second tab whose session has ended"; `tests/accounts/account.spec.ts` "a second tab says that the session has ended too". *From:* `2026-12-25-accounts`.
- **F46.10** When the browser stores nothing, practice that is not online stays in the memory of the open page for the same account, and "You were signed out." offers "Export that practice". When the account cannot be cleared from the store (full or refused), the store stays as it is and the page goes on as a temporary session with an empty state, and says why. *Accept:* `tests/account-state.test.ts` "storage that was refused, then an ended session"; `tests/accounts/account.spec.ts` "opens practice when the store is too full to set unsaved practice aside". *From:* `2026-12-25-accounts`.
- **F46.11** An answer to a request from before the last sign-in of this page changes nothing, and neither does an answer about a sign-in that another tab has replaced. *Accept:* `tests/account-state.test.ts` "late answers". *From:* `2026-12-25-accounts`.

Flow (status: draft):

Trigger: the page opens or comes to the front.
1. The page looks at the record and the cookie (F46.2 to F46.4).
2. On a first sign-in it takes a copy set aside, then asks about practice on the device, then loads the online copy (F46.5 to F46.7).

States: no account → first sign-in → (question) → signed in → ended | signed out
Result: the page shows the progress of one person only.
Earlier live checks: none for this flow.

```mermaid
flowchart TD
  A["Page opens"] --> B{"Record or cookie?"}
  B -->|neither| C["Practice without account"]
  B -->|record, no cookie| D["Ended: copy leaves the page"]
  B -->|cookie| E["Ask who is signed in"]
  E -->|401| D
  E -->|other ID| F["Old copy leaves, first sign-in"]
  E -->|same ID| G["Sync (F36)"]
  E -->|no answer| H["Go on with the device copy"]
```

Shared with other features: local storage (F29); sync (F36, F37); sign out (F38).

Not doing, or rejected:
- A second progress on one device for a second account - one device shows one person at a time. *From:* `2026-12-25-accounts`.

### F47 Daily reminder and the Home Screen icon

Status: implemented

Requirements:
- **F47.1** A signed-in student turns the reminder on and off with the switch "Daily reminder" in the account window or in the screen of the check-in (F49.4). The site never asks by itself: the phone's question comes only after a tap on the switch. *Accept:* `tests/accounts/reminder.spec.ts` "on after the phone's question, another time, off; the time stays". *From:* `2026-12-26-practice-motivation`.
- **F47.2** The time is a half hour from 7:00 AM to 9:30 PM by the clock of the phone; 8:00 PM at first. Each device has its own switch and gets at most one reminder a day, also after signing out and in again on that day. The time that was chosen last stays with the account. *Accept:* `tests/reminder.test.ts` "half hours from 7:00 AM to 9:30 PM"; the service's own tests. *From:* the same.
- **F47.3** When the phone does not allow notifications, the line "Allow notifications in your phone's settings" (on a computer: browser's) stands beside the resting switch, until the settings change. *Accept:* `tests/accounts/reminder.spec.ts` "no to the phone's question". *From:* the same.
- **F47.4** On an iPhone or iPad outside the Home Screen icon the switch opens "Add the icon first" with three steps and asks nothing. A browser that cannot get a notification has no such row. *Accept:* the same file, "in Safari the switch shows how to add the icon, and asks nothing"; `tests/reminder.test.ts` "what the row shows". *From:* the same.
- **F47.5** The switch shows "on" only when the service has an address, the phone allows notifications and the browser still has its address. A change that did not get through goes back and says why. *Accept:* the same file, "a switch that did not get through goes back and says why". *From:* the same.
- **F47.6** The address leaves the service when the reminder is turned off and when the sign-in ends in any way; no other person ever sees it. *Accept:* the service's own tests; `tests/accounts/reminder.spec.ts` "another account in the same browser finds it off". *From:* the same.
- **F47.7** The page has a manifest and icons, named "AP Calculus" on the Home Screen, and opens from the icon without the bars of the browser. *Accept:* the same file, "the page has an icon and a manifest that a phone accepts". *From:* the same.
- **F47.8** The service worker shows a reminder and opens practice from it. It has no fetch handler and no cache. *Accept:* `tests/sw.test.ts`. *From:* the same.
- **F47.9** A day with a check-in brings no reminder. The text says which day the check-in would be ("5 questions make it day 13."), and "Time for today's 5 questions." when no run goes on. After 5 reminders without practice they pause; the next check-in brings them back. *Accept:* the service's own tests. *From:* the same.
- **F47.10** When the push service has ended the address, or the browser has lost it, the page asks for a new one when it starts, without a question to the student. *Accept:* `tests/accounts/reminder.spec.ts` "a phone that has lost its address, or whose address has ended, gets a new one when the page starts". *From:* the same.

Shared with other features: the check-in (F49); the account window (F35.15); sign out (F38).

Not doing, or rejected:
- A reminder without an account, and by e-mail, text message or calendar file. *From:* the same.

### F48 Sound of a correct answer

Status: implemented

Requirements:
- **F48.1** Each correct answer plays one sound, one step higher than the last one; five sounds go round and seem to rise without end. A corrected answer and one after a hint sound, too. A wrong answer is silent and does not lower the scale. *Accept:* `tests/sound.test.ts`; `tests/flow.spec.ts` "each correct answer sounds one step higher, a wrong one is silent, and ten in a row sounds twice". *From:* 2026-12-26-practice-motivation.
- **F48.2** When the streak reaches 10 the step plays twice, at 20 three times, at 30 four times, and at 40 and each ten after it five times. *Accept:* `tests/sound.test.ts` "plays the step again at each ten in a row, at most five times". *From:* the same task.
- **F48.3** The sound is on at first. The speaker at the top right of the card turns it off and on; the device keeps the choice in local storage `apcalc.soundOff`, outside the progress. The answer keeps the focus. *Accept:* the same browser test; `tests/sound.test.ts`. *From:* the same task.
- **F48.4** On an iPhone the sound obeys the mute switch and leaves other audio playing (audio session "ambient"). *Accept:* by hand on the owner's iPhone. *From:* the same task.
- **F48.5** An Android phone gives a tap of 12 ms for each play, only while the sound is on. *Accept:* `tests/sound.test.ts` "gives one short tap for each play" (the pattern); by hand on a phone. *From:* the same task.
- **F48.6** A sound that cannot load or start never stops the page; one that would come more than 0.4 s late does not play. Nothing sounds while the page is hidden. *Accept:* no test found; check by hand. *From:* the same task.

Flow (status: draft):

Trigger: a verdict "correct" that was saved.
1. The step goes up by one. With the sound off, nothing else happens.
2. The sound starts together with the green box and the count.

Result: one to five plays of one step.
Earlier live checks: none

Not doing, or rejected: another sound or an ornament at 10 in a row; a scale that stops at a top; a sound for a wrong answer. *From:* the same task.

### F49 Check-in: five a day, days in a row, the curve

Status: implemented

Requirements:
- **F49.1** Five solved questions (F28.2) on one local day of the device are the check-in of that day. *Accept:* `tests/streak.test.ts` "the fifth solved question of a day is the check-in; wrong ones and skips are none". *From:* 2026-12-26-practice-motivation.
- **F49.2** Five segments above the question fill one by one; the new one fills with the correct answer. After the fifth they are a plain line for the rest of the day. *Accept:* `tests/accounts/motivation.spec.ts` "the fifth right answer of the day is the check-in, once". *From:* the same.
- **F49.3** The run counts days with a check-in. Each week, Monday to Sunday, may have two days without one; the third starts the run again. Only days after the first check-in of the run count as missed. The run stands until the third missed day is over. *Accept:* `tests/streak.test.ts`, "lets two days of a week go, together or apart, and not three", "counts each week for itself", "does not count the days before the first check-in of a run", "shows the run until the third missed day is over, and says until when". *From:* the same.
- **F49.4** After the check-in the screen comes once, 0.7 s after the answer instead of the countdown: the big number of days, the curve, for a signed-in student the row "Daily reminder" (F47), and "Keep going". "Day N" at the top right of the card opens the same screen at any time; at 0 it is not there. *Accept:* `tests/accounts/motivation.spec.ts` "the fifth right answer of the day is the check-in, once", "the row of the reminder is in the check-in, too". *From:* the same.
- **F49.5** The curve shows the last 14 days, from the first one with practice. It rises with every solved question; a day without practice is flat, and the latest one in the run has the words "rest day" and f′ = 0 where they fit. *Accept:* `tests/curve.test.ts`; `tests/motivation.test.ts` "starts with the first day of practice, at most 14 days". *From:* the same.
- **F49.6** After a new start the number begins at 1, and the small line says "Longest 23 · 41 days in all". No text says that something was lost or broken. *Accept:* `tests/motivation.test.ts` "after a new start it says the longest run and all days, and never that something broke". *From:* the same.
- **F49.7** A copy from before 1.10.0 gets its check-ins from the days that it has kept, from 5 questions on. *Accept:* `tests/streak.test.ts` "takes the days that an older copy has kept, from 5 questions on", "a copy from before the check-ins gets them from its days, also in the middle of a page". *From:* the same.
- **F49.8** Without an account all of this stays on the device and moves with Move progress. *Accept:* `tests/accounts/motivation.spec.ts` "without an account there is a check-in, but no leaderboard and no reminder"; `tests/compact-progress.test.ts`. *From:* the same.
- **F49.9** With `prefers-reduced-motion: reduce` nothing moves or grows: the screen shows its last state at once. *Accept:* `tests/accounts/motivation.spec.ts` "with less motion nothing moves". *From:* the same.

Flow (status: draft):

Trigger: a correct answer that is the fifth solved question of the day.
1. The fifth segment fills, and the sound of the answer plays.
2. After 0.7 s the next question is ready, and the screen lies over it; the sound of the check-in plays. "Keep going" does nothing for the first 1.1 s (0.4 s with reduced motion), so that a tap meant for the answer does not close it.
3. "Keep going" uncovers the question.

Result: "Day N" in the card; the day and the run go online with the progress (F36).
Earlier live checks: none

Not doing, or rejected: a word like "broken" or "lost"; buying back a day; a check-in by opening the page only. *From:* the same.

### F50 Keep practicing

Status: implemented

Requirements:
- **F50.1** The button "Keep practicing" on the "All caught up" card starts a session that goes on when nothing is new or due: the learned skills take turns, the one not seen the longest first, with new numbers; Mixed when it is open. New and due work still comes first. *Accept:* `tests/streak.test.ts` "goes on only when the student asks for it, and takes the learned skills in turn"; `tests/accounts/motivation.spec.ts` "when nothing is new or due, Keep practicing goes on with learned skills". *From:* 2026-12-26-practice-motivation.
- **F50.2** Such an answer, when it is typed, changes the estimate of the skill, the streak, the day and the week. It does not change the review date. *Accept:* `tests/streak.test.ts` "changes what the student knows and the counts, not the review dates". *From:* the same.
- **F50.3** A skip gives the same skill again with other numbers. *Accept:* `tests/streak.test.ts` "Skip gives the same skill again with other numbers, and a due review comes first". *From:* the same.

Flow (status: draft):

Trigger: "Keep practicing".
1. A new session of the same topic starts and gives questions until the student leaves.

Result: practice without an end.
Earlier live checks: none

### F51 Leaderboard of the week

Status: implemented

Requirements:
- **F51.1** The trophy at the top right of the card opens "Solved this week". Only a signed-in student, teacher or owner has it. *Accept:* `tests/accounts/motivation.spec.ts` "the leaderboard: the way to the last place, the place, and hiding the name", "without an account there is a check-in, but no leaderboard and no reminder". *From:* 2026-12-26-practice-motivation.
- **F51.2** A class shows the first 3, all classes the first 5, and never more than half of the students with an account. Nobody sees who comes after them, how many they are, or an own place that is not shown. A student sees the own classes and all classes; a teacher the own classes; the owner everything. TEST does not count for all classes. *Accept:* the service's own tests. *From:* the same.
- **F51.3** The count is the solved questions of the week, which begins on Monday at midnight in Singapore. A skill that is not learned yet counts at most 10 times a day. Equal counts: who was there first. Nobody with 0 is shown. *Accept:* `tests/streak.test.ts` "begins on Monday at midnight in Singapore", "counts a skill that is not learned 10 times a day, and a learned one always"; the service's own tests. *From:* the same.
- **F51.4** A student who is not shown sees the own count as a line and how many more pass the last one shown ("2 more to pass Gauss"), or "1 question puts you on the board" while a place is free. *Accept:* `tests/motivation.test.ts` "says how many more pass the last shown; an equal count is not enough", "a free place needs one question". *From:* the same.
- **F51.5** The place stands beside the trophy while it is one of the first three of a class. *Accept:* `tests/accounts/motivation.spec.ts` "the leaderboard: the way to the last place, the place, and hiding the name". *From:* the same.
- **F51.6** The switch "Show my name on the leaderboard" in the account window takes the student off every board, and the next one moves up. *Accept:* the same test; "a failed change of the switch goes back and says so". *From:* the same.
- **F51.7** Names are the short names of the class board, never whole names. *Accept:* the service's own tests. *From:* the same.
- **F51.8** The counts go online with the progress that they belong to; a save that comes twice or is lost changes nothing. *Accept:* the service's own tests; `tests/account-client.test.ts`. *From:* the same.
- **F51.9** Help, What's new and the sign-up page say that other signed-in students see the short name and the count of the first places, and how to hide. *Accept:* by hand. *From:* the same.

Flow (status: draft):

Trigger: the trophy.
1. The page saves the latest answer, then asks for the boards.
2. "My class" is open; the choice above changes to another class or to all classes (a list when there are more than three).
3. "Keep going" goes back to the question.

Without a connection: "No connection. Try again." with "Try again". A session that has ended closes the board and shows the sign-in question (F37).
Result: nothing changes.
Earlier live checks: none

Not doing, or rejected: the whole list, the own rank below the places shown, leagues that students move up and down in, the teacher on the board. *From:* the same.

### F52 Tile questions

Status: implemented

Requirements:
- **F52.1** Sixteen templates with long answers have a sheet: one answer line with blanks, and a bank of at most 9 tiles, 2 or 3 of them decoys. Thirteen come only as tiles; three also as typed questions. *Accept:* `tests/tiles.test.ts` "belong to 16 templates; 13 of them are never typed", "%s: the key is right, in any order of the factors, and each mistake is named". *From:* 2026-12-27-tiles-keyboard.
- **F52.2** The sheet comes from the formulas of the question. The bars and brackets are printed, no multiplication sign shows, and a sign blank takes + or −. The factors of a product may stand in any order. *Accept:* the same tests. *From:* the same.
- **F52.3** A filling is graded as the formula that it reads as. Each decoy belongs to a known mistake; a filling with this mistake gives its sentence, another wrong one "Not quite. Change a tile and check again." *Accept:* the same tests. *From:* the same.
- **F52.4** An answer with tiles does not change the estimate, the Basic and Mixed lines or the review date of any skill, so tiles alone never pass a skill. It counts for the streak, the day, the check-in and the week. *Accept:* `tests/tiles.test.ts` "leaves the skill as it was and counts for the day", "teaches no skill to a student who only gets tiles right". *From:* the same.
- **F52.5** The line stays on one row. It gets smaller to fit, down to 11 px, then it scrolls. *Accept:* `tests/tiles.spec.ts` "every tile card stays inside a 393 px screen, on one line" and the same for 320 px. *From:* the same.
- **F52.6** Tiles work with a finger, a mouse and a physical keyboard: 1 to 9, + and −, ← and →, Backspace, Enter. A half-filled line is there again after a reload. *Accept:* `tests/tiles.spec.ts` "the keys of a computer fill, delete, move and check", "a half-filled tile question is there again after a reload". *From:* the same.
- **F52.7** Which line had its tile question is stored on the device only; a progress code does not hold it. *Accept:* `tests/tiles.test.ts` "is not part of a progress code, and a code still opens". *From:* the same.

Flow (status: draft):

Trigger: the scheduler asks for a question with tiles (F27.4).
1. The page shows the line and the bank; the first blank is chosen.
2. A tile goes into the chosen blank, and the next empty one is chosen. A filled blank gives its tile back.
3. With every blank filled, "Check answer" grades the line.
   - Failure: a wrong line shows its sentence; the student changes tiles and checks again.
4. A right line becomes one formula, and practice goes on as after a typed answer.

States: empty → part filled → filled → wrong or right
Result: a recorded answer that leaves the skill as it was.
Earlier live checks: none

Not doing, or rejected:
- Two rows for a long line ("肯定不能拆成2行，这个太难理解了"). *From:* 2026-12-27-tiles-keyboard.
- One blank for a single step, find-the-mistake questions, multiple choice. *From:* the same.
- Dragging tiles; a switch to turn tiles off. *From:* the same.

### F53 Copying a part of the question

Status: implemented

Requirements:
- **F53.1** In questions that ask for a formula (Derivatives, and antiderivatives in Integrals), the functions, the powers, what stands in brackets or under a root, and the denominators are marked. A tap puts the part at the caret of the answer, which keeps the focus. *Accept:* `tests/tiles.spec.ts` "a tap on a part of the question copies it into the answer", "a question that asks for a number has nothing to copy". *From:* 2026-12-27-tiles-keyboard.
- **F53.2** A copied sum gets brackets when it is multiplied, and any copied part when it is raised to a power, also when that key comes after the copy. Right after an open bracket or an empty box it gets none. *Accept:* `tests/typed-answers.spec.ts`. *From:* the same.
- **F53.3** Each part is a button with a spoken name; a part inside another one can be reached. The target of a small part is 44 px. *Accept:* `tests/tiles.spec.ts` "a tap on a part of the question copies it into the answer"; `tests/key-count.test.ts` "the spoken names". *From:* the same.

Flow (status: draft):

Trigger: a tap on a marked part.
1. The part goes into the answer, and its mark flashes.

Result: the formula in the answer field.
Earlier live checks: none
