# QA draft: Curriculum, question generation and grading

Read at branch `main`, commit `7b971bf`, version 1.4.0. Generator version 3.0.0 (`src/questions.ts:13`). Curriculum id `ap-derivatives-3` (`src/catalog.ts:2`).

### QA-1 Skill catalogue, levels and prerequisites

Status: implemented

Requirements:
- The catalogue has 28 skills in 6 levels. Level 1: constant, power, sum, root. Level 2: exp, log, sin, cos. Level 3: product, quotient, tan, cot, sec, csc, combine. Level 4: chain, mixed. Level 5: implicit, inverse, asin, acos, atan, higher, nested, abstract. Level 6: parametric, vector, polar. *Accept:* `tests/curriculum.test.ts` "provides basic and mix templates for every skill"; `tests/learning-path.test.ts` (path order, not read in detail). *From:* `2026-10-21-practice-quality` S8. Code: `src/catalog.ts:21-175`
- Prerequisites stay within the same or a lower level and form no cycle. Product no longer needs tan; tan, cot, sec, csc need quotient; asin and acos need inverse and root; atan needs inverse. *Accept:* `tests/curriculum.test.ts` "keeps prerequisites within level and acyclic". *From:* `2026-10-21-practice-quality` S8 (R8, R9). Code: `src/catalog.ts:66-146`

Flow (status: draft):

Trigger: any module that needs a skill reads `SKILLS`; no user action.
1. The module imports `SKILLS` or `skillById`. Code: `src/catalog.ts:21`
   - Failure: an unknown id throws "Unknown skill". Code: `src/catalog.ts:178`

States: none
Result: a fixed, ordered skill table.
Earlier live checks: `2026-10-21-practice-quality` Acceptance row S8, 2026-10-22.
Branches: no

Shared with other features: `SKILLS`, `skillById`, `CURRICULUM_VERSION` are read by `src/progress.ts`, `src/migrate.ts`, `src/transfer.ts`, `src/compact-progress.ts`, `src/main.ts`, `src/teacher-grid.ts`.

Not doing, or rejected:
- Reorder to the AP CED order (product and quotient before tan, chain before arcsin) - owner kept the current levels, then adjusted them by his own four points. *From:* `2026-10-21-practice-quality` G6, L8, L9.

### QA-2 Teacher configuration (initial level, disabled skills)

Status: implemented

