# Limit answers: ∞, −∞, DNE, and what the teacher's sets hold

Scope: how the site can ask for a limit and grade the answer, and which items the teacher's sets give for it.
The charts are in `first-move-charts.md`, exact numbers in `integral-answers.md`.

Labels: **[F]** fact (source), **[I]** inference, **[U]** unknown (with how to find out), **[P]** problem that was there before the task.

## Current conclusions

- The course description and the teacher's own key agree: a limit that is infinite with one sign on both sides is
  written ∞ or −∞; different sides (also 1/x at 0) and oscillation are "does not exist". The site marks DNE for an
  infinite limit wrong and says why (owner). (limits-strand, 2026-12-24)
- 121 of the 173 inventory rows give a formula or a piecewise formula and ask about a limit or continuity.
  The sets have no L'Hôpital item and no difference quotient with a formula; those templates need a new source.
  (limits-strand, 2026-12-24)
- Exact numbers need no new grading method (standing Spec F6.10). ∞, −∞ and DNE do. (limits-strand, 2026-12-24)

## 2026-12-24 limits-strand

### Problem

- [F] The Limits row of the topic card shows "Coming soon" and has no start control (standing Spec F12.1).
- [F] No answer kind takes ∞ or DNE. For an improper integral, `gradeNumber()` in `src/grading.ts` reads the word
  "diverges" and answers ∞ and DNE with "Write diverges when the integral has no finite value." (F6.11).
- [F] `parseAnswer()` in `src/grading.ts` answers x or C in an exact-value question with "The answer is a number:
  leave out x and C."; a limit answer can also be ∞ or DNE, so that text does not fit.

### Findings

- [F] Course description 2026-27 (`~/Documents/20_Study/AP Calculus/资料/AP-Calculus-AB-BC-CED-2026-27.pdf`,
  page 35, examples for LIM-1.C.4): the limit of 1/x² at 0 is written "= ∞"; those of |x|/x, sin(1/x) and 1/x at 0
  "does not exist". LIM-1.C.4 names an unbounded function as one way for a limit not to exist, and LIM-2.D.1
  (page 46) extends the limit to infinite limits. So DNE for 1/x² is not a false statement; ∞ says more.
- [F] The teacher's own set (`~/Documents/20_Study/AP Calculus/worksheets/Infinity Practice/practice-data.json`,
  68 items): 36 numbers, 25 answers ∞ or −∞, 7 "Does not exist". The four two-sided items with one sign on both
  sides (3, 10, 15, 22) have the key −∞ or +∞. All seven DNE items are a jump between finite values or an
  oscillation; none has infinite sides of different sign.
- [F] The released chart ends at "The limit is ±∞ (if the two sides differ in sign: no limit)"
  (`src/roadmap/charts.json`, `limits`, node E2).
- [I] When DNE also counts as correct for an infinite limit, a student can pass every "nonzero over zero" question
  without looking at a sign, because DNE is then right for each of them, one-sided ones included.
- [F] Rows with a formula or a piecewise formula, without the block "derivative"
  (`docs/reviews/2026-12-18-practice-strands/inventory/limits.json`), by technique: factor 18, divide by the highest
  power 16, k/0 with signs 15, dominant term 13, continuity definition 12, each side 8, direct 8, conjugate 6,
  squeeze 5, end behaviour of one function 5, find the constant 5, sin u / u 4, oscillation 3, one each of asymptote,
  combine logarithms, common denominator. By answer: number 63, ∞ or −∞ 25, choice only 24, DNE 8, a reason 1.
- [F] Four rows are ∞ − ∞ (infinity 46, 62, 63, 64). The owner took this form out (practice-strands G6); LIM-4.A.1
  excludes it from the exam.
- [F] Order in class, by the dates of the worksheets in September 2026: limits by graph, table and piecewise formula
  (5), 0/0 (6 to 10), continuity (8 to 16), infinite limits and limits at infinity (13). It is the order of Unit 1;
  L'Hôpital is Topic 4.7.
- [F] The review lesson (`roadmap-review/work/picks-limits.json`, read only) has one item each for a derivative as
  a limit (ft2471), L'Hôpital with a formula (ft1689) and L'Hôpital with a table (ft2544).
- [U] What MathLive stores for ∞ and for a DNE key, and how each is deleted. To confirm: a small browser test before
  the keyboard step, as `prompts/T7-mathlive.md` of the Integrals task.
- [F] A full progress code with 64 skills has 5,976 characters and 138 signatures (random data, the method of
  `docs/reviews/2026-12-23-integrals-strand/evidence/size.ts`; limit online 16,384), so about 9 QR pictures of 700
  characters.
- [F] 83 question forms for the 16 skills, one example each, are in
  `docs/reviews/2026-12-24-limits-strand/forms.md`. `evidence/forms.py` computes every key with SymPy: 0 wrong; with two
  wrong keys and one wrong formula put in, it reports all three. 6 keys are DNE, 11 are infinite.

### Options examined

1. Only ∞ or −∞ is correct for a limit that is infinite with one sign; DNE is wrong and the message says why. For: the
   course description, the teacher's key and the chart; the sign must be found. Against: it marks a statement wrong
   that is true in the strict sense.
2. DNE is not graded there; the message asks for the sign. For: nothing true is marked wrong. Against: the message
   tells the student that the limit is infinite.
3. DNE is correct with a reminder. For: the mildest. Against: the sign is never tested.

### Chosen method

- Option 1 (the owner, 2026-12-24, task document G2). It rests on the key of the teacher's set, the course
  description and the chart.

### Technical route

- [I] `Question` gets the answer kind `"limit"` and a field for what the question is about: the point (a number, ∞ or
  −∞), the side, and one expression, two pieces, or two bounds. The key is an exact number, `"Infinity"`,
  `["Negate","Infinity"]` or `"DNE"` in `answers`. "Find k" is `"limit"` with a number as the key.
- [I] The words are read before the parser, as "diverges" is today (`gradeNumber()`); a number then goes the way of an
  exact value.
- [I] The forms get a file of their own, `src/limit-templates.ts`, beside `src/integral-templates.ts`.
- [I] `SKILLS` grows by 16 at its end and `STRANDS` by "limits" at its end; the order on the screen is a list of its
  own. Format 4 and profile 5 stay.

### Risks

- A message that appears only for infinite limits gives a hint after a wrong answer. It is acceptable after the
  answer is recorded (option 1), not before (option 2).
