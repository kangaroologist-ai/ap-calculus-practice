# Saved progress on the device: records, versions and tabs

Scope: what the page writes into the browser, and what happens when a second tab or an older version is open. The size
of the progress code is in `integral-answers.md`; the online copy is in the standing Spec (F36, F37).

Labels: **[F]** fact (source), **[I]** inference, **[U]** unknown (with how to find out), **[P]** problem that was there before the task.

## Current conclusions

- Two tabs of one version overwrite each other: a tab that only goes to the background can take the saved progress
  back to zero. The owner wants it fixed at once, as 1.6.1, in a task of its own. (limits-strand, 2026-12-24)
- A version with more skills needs record names of its own; 1.6.0 is then the older page. Random histories against the
  real code of the older version find what reviews miss. (integrals-strand and limits-strand, 2026-12-24)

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

### Chosen method

- [I] Option 1, inside the transaction that `write()` in `src/storage.ts` opens for every change, so that no third tab
  comes between reading and writing. The account record is taken over with the state.

### Risks

- The same records serve an open 1.6.0 page - random histories with two tabs of the new build and one tab of 1.6.0,
  before the review (method: `docs/reviews/2026-12-23-integrals-strand/evidence/two-versions-fuzz.mjs`).