Requirements:
- `sessionLength` is validated (1 to 100) but the continuous practice does not use it. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/catalog.ts:190-192`
- The config is fetched with `cache: "no-store"` when a practice starts; the session keeps that snapshot. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/main.ts:647-659`
- The teacher edits `public/practice-config.json` with `schemaVersion` 1, `revision`, `initialUnlockedLevel`, `disabledFamilies`, `sessionLength`. The shipped values are level 1, revision "2026-10-21-1", disabled `parametric`, `vector`, `polar`, length 12. *Accept:* no test found; check by hand (`tests/app.spec.ts` mocks the file). *From:* `2026-10-21-practice-quality` L12. Code: `public/practice-config.json:1-7`
- A config is valid only when `schemaVersion` is 1, `revision` is a string, `initialUnlockedLevel` is an integer 1 to 6, `sessionLength` is an integer 1 to 100, and every `disabledFamilies` entry is a catalogue id. Otherwise the app throws "Invalid practice configuration. Please contact your teacher." *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/catalog.ts:181-197`
- `initialUnlockedLevel` is where a new student starts; it is not a learning cap. A later raise lifts an existing student to that level. *Accept:* no test found for the raise; check by hand. *From:* the code (bootstrap). Code: `src/progress.ts:123`, `src/progress.ts:194`
- A disabled skill is skipped by the scheduler and the path, and counts as passed for unlocking. A level with no enabled skill shows "Not included". *Accept:* `tests/learning-path.test.ts` (level 6 off, not read in detail). *From:* `2026-10-21-practice-quality` L12, R9. Code: `src/progress.ts:169`, `src/main.ts:436`

Flow (status: draft):

Trigger: the teacher edits the JSON and deploys; a student starts a practice.
1. The student starts a practice; the app fetches `/practice-config.json`. Code: `src/main.ts:647`
   - Failure: a non-OK response throws "Configuration is unavailable." Code: `src/main.ts:650`
2. `validateConfig` checks the object. Code: `src/main.ts:651`
   - Failure: the invalid-configuration error above.
3. The session stores a structured clone of the config. Code: `src/main.ts:652-654`

States: none
Result: the session follows the snapshot until the next start.
Earlier live checks: `2026-10-21-practice-quality` Acceptance row S8 (live config revision 2026-10-21-1).
Branches: no

Shared with other features: `/practice-config.json` is also read at `src/main.ts:1783` and `src/teacher.ts:113` (teacher view). `disabledFamilies` is read by `src/progress.ts`, `src/main.ts`, `src/teacher-grid.ts`.

Not doing, or rejected:
- Hiding the level-6 row instead of a setting - owner chose the teacher setting. *From:* `2026-10-21-practice-quality` L12.

### QA-3 Question generation (Basic and Mixed templates, seeds, domains)

Status: implemented

Requirements:
- Every skill has Basic and Mixed templates. The registry has stable string keys `<skill>.<basic|mix>.<name>`; keys never repeat across or within skills. The example document counts 112 templates. *Accept:* `tests/templates.test.ts` "covers every catalog skill with at least one template", "never reuses a template key"; `tests/curriculum.test.ts` "provides basic and mix templates for every skill". *From:* `2026-10-21-practice-quality` S6/S8 (the registry itself predates it; its task is not found). Code: `src/templates.ts:334`, `src/templates.ts:1331-1418`
- A question is generated from `(skill id, seed, options)`; the same seed gives the same question. The id is `<skill>:<template index>:<seed>`. *Accept:* `tests/generator-golden.test.ts` "compares only byte-identical template content". *From:* the code (bootstrap). Code: `src/questions.ts:22-72`, `src/questions.ts:123`
- Options choose the role (basic or mix), an exact template key, and a skill filter `ok`. A template opens only when all its `requires` pass `ok` and every pool has one usable member. With no open template the generator throws. *Accept:* `tests/template-options.test.ts` "opens only when every requirement and one member of each pool is allowed", "filters by role and key and records them on the question". *From:* `2026-10-21-practice-quality` S4. Code: `src/templates.ts:67-69`, `src/questions.ts:49-57`
- Numbers stay natural: prompt coefficients 1 to 5 (Basic) and 1 to 9 (Mixed); exponents 2 to 6, negative -1 to -4, fractional denominators 2 or 3; log and exp bases from {2, 3, 5, 10}; inverse points from {-1, 0, 1, 2}; no repeated exponent in a sum; no function times itself. *Accept:* `tests/number-policy.test.ts` "keeps source numbers, exponents, bases, combinations, and inverse points natural". *From:* `2026-10-21-practice-quality` S1, S2. Code: constants live in the templates, `src/templates.ts:334-1418`
- Every whole number in a simplified answer is below 100; a third-derivative answer allows up to 200. Each higher-derivative line has exactly one third-order template. *Accept:* `tests/number-policy.test.ts` "keeps every simplified answer integer below 100, or at most 200 for a third derivative", "has exactly one third-order template in each higher-derivative line". *From:* `2026-10-21-practice-quality` S1, G2. Code: `src/templates.ts:96-119`
- The answer is the symbolic derivative of the source tree unless a template gives its own `answers`. *Accept:* `tests/math.test.ts` "matches the independently constructed derivative for every direct-rule family and template". *From:* the code (bootstrap). Code: `src/questions.ts:80-90`, `src/math.ts:19-84`
- A question records role, template key, derivative order, odd-root flag and `requiredSkills` (inferred from the source tree plus the template's `requires`, minus its own skill). *Accept:* `tests/skill-inference.test.ts` "finds only power in 3x^4", "adds nested when an abstract application sits inside a composite". *From:* `2026-10-21-practice-quality` S4, R4. Code: `src/skill-inference.ts:29-67`, `src/questions.ts:114-121`
- Each question carries a sampling domain (variable, two intervals, optional curve, guards); the default domain text is "Use radians. Give an expression valid wherever the derivative exists." *Accept:* `tests/math.test.ts` "retains logarithm, inverse-trig, curve, and denominator-guard metadata". *From:* the code (bootstrap). Code: `src/questions.ts:89-95`
- The signature is `[skill id, template key, source]`; the fingerprint is `q2:` plus 8 hex digits of its SHA-256; older `q1:` forms map to it. *Accept:* `tests/legacy-fixtures.test.ts` "migrates the full v1 snapshot and frozen DSP1 / DSP2 profiles 1, 2 and 3". *From:* the code (bootstrap). Code: `src/questions.ts:154`, `src/question-identity.ts:69-74`

Flow (status: draft):

Trigger: the scheduler asks for a question of one skill, role and open-skill filter.
1. `generateQuestion` picks an open template with the seeded RNG. Code: `src/questions.ts:38-59`
   - Failure: no open template throws "No open ... template for <id>." Code: `src/questions.ts:56-57`
2. It draws a, b (1 to 5) and n (2 to 5), builds, then `finalize` derives answers, steps, hints and required skills. Code: `src/questions.ts:60-156`
3. If the source or answer is too complex, the generator retries up to 20 times. Code: `src/questions.ts:27-34`
   - Failure: after 20 tries it returns the fixed-seed fallback. Code: `src/questions.ts:36`

States: none
Result: a `Question` object that the grader and the page use.
Earlier live checks: `2026-10-21-practice-quality` Acceptance rows S1 to S3.
Branches: yes: template choice (basic or mix, open or closed), the retry loop.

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

Shared with other features: `src/progress.ts:373-381` (the scheduler calls `generateQuestion` with `key`, `ok` and picks a different template from the last one, and rejects a fingerprint seen in the last 10). `Question` and `Verdict` types are used by storage and transfer. `GENERATOR_VERSION` is stored in each question.

Not doing, or rejected:
- Three-digit answer numbers (except third derivatives) - "答案至少不要出现三位数". *From:* `2026-10-21-practice-quality` G2.
- Hidden tables, graphs, word problems, proofs, integrals. *From:* `2026-10-21-practice-quality` G7; `README.md` heading 题目生成.

### QA-4 Abstract-function questions (f and g, symbolic only)

Status: implemented

Requirements:
- `abstract` has Basic templates `abstract.basic.inner`, `abstract.basic.outer` and Mixed templates `abstract.mix.product`, `abstract.mix.quotient`, `abstract.mix.composition`; one layer, no tables; the prompt is `h(x)=...` with label h'(x). *Accept:* `tests/abstract-templates.test.ts` "registers the decided basic and mixed templates", "sets f and g, h(x), h′(x), and the domain text on every question". *From:* `2026-10-21-practice-quality` S6, G7. Code: `src/templates.ts:121-132`, `src/templates.ts:1124-1238`
- Grading replaces f and g by three hidden concrete function pairs; the answer is correct only if every pair agrees. Each function is positive for all real u. *Accept:* `tests/abstract-grading.test.ts` "accepts the canonical answer for every S6 form", "rejects forms that are not the derivative". *From:* `2026-10-21-practice-quality` S6 (it states 3 to 4). Code: `src/grading.ts:176-201`, `src/grading.ts:352-370`
- Only abstract questions parse f and g (a second engine declares them as functions). The student must write `f(...)` or `f'(...)` with an argument; only orders 0 to 2 are accepted; a name not in the question is refused. *Accept:* `tests/abstract-grading.test.ts` "rejects a function without an argument", "rejects a function name outside the question", "still rejects f(x) on a non-abstract question", "reads both prime notations into Fn nodes". *From:* `2026-10-21-practice-quality` S6. Code: `src/grading.ts:6-18`, `src/grading.ts:59-109`

