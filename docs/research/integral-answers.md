# Integral answers: grading, and the size of saved progress

Topic: how the site can grade an antiderivative or an exact number, and what more skills do to the
progress code. Entries are marked [F] fact, [I] inference, [U] unknown, [P] pre-existing issue.

## Current conclusions (2026-12-24)

- Released in 1.6.0 (standing Spec F6.7 to F6.11). An antiderivative is graded by a numeric derivative of
  the student's own expression, compared with the integrand; the constant is checked by evaluating with
  two values of C. No symbolic derivative is needed.
- A missing absolute value is found by putting bars into each logarithm of the answer and grading again.
- "Exact values only" needs a stricter tolerance than the one of Derivatives: 1e-30 absolute instead of
  1e-10 relative.
- The parser read `7e-7` as a very small number, also in 1.5.0. It is now 7e - 7 (F6.6).
- About 48 started skills no longer fit one QR code. The code stays far below the online limit.
- A page of an older version in another tab cannot be changed any more, so a version with a new progress
  format needs records of its own in the browser (F29.1, F30.8). Random histories against the real code of
  the older version found faults that three reviews had missed:
  `docs/reviews/2026-12-23-integrals-strand/evidence/two-versions-fuzz.mjs`.
- The first answer after opening waits for the grading file (about 2 s when typed at once), as in 1.5.0.

## 2026-12-23 integrals-strand

### Grading

- [F] Today `parseAnswer` allows only the question's variables, so `+C` is refused
  (`src/grading.ts`, `parseAnswer`); `numericMismatch` compares the answer with the key, so another
  constant is wrong; `derivative()` in `src/math.ts` throws on `Abs`, `Subtract` and `Log`, but the
  evaluator in the same file handles all three.
- [F] Prototype (`docs/reviews/2026-12-23-integrals-strand/evidence/proto.ts`, run 2026-12-23 with
  `node --import tsx`, 24 cases, all as intended): central difference with h = 1e-12 at 50 digits,
  today's tolerance, 24 points. x²/2 + 1 gives "constant missing"; x²/2 − C and ln|Cx| pass;
  x²/2 + Cx fails; ln x + C, ⅓ln(x−1) − ⅓ln(x+2) + C and −ln(cos x) + C are undefined at some
  points and pass after the bars are added; ln|sec x| and −cos(2x)/4 pass as other forms.
- [F] Exact numbers in the same prototype, tolerance 1e-30: arctan 1 for π/4, 2.5 for 5/2 and
  ln(2^(1/3)) for ⅓ln 2 are exact; 0.785, 0.785398163397448 and 20.333 are rounded decimals (within
  0.001 of the key). With today's relative 1e-10, a decimal of 11 or more correct digits would pass.
- [F] (code map of 2026-12-23) The extra-domain check returns "unknown", shown as inconclusive, for
  ⅓ln|x−1| − ⅓ln|x+2| + C and ½ln(x²) + C, because `conditions()` in `src/domains.ts` turns every
  logarithm into "argument is positive" and does not know that |u| > 0 and u² > 0 mean u ≠ 0.
- [P] `latex()` prints |x| as `\abs`, which MathLive shows as an error, and π as `Pi`, which does not
  parse again, so π/4 graded against the key π/4 is inconclusive today. No current template has
  either (not checked template by template).
- [U] How MathLive stores the word "diverges" typed on a physical keyboard. Find out with a small
  browser test at the start of the keyboard step.

### Size of saved progress

- [F] Worst case, random data, every skill started, all signatures different
  (`evidence/size.ts`; login pattern and limit from `src/account-code.ts`, limit 16,384 characters):

| Skills | Code (characters) | Signatures | One QR code |
|---|---|---|---|
| 28 | 2,813 | 66 | version 40, level L |
| 48 | 4,566 | 106 | does not fit |
| 70 | 6,504 | 150 | does not fit |
| 95 | 8,689 | 200 | does not fit |

- [F] The multi-frame form exists (standing Spec F31.5, at most 700 characters a frame), so 48 skills
  need about 7 pictures in the worst case.
- [F] The signature list of a code is limited to 140 entries (`src/compact-progress.ts`,
  `decodeProfile`), so about 65 or more started skills would be refused.
- [F] An older build refuses `formatVersion` 4 and compact profile 5 with "Reload the page to update"
  (`src/migrate.ts` `migrateProgress`, `src/compact-progress.ts` `unpackProgress`). A new curriculum
  name inside `formatVersion` 3 would give "not supported" instead.
- [I] So the strand change must raise `formatVersion`, not only the curriculum name.

### Technical route (chosen 2026-12-23)

- [I] **Answer kind.** `Question` gets an optional `answerKind`: `"antiderivative"`, `"value"` or
  `"improper"`; absent means a derivative question, so saved questions stay valid. The divergent key
  is the string `"Diverges"` in `answers`. A correct verdict can carry a note (missing bars); a wrong
  verdict gets two more feedback codes, `"constant"` and `"exact"`.
- [I] **Order of the antiderivative checks:** parse with C allowed; compare F′ with the integrand
  (C set to a fixed non-integer value); if F is undefined where the integrand exists, add the bars and
  compare again; then the constant (two values of C must differ by the same non-zero amount at every
  point); then the extra-domain check on the version with bars. A right F′ without C gives `"constant"`.
- [I] **Format 4.** `unlockedLevel: number` becomes `unlocked: Record<Strand, number>`; a new field
  `skillCount` holds the length of the skill list that wrote the copy. The curriculum name becomes
  `ap-calculus-1`. A copy with a larger `skillCount` than the page knows raises `NewerProgressError`.
  Rejected: one level number per strand coded into the old field, because old pages would misread it.
- [I] **Profile 5.** Profile 4 plus an array of levels in the place of the one level, and the length
  of the skill list. The list is the 28 derivative ids in the order of profile 4, then the 20
  Integrals ids in the order of Spec S1. The signature limit becomes twice the list length plus 10.
- [I] **Sessions.** `state.session` stays the open session and gets a `strand`; sessions of other
  strands wait in `state.parked`. Every present use of `state.session` stays as it is.
- [I] **Building in steps.** The 20 skills enter the catalogue with the format change, so that the
  skill list of profile 5 is final. A test-only list of ids without templates shrinks to empty by T6.
- [I] **Going back.** After the release, version 1.5.0 refuses a copy saved by 1.6.0. A return to
  1.5.0 therefore needs the database export made just before the release (T16).
- [U] How long the corpus check takes with the Integrals templates. Measure in T10; lower the seeds
  per template when CI becomes much slower.
