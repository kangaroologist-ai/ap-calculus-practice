# Review context: slice 1, one daily reminder (version 1.8.0)

Repository: `/home/user/ap-calculus-practice`, branch `claude/project-thread-78xzie`; the change is the working tree against `origin/main` (`git diff origin/main` plus the untracked files; `git status` lists them). The service behind it is `/home/user/class-live` (`docs/reminders.md`), not part of this review.

Product: AP Calculus practice for high-school students. Phone first, works offline, English interface, with or without an account. Design rules: `docs/design/DESIGN.md` (Chinese). Standing Spec: `docs/spec.md`, features F35, F38, F46, F47.

## What changed

- The account window (select the own name at the top) has a new last line `Daily reminder`: a switch, and next to it a time when it is on.
- On an iPhone or iPad outside the Home Screen icon the switch opens the window `Add the icon first`.
- When the phone or browser refuses notifications, a sentence stands beside the resting switch.
- When the change did not get through, a message stands in the account window.
- Icons and a manifest for the Home Screen; What's new 1.8.0; a section "Daily reminder" in `help.html`.

## The rules that bind (from the owner's Spec)

The student turns it on; the site never asks by itself. The same switch turns it off. 8:00 PM at first; half hours from 7:00 AM to 9:30 PM. At most one a day for each device. Each device has its own switch; the time stays with the account. First slice only: the check-in, sounds, leaderboard and pausing do not exist yet. The names `Daily reminder`, `Add the icon first`, `Not now`, the sentence `Allow notifications in your phone's settings` and the three steps with their icons come from the mock that the owner approved.

## Screenshots

`/tmp/shots/<size>-<scheme>-<state>.png`; sizes `small` (320 px), `phone`, `tablet`, `desktop`; schemes `light`, `dark`; states `off`, `on`, `denied`, `install`, `error`, `home`, `whatsnew`, `help`. All from Chromium with a faked phone where needed. Names are invented.

A server for more shots: see `tests/accounts/reminder.spec.ts` and `tests/helpers/` (run a script of your own with `npx playwright test -c playwright.accounts.config.ts --project=chromium --trace off <file>`; delete that file at the end).

Covered by passing tests: contrast tokens (`tests/contrast.test.ts`), the states of the switch (`tests/accounts/reminder.spec.ts`), version sync. The owner did not allow impeccable's detector.