Flow (status: draft):

Trigger: the scheduler picks an `abstract` template; the student answers with the f, f', g, g' keys.
1. The student submits; `parseAnswer` builds `Fn` nodes. Code: `src/grading.ts:59-109`
   - Failure: "Write f(...) with its argument." gives status `invalid`. Code: `src/grading.ts:60`
2. `grade` compares source and answer under each of the 3 choices. Code: `src/grading.ts:354-369`
   - Failure: a mismatch on any choice returns that verdict at once. Code: `src/grading.ts:368`

States: none
Result: a Verdict (correct, incorrect, invalid, inconclusive).
Earlier live checks: `2026-10-21-practice-quality` Acceptance row S6, 2026-10-22.
Branches: yes: three hidden function pairs, all must agree.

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

Shared with other features: the answer keyboard swaps tan, sec, csc, cot for f(), f'(), g(), g'() on these questions (`src/math-keyboard.ts`, not analysed); `Domain.functions` is the switch. `scripts/check_math.py` has its own abstract check.

Not doing, or rejected:
- Table-reading questions (values of f, f', g, g'), inverse values from a table - owner wants only the basic skill, "就像我们也没有图像题一样". *From:* `2026-10-21-practice-quality` G7.

### QA-5 Hints and the worked solution

Status: implemented

