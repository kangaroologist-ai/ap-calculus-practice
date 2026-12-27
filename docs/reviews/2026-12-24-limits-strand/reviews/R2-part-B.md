# R2, part B: page and sync of aaf451a (`reviewer`, Opus, high; 2026-12-24)

From reading the code; the lead has not reproduced any finding yet. Part A (storage) was stopped before it reported.
Lines are those of commit aaf451a.

1. P1 `src/main.ts:396,440`: any account news, also only a new sync mark, draws the whole page again, so the answer field
   loses the focus while the student types. Fix: draw all only when the account code or the state object changed, and move the
   focus out and back.
2. P1 `src/main.ts:2029`, `src/account.ts:646`: sign-out sets `replacing` before `catchUp()`, which then does nothing: an answer
   that the hidden tab saved last is neither online nor on the device. Fix: let this catch-up run; `clearDevice` refuses when the
   tab is behind.
3. P1 `src/account.ts:458-460,389-390,426-429`: `conflict()` reads the present account, not the record that was sent; after
   `follow()` the copy of one student can replace the progress of another. Fix: pass the record and stop when it changed.
4. P2 `src/main.ts:457,1890,1914,1940`: `saveNewest()` replaces the state, and when the next step throws, the page is not drawn:
   Check then grades the old question's answer against the new question. Fix: draw before `modalError`.
5. P2 `src/main.ts:425,861`: an answer whose check runs while the tab goes to the background is dropped. Fix: keep the question
   while `busy`.
6. P2 `src/follow-tab.ts:25-30`: a question that the other tab has answered and left counts twice. Fix: keep the ids of recorded
   questions.
7. P2 `src/account.ts:299-300`: an import on another device keeps an old `updatedAt`, so `passed` hides a real conflict. Fix: also
   require `at > record.mark.updatedAt`.
8. P2 `src/main.ts:440`: the new drawing removes an open dialog without its clean-up (the camera stays on). Fix: wait while a
   dialog is open, or clean up first.
9. P3 `src/main.ts:425-426`: the state taken over is not in `passed`, so a needless prompt can open.
