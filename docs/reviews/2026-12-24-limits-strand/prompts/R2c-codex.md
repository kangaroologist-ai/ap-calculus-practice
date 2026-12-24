# Correctness review: saved practice progress of a maths practice website (S18, S19, S25 to S27)

This is an ordinary code review of a data-format update in our own small website, where students practise calculus. It is not
about security. The question is only whether a student's saved practice stays correct when the website is updated from version
1.5.0, 1.6.0 or 1.6.1 to 1.7.0 while an older tab is still open. Read only; change no file.

- Code: `src/storage.ts` (all of it), `commitMigration` in `src/main.ts`, `tests/storage.test.ts`. The diff against 1.6.1 is
  `/private/tmp/claude-501/s/228546809453/scratchpad/T2b.diff`.
- Requirements: `/private/tmp/claude-501/s/228546809453/scratchpad/T2b-spec.md`, and F29.6 in `docs/spec.md`.
- The older versions of the same file: `/private/tmp/claude-501/s/228546809453/scratchpad/v150/src/storage.ts`, `v160/...`, `v161/...`.

Check for orders of ordinary events (tab opened, question answered, reload, import of a copy, reset, account changed) after which
1. practice is missing, or an older copy shows instead of the newest one;
2. the tab of an older version replaces the newest progress;
3. the page stops saving, or shows the notice "Reload this page", without a reason;
4. the records `latest`, `pre-migration` and those with the names of this version do not agree, for example when the page was closed
   between `loadState` and `commitMigration`;
5. a requirement of S26 does not hold.

Read the code of the older version before you name an order of events with it. Return findings P0 to P3, most severe first, each
with the events, the actual and the correct result, `path:line`, and the smallest fix. Say what you did not check. No remarks on
style. At most 600 words.