Requirements:
- Hint levels: 1 shows the skill rule, 2 adds the structure formula, 3 adds all steps as "WORKED SOLUTION"; a fourth request is blocked. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/main.ts:526-531`, `src/main.ts:728`
- The structure line (hint 2) names u and v for product, quotient and combination skills, the base and exponent for a power, and u for a function. A second stored hint text is never shown. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/questions.ts:148-152`, `src/questions.ts:184-217`
- Default steps: the rule and formula, one step per differentiated sub-expression (at most 10), then "Apply the rule to this function. Equivalent unsimplified answers are accepted."; templates can give their own steps. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/questions.ts:96-107`, `src/questions.ts:218-254`

Flow (status: draft):

Trigger: the student presses "Hint?".
1. The page increments `hintsUsed` (maximum 3), records it and renders the panel. Code: `src/main.ts:725-737`
   - Failure: none; at 3 uses the button is disabled. Code: `src/main.ts:637`

States: no hint → hint 1 → hint 2 → worked solution
Result: a hint panel; a used hint turns a later correct answer into a not-first-try-without-hint result (scoring is in `src/progress.ts`).
Earlier live checks: none
Branches: no

Shared with other features: `recordHint` in `src/progress.ts`; the panel and buttons are in `src/main.ts`.

Not doing, or rejected: none found.

### QA-6 Answer parsing and grading

Status: implemented

Requirements:
- An empty answer gives status `invalid` with "Enter an answer first." An answer over 2000 characters gives "Your expression is too long." A count other than the question's answer fields gives "Complete every answer field." *Accept:* `tests/grading-regression.test.ts` (invalid input, not read in detail). *From:* the code (bootstrap). Code: `src/grading.ts:46-47`, `src/grading.ts:333-334`
- The parser reads the raw LaTeX tree and allows only the question's variables, e, Pi and a whitelist of operators; limits: 200 nodes, depth 20, numbers up to 1e12, power exponents up to 100. Anything else gives "Use an evaluated expression with supported functions." *Accept:* `tests/math.test.ts` "round-trips generated LaTeX through the supported raw parser". *From:* the code (bootstrap); `README.md` heading 判分边界. Code: `src/grading.ts:19-131`
- A correct answer matches at 24 valid sample points within tolerance 1e-12 plus 1e-10 times the larger value (50-digit decimals; a mismatch is rechecked at 80 digits). *Accept:* `tests/grading-regression.test.ts` "accepts Pythagorean and reciprocal trigonometric equivalents". *From:* the code (bootstrap); `README.md` heading 判分边界. Code: `src/grading.ts:227-299`
- Sample points come from the question's intervals; up to 200 tries; each interval needs at least 4 valid points, else `inconclusive` "Not enough valid comparison points. Try another equivalent form or skip this question." *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/grading.ts:132-172`, `src/grading.ts:231`, `src/grading.ts:292-298`
- An answer undefined where the expected derivative exists gives `incorrect` ("domain"); a mismatch gives `incorrect` ("different"); a precision problem gives `inconclusive` "We could not verify this form reliably. Try an equivalent expression." *Accept:* `tests/numerical-boundary.test.ts` "does not penalize rounding near an algebraic domain boundary". *From:* the code (bootstrap). Code: `src/grading.ts:243-286`
- An extra denominator, root or logarithm that the question does not restrict is checked: provable gives a pass; a linear denominator whose root lies in the question domain is `incorrect` ("domain"); an unprovable one is `inconclusive` "This form may add a domain restriction. Try a form without extra denominators, roots, or logarithms." *Accept:* `tests/grading-regression.test.ts` "rejects a polynomial answer with a removable denominator hole", "proves a trig-sum denominator but keeps an unproven trig zero inconclusive". *From:* the code (bootstrap). Code: `src/domains.ts:176-239`, `src/grading.ts:300-326`

