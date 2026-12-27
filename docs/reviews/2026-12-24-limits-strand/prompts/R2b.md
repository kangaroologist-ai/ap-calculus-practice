# Review of step T2, second version: the records of 1.7.0 and the take-over (S18, S19, S25 to S27)

Read only. High risk: a mistake loses or mixes the practice of students. A correctness review of one change against its
Spec items.

- Code: the worktree `/private/tmp/claude-501/s/228546809453/scratchpad/wt`, branch `feat/limits-t2`, file
  `src/storage.ts` (all of it), `commitMigration` in `src/main.ts`, and `tests/storage.test.ts`. The diff against 1.6.1 is
  `/private/tmp/claude-501/s/228546809453/scratchpad/T2b.diff`.
- Spec items: `/private/tmp/claude-501/s/228546809453/scratchpad/T2b-spec.md`. Also F29.6 and F36.14 in `docs/spec.md`.
- Released versions, whose open pages cannot be changed: `/private/tmp/claude-501/s/228546809453/scratchpad/v150`,
  `v160` and `v161` (`src/storage.ts`, `src/main.ts`, `src/account.ts` in each).
- Design: `docs/research/saved-progress.md`, the entry "2026-12-24 limits-strand, second entry". The mechanism for two
  tabs of one version is that of 1.6.1 and was reviewed there; look at it only where this change touches it.
- What was run: 80 unit tests (eight planted faults were all found), random histories with the real code of all four
  versions (`docs/reviews/2026-12-24-limits-strand/evidence/older-versions-fuzz.mjs`, about 13,000 without a fault), and an upgrade
  in Chromium, Firefox and WebKit from the real builds of 1.5.0, 1.6.0 and 1.6.1.

Look for a sequence of tabs, versions, sign-ins, sign-outs, imports and reloads in which
1. practice is lost, comes back after a sign-out, or goes to another student;
2. an open page of 1.6.0 or 1.6.1 can still write over the progress of this version, or this version writes over what such a page
   saved after it signed out;
3. this version refuses to save, or says "You signed out in another tab", without a reason, for example for a student who has only
   this version, or after its own sign-out, reset, import or restore;
4. the mark (`latest`), the record without a value (`pre-migration`) and the records of this version do not agree after a
   change that failed or was closed half way (loadState has run, commitMigration has not);
5. a promise of S26 does not hold;
6. an old record stays on the device after a sign-out.

Read the code of the released versions before you name a sequence with them; a sequence must be possible in their code.
Return findings P0 to P3, most severe first, each with the sequence of events, the actual and the correct result,
`path:line`, and the smallest fix. Say what you did not check. No style remarks. At most 700 words.
