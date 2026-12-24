# Judge: the open findings after three review rounds

This worktree (branch `fix/two-tabs`, uncommitted, base 743f01e). The change keeps two tabs of one version from replacing each other's progress (1.6.1). Task: `docs/reviews/2026-12-24-two-tabs/plan.md` (Spec S1 to S4, assumptions A1 to A6); standing Spec `docs/spec.md` (F12, F29, F30.8, F36 to F38); reviews `docs/reviews/2026-12-24-two-tabs/reviews/T6.md`, `T6b.md`, `T6c.md`. The code of 1.6.0 for comparison: `git show e4966de:<path>`.

Codex found these, and the lead does not fix them. Rule on each: is the lead's reason right, and is the severity right for a release today (P0 and P1 block, P2 and P3 do not)? Read the code; do not trust either side.

A. T6 no. 1 and T6b no. 3 (Codex: P0, P1). A student signs out on a page of 1.6.0 that is still open while the last answers of the new tab are not online yet; the answers are gone. Lead: P2, accepted. 1.6.0 is one day old and no class exists; the old page cannot be changed; it needs an explicit sign-out there within the seconds of a pending save; a fix needs records under other names.
B. T6 no. 5 and T6b no. 4 (Codex: P1). A skip on a page that is behind counts although the other tab has skipped that question already. Lead: no fault, S1 says "An answer, a hint or a skip is added to the newest saved progress, also when another tab saved it", and its acceptance test is a late answer to a skipped question.
C. T6 no. 4 (Codex: P1). After a sign-out on a page of 1.5.0, the open new page says "You signed out in another tab. Reload this page." and still shows the question. Lead: 1.6.0 does the same, F30.8 asks for this message, and nothing is saved.
D. T6c no. 2 (Codex: P2). After a sign-in in the other tab during a check, the Progress panel shows the new numbers only with the next question. Lead: P3, the panel is drawn with the next question after every answer.
E. T6c no. 3 (Codex: P2). A check that ends while a dialog is open opens the math keyboard again. Lead: P3 and not from this change.

Also read the last fix (T6c no. 1): `boot()` in `src/main.ts` runs `catchUp()` after the first sync. Does it bring a new fault?

Answer with one short paragraph per letter: right or wrong, the severity, the evidence as `path:line`. Then the last fix. Then one line: releasable or not.
