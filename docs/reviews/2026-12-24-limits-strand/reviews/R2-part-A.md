# R2, part A: storage of aaf451a (`reviewer`, Opus, high; 2026-12-24)

From tracing the code; the lead has not reproduced any finding yet. Lines are those of commit aaf451a.

1. **P0** `src/storage.ts:311` (S18, S19: this task): `firstState()` copies the `signed-out` mark of 1.6.0 into the mark of this
   version, and `clearedHere()` then applies it to the progress of 1.6.0 itself. After a sign-out on 1.6.0 and a new sign-in or
   new practice there, the update can show empty progress. Fix: do not copy the mark; use the mark of 1.6.0 only for an older
   state of format 3. A test must start from a saved `signed-out` record; none does, and neither do the random histories.
2. P2 `src/storage.ts:341`, `src/account.ts:466-467` (two tabs): a sign-in without a mark counts as revision 0, so a late old mark
   of the same code wins and the next save replaces the online copy without a prompt. Fix: `!theirs.mark ||`; and in
   `saveWaiting` stop when the mark changed during the request.
3. P2 `src/storage.ts:363` with `src/main.ts:2029` (two tabs): `clearDevice()` does not refuse when the tab is behind, and the
   catch-up at sign-out does nothing. Same as finding 2 of part B; both fixes are needed.
4. P2 `src/storage.ts:313` (S19: this task): after 1.5.0, 1.6.0 and this version in turn, the account and the backup of 1.6.0 are
   not taken over. Fix: fill a missing account and backup from the 1.6.0 records after the second pass.