Flow (status: draft):

Trigger: the student presses Check or Enter.
1. The page sends the question and the typed answers to the grader. Code: `src/main.ts:702`
2. `grade` checks the field count and parses each answer. Code: `src/grading.ts:332-347`
   - Failure: status `invalid` with the parser message.
3. A normal question runs `numericMismatch`; then `finish` runs the domain check. Code: `src/grading.ts:348-350`
   - Failure: `incorrect` ("different" or "domain") or `inconclusive`.
4. The verdict returns; the page shows it and records the outcome. Code: `src/main.ts:703-714`

States: none
Result: correct, incorrect, invalid or inconclusive (`README.md` heading 判分边界 says the last two leave the learning record unchanged).
Earlier live checks: `2026-10-21-practice-quality` Acceptance row S9; `docs/acceptance.md` row 4 (1,040 canonical grades).
Branches: yes: invalid, incorrect, inconclusive and correct are four outcomes.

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

Shared with other features: `Verdict` is consumed by `src/progress.ts` (`recordOutcome`) and `src/main.ts`.

Not doing, or rejected:
- Formal symbolic proof of equality - numeric agreement is the method; "数值一致不是任意公式的形式证明". *From:* `README.md` heading 判分边界.

### QA-7 Checker worker and its time limits

Status: implemented

Requirements:
- Grading runs in a Web Worker that starts when a question appears; the 3 s calculation limit counts only after the worker is ready. *Accept:* `tests/grader-client.test.ts` "waits out a slow worker start before the calculation limit begins". *From:* `2026-10-21-practice-quality` R11, S9. Code: `src/grader-client.ts:3-4`, `src/main.ts:430`
- A worker error or construction failure gives "The checker could not start. Please try again." *Accept:* `tests/grader-client.test.ts` "reports a worker error as a checker that could not start". *From:* `2026-10-21-practice-quality` S9. Code: `src/grader-client.ts:98-99`
- Start-up has its own 20 s limit: `inconclusive` "The checker is still loading. Try again in a moment."; the worker is kept. *Accept:* `tests/grader-client.test.ts` "reports a start that takes longer than 20 s without terminating the worker". *From:* `2026-10-21-practice-quality` R11. Code: `src/grader-client.ts:3`, `src/grader-client.ts:52-65`
- A calculation over 3 seconds gives `inconclusive` "This calculation took too long. Try a shorter equivalent answer." and terminates and replaces the worker. *Accept:* `tests/grader-client.test.ts` "keeps the 3 s calculation limit and replaces a terminated worker". *From:* `2026-10-21-practice-quality` S9. Code: `src/grader-client.ts:94-97`, `src/grader-client.ts:85-92`

