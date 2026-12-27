# Saved progress on the device: records, versions and tabs

Scope: what the page writes into the browser, and what happens when a second tab or an older version is open. The size
of the progress code is in `integral-answers.md`; the online copy is in the standing Spec (F36, F37).

Labels: **[F]** fact (source), **[I]** inference, **[U]** unknown (with how to find out), **[P]** problem that was there before the task.

## Current conclusions

- Since 1.6.1 two tabs of one version share one progress: each change goes on top of the newest saved state. Before, a tab that
  only went to the background could take the saved progress back to zero. (two-tabs, 2026-12-24)
- Each version has records of its own, with the format and the number of skills in their names, since 1.11.0. `latest` says which
  version the device belongs to; `pre-migration` is there without a value until an older page signs out. A later version takes the
  records over without new code (`recordsOf`). (limits-strand, 2026-12-24)
- Random histories against the real code of the older versions find what reviews miss; keep them for each change of the records.
  (integrals-strand and limits-strand, 2026-12-24)
- 1.6.1 adds the record `before-update` and the field `signedInAt` of the account record, and changes
  what `pre-migration` (`false`) and `latest` (`{}`) can hold. A rollback to 1.6.0 keeps the progress, but not the
  sign-in and not the local backup. (two-tabs, 2026-12-24)

## 2026-12-24 limits-strand

### Problem

- [P] Reproduced on the code of 1.6.0 (e4966de) in Chromium with
  `docs/reviews/2026-12-24-limits-strand/evidence/two-tabs.mjs`: tab A and tab B are open; five skips in A give the
  saved sequence number 5; B, untouched, goes to the background; the saved sequence number is 0. Expected: 5.
  The five questions are lost on the device. Not checked: what a signed-in student then has online.
- [F] Cause: `persist()` runs in each tab when it is hidden or closed (`src/main.ts`, listeners of
  `visibilitychange` and `pagehide`), and `putState()` in `src/storage.ts` writes the state of the tab unless the stored
  one has a newer format or more skills. It compares no sequence number and no time.

### Findings

- [F] The comment above `Stored` in `src/storage.ts` and the test "has record names that belong to format 4 with 48
  skills" ask a version with more skills to take new names for its state, backup and account.
