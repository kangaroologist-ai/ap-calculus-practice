# Second round: check the fixes of the review T6

The first review is `docs/reviews/2026-12-24-two-tabs/reviews/T6.md`, its task `docs/reviews/2026-12-24-two-tabs/prompts/T6.md` (same project, same worktree, same rules: change no file, report only what you traced to a wrong result). The change is still uncommitted: `git diff -- src tests`.

The lead's decisions:
- 2, 3, 6, 7, 8: fixed. 2: a choice is bound to the sign-in that saw the prompt, and `replaceState()` asks `stillRight()` inside the transaction. 3: `commitMigration()` stops at any newer record. 6: `persist()` draws the page again when the account changed. 7: `lookAgain`, used in `updateControls()`. 8: `catchUp()` at the end of the start.
- 1: accepted. It needs an explicit sign-out on a page of 1.6.0 that is still open, within the 5 s before the answer goes online; a change of tab sends it at once. The old page cannot be changed.
- 4: no fault of this change. 1.6.0 does the same; F30.8 asks for the message with a reload.
- 5: the approved Spec asks for it (S1: "an answer in tab B makes it 6", where tab B shows a question that tab A has skipped).

1. For each fixed finding say whether the fix holds, with the order of events you traced.
2. Look for new faults that the fixes bring in: `persist()` that draws the page in the middle of `submit()`, `hint()` or `next()`; `lookAgain` in a loop or after a sign-out; `stillRight()` that refuses a right download for ever; a start with a progress link, a login link or the notes of a new version while `catchUp()` runs.
3. Rule on 1, 4 and 5 only if the lead's reason is wrong; say why.

Give each finding as severity (P0 to P3), `file:line`, order of events, wrong result, smallest fix. At most 6. An empty list is a valid answer.