Flow (status: draft):

Trigger: a question appears (warm-up); the student checks an answer.
1. `warm()` starts the worker; `check` waits for ready (20 s), posts the question, waits for the verdict (3 s). Code: `src/grader-client.ts:16-110`
   - Failure: timeout, error or exception gives the messages above.

States: not started → starting → ready; a timeout or an error resets to not started.
Result: a Verdict.
Earlier live checks: `2026-10-21-practice-quality` Acceptance row S9, 2026-10-22.
Branches: yes: ready, timeout, failed.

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

Shared with other features: `src/main.ts` creates the one `Grader` (line 81) and calls `warm()` (line 430).

Not doing, or rejected: none found.

### QA-8 Feedback after a wrong answer

Status: implemented

Requirements:
- A wrong answer shows "Not quite." plus "Check the rule and the inner derivative." when the question needs chain or nested, else "Check the rule for each part." *Accept:* `tests/feedback.test.ts` "mentions an inner derivative only for chain or nested skills". *From:* the code (bootstrap). Code: `src/feedback.ts:3-13`, `src/main.ts:521`

Flow (status: draft):

Trigger: a verdict of status `incorrect`.
1. The page reads the feedback code and the question's skills. Code: `src/main.ts:515-523`

States: none
Result: one line under the answer.
Earlier live checks: none
Branches: no

Shared with other features: none besides `src/main.ts`.

Not doing, or rejected: none found.

### QA-9 Skill-examples document generator

Status: implemented

Requirements:
- `scripts/skill-examples.ts` writes `docs/skill-examples.md`, `docs/skill-examples.html` and `public/skill-examples.html`. It makes one question per template with the seed `skill-examples-2026-09-19:<skill>:<template key>` and the production generator. *Accept:* no test found; check by hand (run the script). *From:* the code (bootstrap). Code: `scripts/skill-examples.ts:21-27`, `scripts/skill-examples.ts:460-483`
- Each question is verified (skill id, role, level, key, version, answer tree); the script fails on a count mismatch with the registry. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `scripts/skill-examples.ts:467-478`

Flow (status: draft):

Trigger: the developer runs the script by hand.
1. The script generates and verifies every template, then writes the three files. Code: `scripts/skill-examples.ts:460-483`
   - Failure: a throw naming the skill and template. Code: `scripts/skill-examples.ts:466`

States: none
Result: the examples document (the checked-in copy says 28 skills, 112 templates and 112 questions).
Earlier live checks: none
Branches: no

Shared with other features: `public/skill-examples.html` is served with the site.

Not doing, or rejected: none found.

### QA-10 Independent math corpus and SymPy check

Status: implemented

Requirements:
- `npm run test:math` writes `artifacts/math-corpus.json` (100 seeds per template) and checks it with SymPy, not with the TypeScript derivative; exit 1 on failures, 2 on a corpus error. *Accept:* the command itself; no unit test. *From:* `2026-10-21-practice-quality` S3, S6. Code: `scripts/math-corpus.ts:7`, `scripts/check_math.py:683-732`, `package.json` (`test:math`)

Flow (status: draft):

Trigger: the developer runs `npm run test:math`.
1. `scripts/math-corpus.ts` writes the corpus; `scripts/check_math.py` checks each question by family rule. Code: `scripts/check_math.py:522-570`
   - Failure: up to 20 FAIL lines on standard error; exit 1. Code: `scripts/check_math.py:722-730`