- [F] 1.6.0 does not write over a state in `latest` that has more skills (`putState()`, last line; test "does not write
  over the progress of a later page that has more skills"), but it writes `current`, `latest-backup` and
  `latest-account`.
- [F] `updatedAt` already identifies a state: the sync compares it with the mark of the last upload (F36.2).
- [F] `finishQuestion()` and the recording of an answer change `state.progress` in place and need only the progress and
  the question (`src/progress.ts`), so an answer can be recorded on a newer progress than the one the tab started with.

### Options examined

1. Each tab remembers the state that it last read or wrote. When the stored state is another one, the tab takes it
   first: when it comes to the front, before it records something, and before it saves. For: no answer is lost, no
   message is needed. Against: each path that records has to go through one function.
2. Only one tab may practise; the other shows a message (Web Locks). For: simple. Against: a forgotten tab on a phone
   blocks the student.
3. Keep the state with the higher sequence number. Against: a reset or an import has a lower number and would be undone;
   the answers of the other tab are still lost.

### Chosen method (superseded 2026-12-24 by two-tabs for the two-tab fix, and by the second entry below for the records)

- [I] Option 1, inside the transaction that `write()` in `src/storage.ts` opens for every change, so that no third tab
  comes between reading and writing. The account record is taken over with the state.

### Risks

- The same records serve an open 1.6.0 page - random histories with two tabs of the new build and one tab of 1.6.0,
  before the review (method: `docs/reviews/2026-12-23-integrals-strand/evidence/two-versions-fuzz.mjs`).

## 2026-12-24 two-tabs

### Problem

- [F] A signed-in student loses more than the device copy in 1.6.0. Random histories with the code of 1.6.0 in both tabs (`docs/reviews/2026-12-24-two-tabs/evidence/two-tabs-fuzz.mjs`, seed 3, 150 histories, mode `old`) lose practice on the device 585 times and replace the online copy without a question 18 times.

### Findings

- [F] Drawing the page changes the state: `masteryOf()` fills in estimates. A tab with nothing new then writes a state that differs, and the other tab counts as out of date. The page therefore says itself when something is unsaved (`unsaved` in `src/main.ts`).
- [F] 1.6.0 saves nothing and asks for a reload when `latest` is there and `pre-migration` reads as missing (`refuseAfterSignOut()` in its `src/storage.ts`, e4966de). `pre-migration` = `false` and an empty `latest` use this; the state from before the update is in `before-update`. Its message is "You signed out in another tab. Reload this page.", which is not exact.
- [F] A 409 answer can be older than the online save of the other tab. With that tab's mark, the page then downloaded the older copy and dropped practice. Found by the histories, fixed in `conflict()` of `src/account.ts`.
- [F] The reviews of the sibling fix (`feat/limits`, `reviews/R2-part-A.md` and `R2-part-B.md`) named two faults that were here too: a reply that belongs to the student before, and a late mark on a new sign-in with the same code. The histories missed both until sign-ins were frequent (`ACCOUNTS=busy`): 23 faults in 6,000 histories before the fix, 0 in 3,000 after it. Each reply is now bound to the record that was sent, and `signedInAt` in the account record tells two sign-ins apart.
- [P] Practice on a page of 1.5.0 after a sign-out on both pages goes into `older-page`, where the student cannot reach it (`evidence/older-page-fuzz.mjs`, seed 6, history 1858). 1.6.0 does the same; once in about 40,000 histories.
- [F] MathLive puts the focus into a new field about 70 ms after the page is drawn.
- [F] A return to 1.6.0 after this release keeps the progress, signs the student out on the device and drops the local backup, because 1.6.0 reads the records as a sign-out on an older page (`evidence/rollback.mjs`, run with the code of both versions).

### Chosen method

- A tab holds the text of `latest` and the code of the account that it last read or wrote. `updateState()` compares them inside the transaction and gives the page what is newer before it records.

### Risks

- The prompt "Two copies of your progress" can open without need when a student answers while a request is on its way: 86 of 214 prompts in seed 3. The model uses slow requests and many sign-ins. Not compared with one tab of 1.6.0.
- A sign-out on an open page of 1.6.0 still clears the device, also practice of the new tab that is not online yet. That is not only the last seconds: after a failed upload the practice waits for the network, a new answer or the next start. Two tabs of 1.6.0 lose the same way. Accepted for 1.6.1 (the reviews T6 to T6d): no class exists, so nobody can sign in. Look at it again if a class exists before the release.
- [P] After a sign-out on a page of 1.5.0, an open newer page says so and goes on as a temporary session, but it keeps the account: later answers there still go to the account of the student who signed out, until the reload. 1.6.0 does the same.
- [P] A check that ends while a dialog is open opens the math keyboard over it (Input guide during a slow check). 1.6.0 does the same.

## 2026-12-24 limits-strand, second entry: the records of 1.7.0

### Chosen method (replaces the first version of this task, commit aaf451a)

- [I] The two-tab mechanism of 1.6.1 stays as it is. 1.7.0 has names of its own that hold the format and the number of skills
  (`state-f4-s64`, and so on for backup, account, older page, sign-out and the state before the update).
- [I] First start: when none of these names exists, the six records of 1.6.x are renamed as they are, and then the usual start
  runs on them. So nothing has to be decided about the pages of 1.6.x, and their sign-out mark keeps its meaning (it speaks of
  pages older than 1.6.0). This removes the P0 of `reviews/R2-part-A.md` (finding 1) and finding 4.
- [F] An open page of 1.6.0 refuses each save when `latest` is there and `pre-migration` is falsy; one of 1.6.1 when `latest` has
  progress and `pre-migration` is `undefined` (`refuseAfterSignOut()` in both versions). So 1.7.0 keeps in `latest` a mark with its
  own format and number of skills, and no value in `pre-migration`: both older pages save nothing more and ask for a reload.
- [F] IndexedDB can store the value `undefined`: `get` gives `undefined`, and `count` gives 1. Tested in Chromium 153, Firefox 155 and
  WebKit 26.6, also after a reload. So `pre-migration` is there without a value, and a sign-out on a page of 1.5.0, which deletes
  it, can still be seen. `backup` gets the same mark, because each of the two can be written again after a sign-out: `backup` by an
  import on that page, `pre-migration` by a start of 1.6.x when the site goes back.
- [F] `current` of this version proves that nobody signed out since: every sign-out deletes it, and only this version writes it.
  Without this, a start of 1.6.x after the site went back looks like a sign-out.
- [F] A page of 1.6.x that signs out deletes `latest` or empties it. So 1.7.0 knows it by the missing mark, and at its next start it
  takes the records of that page over as at the first start.
- [F] Only pages up to 1.5.0 (format 3) still write `current` beside 1.7.0. The state from before the update therefore stays the one
  that such a page shares; the 48-skill state of 1.6.x must not take its place (a planted fault lost practice in the histories).

### Checks

- Random histories with the real code of 1.5.0, 1.6.0, 1.6.1 and 1.7.0 (`evidence/older-versions-fuzz.mjs` of the task), on the
  final code: 32,400 histories of four kinds without a fault (one report was an error of the script: a state that the student had
  restored counted as one that came back), and 7,500 of a fifth kind, in which the site goes back to 1.6.x, with one accepted loss
  (`reviews/R2-second.md`); the unit tests find 22 of 22 planted faults.
- Real builds in three browsers (`evidence/upgrade.mjs`): the progress and the open question stay, an open older page changes
  nothing, and going back to the older version and forward again loses nothing.

### Risks

- A page of 1.6.0 or 1.6.1 that is open during the update shows "You signed out in another tab" or "Temporary session" at its next
  save, although nobody signed out; What's new says so.
- An iPhone can differ from WebKit on a computer. The upgrade on the owner's iPhone is a part of T13.
