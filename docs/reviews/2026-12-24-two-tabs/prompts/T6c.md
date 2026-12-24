# Third round: check the last fixes

Same project, worktree and rules as `docs/reviews/2026-12-24-two-tabs/prompts/T6.md` (change no file; report only what you traced to a wrong result). The second round is `docs/reviews/2026-12-24-two-tabs/reviews/T6b.md`. The change is still uncommitted: `git diff -- src tests`.

The lead's decisions on the second round:
- 1: fixed. `openConflict()` keeps the account object of the prompt; both choices compare it after each wait, and `saveBackup()` and `replaceState()` compare it inside the transaction.
- 2: fixed. `learn()` reads the state and the account in one transaction, `loadAccount()` gives the account of that read, also after `commitMigration()`; the extra `catchUp()` at the start is gone.
- 3: accepted, the same case as finding 1 of the first round: an explicit sign-out on a page of 1.6.0 that is still open while a save is on its way.
- 4: no change. S1 says that a skip is added to the newest saved progress, also when another tab saved it.
- 5: fixed. `persist()` changes only the header and the footer (`showAccount()`).
- 6: fixed. `lookAgain` is also set inside the transaction; a refused download compares the two copies again.

1. For each fix (1, 2, 5, 6) say in one line whether it holds.
2. Look for a new fault in these fixes only: a sync that asks the server again and again, `showAccount()` with a dialog open or while the page is busy, a start that shows an account without its progress.

At most 4 findings, as severity (P0 to P3), `file:line`, order of events, wrong result, smallest fix. An empty list is a valid answer.