States: none
Result: a summary line `checked=... unsupported=... failures=...`.
Earlier live checks: `2026-10-21-practice-quality` Acceptance rows S3, S6 (11,200 / 0 failures).
Branches: no

Shared with other features: the `artifacts/` output folder is ignored by git (stated in `README.md` heading 题目生成).

Not doing, or rejected:
- Shipping the test corpus to students - it stays in the ignored artifacts folder. *From:* `README.md` heading 题目生成.

### QA-11 Level 6 skills: parametric, vector, polar

Status: off by a switch

Requirements:
- The three skills have templates and a grader path; `disabledFamilies` turns them off, and removing the three ids turns them on. *Accept:* `tests/math.test.ts` "checks higher, parametric, vector, and polar answers with their family rules". *From:* `2026-10-21-practice-quality` L12. Code: `public/practice-config.json:5`, `src/templates.ts:1240-1329`

Flow (status: draft):

Trigger: none while the switch is off.
1. A teacher removes the ids from `disabledFamilies` and deploys. Code: `public/practice-config.json:5`

States: off → on (config edit)
Result: level 6 appears in the path.
Earlier live checks: none
Branches: no

Shared with other features: see QA-2.

Not doing, or rejected:
- Level 6 practice for now - "曲线和坐标现在先不要". *From:* `2026-10-21-practice-quality` L10, L12.

## Spec history conflicts

Compared: 2 task documents (`2026-09-27-coefficients` has no Spec items; `2026-10-21-practice-quality` has S1 to S8 and Grill G1 to G10, L1 to L12). Candidates:
- `2026-10-21-practice-quality` G6 (keep current levels) against its L8, L9, L10 (move skills, three combination skills): reversed. `named` (R8 names G6).
- `2026-10-21-practice-quality` G7 (abstract on level 4) against its L2 and S6 (level 5): `named` (L2 names G7).
- `2026-10-21-practice-quality` G2 (answer numbers at most 20, 60, 120) against its S1 (below 100, 200 for third derivatives): narrowed by the owner's answer. `named` (S1 cites G2).
- `2026-09-27-coefficients` G1 (open question) against `2026-10-21-practice-quality` G2: answered there. `named` ("This task replaces ...").

Total: 4 candidates (4 `named`, 0 `silent`), all inside one task or its direct successor.

## Drift

- `docs/acceptance.md` rows 4 and 87 say 26 skills and 1,040 canonical grades; the code has 28 skills (`src/catalog.ts:21-175`).
- `docs/skill-hierarchy-review.md` lists 26 skills in an older order; it marks itself as a pre-Phase 2 record.
- `docs/reviews/2026-10-21-practice-quality/plan.md` G7 says level 4 for `abstract`; the code has level 5 (`src/catalog.ts:147-153`); L2 changed it.
- The same plan S6 says "3–4 hidden concrete functions"; the code has 3 (`src/grading.ts:176-201`).
- `README.md` heading 判分边界 says "40 位以上 Decimal"; the code uses 50 digits and rechecks at 80 (`src/grading.ts:230`, `src/grading.ts:248`).
- `src/questions.ts:150` stores a second hint string that the page never shows (`src/main.ts:526-531`).

## Unknowns and questions

- Template count: `docs/skill-examples.md` says 112; I did not count `TEMPLATES` by running code. The generator checks it at `scripts/skill-examples.ts:476`.
- Basic (1 to 5) and Mixed (1 to 9) coefficient limits come from `README.md` and `tests/number-policy.test.ts`; I read a sample of templates, not all.
- The task that created the keyed template registry and the "SPEC-G*" labels is not in the two named task documents. Other folders in `docs/reviews/` may hold it; not read.
- `tests/learning-path.test.ts` and `tests/app.spec.ts` (config and level 6) were not read in full; the owner of `src/progress.ts` should confirm "disabled counts as passed".
