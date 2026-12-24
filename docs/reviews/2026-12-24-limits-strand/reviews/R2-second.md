# R2, second version of T2 (d7a3a9e), graded by the lead - 2026-12-24

Reviewers: `reviewer` (Opus, high; prompts/R2b.md) and Codex (Sol, medium; prompts/R2c-codex.md, its reply is in
`R2-second-codex.md`). Codex refused the first request (R2b) with "flagged for possible cybersecurity risk"; the second one says that
it is an ordinary correctness review. Every finding got a test that fails on d7a3a9e before its fix.

| # | From | Finding | Result |
|---|---|---|---|
| 1 | Opus P1, Codex P1 | after the site went back to 1.6.x and forward again, the records of 1.6.x replaced the practice of 1.7.0 | fixed: when nobody signed out, the newer practice goes on, and used practice of 1.7.0 becomes the backup |
| 2 | Opus P2 | the mark "the older page held a student too" was lost when a later sign-out on 1.6.0 was taken over | fixed: both times are joined |
| 3 | Opus P2 | a sign-out on an older page was not noticed when the student had no progress | fixed; a sign-in now also sets the marks |
| 4 | Opus P2, Codex P1 | an open 1.7.0 tab said "You signed out" after a page of 1.6.x had only started | fixed: `current` of this version proves that nobody signed out |
| 5 | Opus P3, Codex P1 | an update under way brought back a student who signed out in that moment; a sign-out here cleared the next student's records | fixed: both look at the marks first |
| 6 | Opus P3, Codex P1 | a page of 1.6.x that was just starting could put its state over the newer one | fixed: the state of this version wins over a `current` of 1.6.x |
| 7 | Opus P3 | `latest-backup` of 1.6.0 could stay after a sign-out | fixed: each start deletes the old names |
| 8 | Codex P2 | an answer on a page of 1.5.0 between the two steps of the update becomes the backup; another tab can then show no progress until a reload | not taken: a window of milliseconds, the same in 1.6.1, and nothing leaves the device |

Found by the lead with the new histories "back": a sign-out on a page of 1.5.0 was hidden when a page of 1.6.x started after it.
Fixed with a second mark in `backup`.

Second round (58825f8): the `reviewer` found nothing at P0 to P2 and two P3. A copy that was imported as the first change on a new device
was not kept as the backup when the site went back: fixed. The other one is the last item below.

Known and accepted:
- With a page of 1.5.0 that is still open: when the site goes back to 1.6.x, the released code of 1.6.x takes the state of that page,
  also of a student who signed out here.
- With a page of 1.5.0 that is still open: the student signs out there, then imports a copy there, and then the site goes back and
  forward. Both marks are written again, so the progress of that student in this version can return, with the sign-in, or become the
  backup.
- With a page of 1.5.0 that is still open: in about 1 of 16,000 histories an older copy that was imported on that page is not taken.
  This part of the code is that of 1.6.1.
- With a page of 1.5.0 that is still open and used after the site went back: there is one place for a backup, so the practice of this
  version can lose it to the backup of that page (1 of 5,000 histories of the kind "back").
- A student signs in without any progress and saves nothing; the site goes back and forward. The student has to sign in again.
