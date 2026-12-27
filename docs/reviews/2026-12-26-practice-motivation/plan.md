---
task: practice-motivation
phase: implement
scope: ap-calculus-practice (page, icon, service worker), class-live (reminder routes, sending, weekly counts, leaderboard)
branch: claude/project-thread-78xzie in both repositories
version: 1.8.0 (slice 1), 1.9.0 (sounds), 1.10.0 (slices 3 and 4)
commits: [fdd68b6 (slice 1, PR 5; class-live d830ae5, PR 9 and 10), slice 2: PR 6 and 7, slices 3 and 4: 680a7a7 (PR 8; class-live 9536286, PR 13)]
---

# Motivation: check-in, sounds, leaderboard, daily reminder

**The Spec is the page 微积分练习的学习激励 of the website document: https://claude.ai/artifact/CDaLUTnKrhfwGMzF9Ftx7W#a23cfb78-b8e1 (private).** It holds every rule, the owner's words, the refused options and the acceptance steps. This file holds only how it is built and the state. When a rule is wrong or missing: stop that part, tell the thread that keeps the Spec, wait for the page and for the owner's yes.

## Grill (decision log)

| # | Question | Owner's answer | Date (+08) |
|---|---|---|---|
| G1 | Start the code by these rules? | 「照这些规则做」. The card also said: first only one reminder, tried on the owner's iPhone; each release is asked again; if the free plan is not enough, USD 5 a month is asked then | 2026-12-26 20:17 |
| G2 | Release slice 1 | 「上线，我来试」, for this one time | 2026-12-26 21:48 |
| G3 | (the owner opened the site after the release) | 「怎么没有音效？」 So the sounds do not wait for the trial of the reminder: they need no server and no notification. They are built now and released alone, after a question | 2026-12-26 22:24 |
| G4 | Release the sounds and the animation of a correct answer | 「上线，我来试」, for this one time. Released at 23:04. After the trial: 「没问题了。排行榜没上啊？怎么没一次弄完」 | 2026-12-26 22:46, 23:27 |
| G5 | What next | 「先停了，明早看完提醒一口气做完吧」: slices 3 and 4 in one go and one release, after the reminder of the morning | 2026-12-26 23:28 |
| G6 | The reminder on the owner's iPhone | 「通知正常弹出」 | 2026-12-27 07:39 |
| G7 | Release slices 3 and 4 | 「上线，我来试」, for this release only. The question showed the two new sentences and said that classmates see names and counts | 2026-12-27 08:20 |

## Slices

1. **One reminder on a real iPhone.** The Home Screen icon, the sign-in from the icon (it exists since 1.7.0), the switch `Daily reminder` behind the own name, one push at the chosen time. Released alone. If nothing arrives, the work stops and the Spec changes.
2. **Sounds and the livelier correct answer** (version 1.9.0, this repository only).
3. Check-in: 5 correct a day, `Day N`, the 14-day curve, the server learns the day's count. The reminder then says the day, stays away after a check-in and pauses after 5 without practice.
4. `Keep practicing`. The leaderboard, `Show my name on the leaderboard`, the teacher column, the two privacy sentences.

Slices 3 and 4 are released together (version 1.10.0), after one more question to the owner.

### What slice 1 did not do (done in slice 3)

- The server does not know the check-ins, so the text is `Time for today’s 5 questions.`, it comes on a day with practice too, and it does not pause.
- Only the menu behind the name has the switch; the check-in screen does not exist yet.
- An address that the push service has ended switches the reminder off. Slice 3 makes a new one at the start of the page.
- A new sign-in on the same day can bring a second reminder that day: nothing about the device is kept after a sign-out.

## Approach, slice 1

### Server: `class-live`, contract in its `docs/reminders.md`

- **A reminder belongs to one sign-in.** The row has the hash of the first session of the family as its key, with `ON DELETE CASCADE`. Every way in which a sign-in ends deletes that session row, so the address goes in the same statement: own sign-out, the devices page, a new password, a new code, a deleted account, expiry. `src/lib/sessions.ts` does not change.
- **Two tables hold the setting.** `reminders`: the address, the time and the zone of one device. `reminder_times`: the last time that the account chose; it stays, and a new device starts with it.
- **The key pair for the push services** is made by the Worker at the first use and stored in D1. The owner sets no secret. The contact in the signature is the address of the practice site, never an e-mail.
- **Only the four push services are called** (Apple, Google, Mozilla, Microsoft), by host name, over https, without following a redirect. The address comes from a browser, so any other host is refused.
- **One cron, every 5 minutes, at most 20 messages**, also runs the clean-up that ran every hour. It reads the due rows through an index, marks them as sent in one statement, and only then sends. So a run that dies cannot send twice; it can lose one reminder. Only a push service that says it has not taken the message (429, 503) is asked again, for at most 2 hours after the chosen time.
- **The page keeps the time zone right**: a signed-in page whose browser has an address compares the zone when it opens and sends it again when the phone has travelled.
- **The text travels in the push**, encrypted (RFC 8291), in the form of Declarative Web Push. Safari 18.4 and later shows it without any code of the page; every other browser shows it through the service worker.
- Log lines hold counts, status codes and the reason word of the push service. Never an address, a name or an account.

### Page: this repository

- `manifest.webmanifest`, PNG icons and `sw.js`. The service worker shows a push and opens the page. It has no `fetch` handler and keeps nothing: an old copy of the site can never be served from it.
- `src/reminder.ts` holds the decisions without the DOM (which state the row shows, the list of times), `src/reminder-ui.ts` the row and the browser calls. `src/main.ts` only places the row.
- The browser asks for the permission only after a tap on the switch. An iPhone or iPad outside the icon shows the three steps of the mock.

## Approach, slice 2 (sounds)

- `src/sound.ts` holds everything about the sound; `src/main.ts` calls it when a correct verdict is saved, before it paints. The five files are those that the owner heard in the mock, unchanged (`src/sounds/`, 14 kB each, from the owner's own script, no licence of others). They load after the first tap, not with the page.
- Web Audio, one context, opened in the first tap or key press and again after each return to the page. Every tap may resume it, because an iPhone leaves it "interrupted" after the background. Audio session "ambient": the mute switch counts, other music goes on.
- A sound that could only start more than 0.4 s after the answer is dropped, so none comes at a wrong moment.
- The step lives in memory: a new page starts at any step of a scale without a top, so nobody can hear the difference. Nothing goes into the progress or to the server. Only "off" is stored, on the device.
- How often a step plays follows the streak of the site. A corrected answer does not add to it and plays once.
- The motion is a class that only a new verdict sets, so a page that is drawn again does not play it again.
- The countdown stays at 1.5 s (owner, 2026-09-27); the mock has 1.2 s, and the rules of the Spec do not name a new time. `Check answer` keeps its words for the same reason.
- `README.md`, `help.html`, `docs/spec.md` F48, F13.8, F19.6 and `docs/design/DESIGN.md` (direction, P2, 5.1, 5.3, 5.6, 7) changed in the same round.

## Approach, slices 3 and 4

### Counting: `src/streak.ts` (no DOM), kept in the progress

- **One counter for everything.** `recordSolved()` in `src/progress.ts` adds a solved question to the day; the fifth makes the check-in; the same call adds to the week. The old `practiceDays` keep their place and change their meaning from answered to solved.
- The check-in keeps five numbers (days in a row, last day, missed days of that week, longest run, all days), because 31 days of counts cannot say how long a run is. A copy without them gets them from its days, at the first read. So a tab that still runs 1.9.0 can start the progress anew without harm.
- The week keeps the count, the time it got there, and for today how often each skill that is not learned has counted (limit 10).
- The portable code has a new profile 6 for these; profiles 1 to 5 stay readable. Portable format and curriculum do not change.
- `Keep practicing` is a mark on the session, so a session that began on 1.9.0 pauses as before. Its questions have the mark `extra`: the estimate changes, the review card does not.

### Server: `class-live`, contract in its `docs/board.md`

- **The totals travel beside the progress code**, in the same request and the same transaction. A save that is refused (another device was faster) writes no totals; one that comes twice changes nothing. The server does not read the code.
- **The page judges the answers, so a student who writes programs can send any count.** The server refuses only what nobody can do: more than one question in 2 seconds since the week began. A stricter check needs the grading on the server; for a class game that is out of proportion.
- One indexed table per week (`weeks`) serves the boards and the teacher column. Rows stay until the account is deleted.
- **A board never says what it does not show**: no rank of the caller below the places, no number of the others.
- The reminder reads `streaks`: no reminder on a day with a check-in; the day in the text; a pause after 5 without practice. A trigger keeps the day of the last reminder when a sign-in ends, so a new sign-in brings no second one.

### Page

- `src/check-in-ui.ts`, `src/curve.ts`, `src/board-ui.ts` hold the drawing; `src/main.ts` decides when. Both screens lie over the card (`.cover`) and are no dialogs: the question waits under them, and one button leads back.
- The place beside the trophy comes with `/api/me` and with every save, so it costs no request.
- The board first saves what waits, so the last answer counts at once.
- An address that the push service has ended is replaced at the start of the page: the permission is still there, so nothing asks the student.

### Not chosen (slices 3 and 4)

| Option | Why not |
|---|---|
| The server decodes the progress code | It would tie the server to the format of the page, and cost CPU time that the free plan does not have |
| A table with every answer | Millions of rows for a number that the page knows |
| A dialog for the check-in | A dialog dims the page and has a close button; the screen is part of the practice, with one way on |

### Not chosen (slice 1)

| Option | Why not |
|---|---|
| A push library | The Worker needs about 100 lines of WebCrypto; the libraries bring Node parts, and the test vector of the RFC checks our own code |
| A key pair as a GitHub or Cloudflare secret | One more step for the owner; who can read the table can read the addresses beside it anyway |
| A Durable Object alarm for each student | One more storage and class for what one indexed query does |
| Text read from the phone's storage when the push arrives | Safari takes the permission away when the notification comes too late |

## To Do

- [x] **T1** `class-live`: contract, migration `0004`, `src/lib/push.ts`, `src/practice/reminders.ts`, cron. *Verify:* RFC 8291 test vector; signature checked with the public key; every end of a sign-in; not twice a day; limits; rows read. *Owner:* lead.
- [x] **T2** Page: icon, manifest, service worker, row, install steps, stand-in service. *Verify:* unit tests, account browser tests, a real push into Chromium through the DevTools protocol. *Owner:* lead.
- [x] **T3** Review of permissions and data: Opus `high`, only the change and the Spec. *After* T1, T2.
- [x] **T4** Question to the owner: may slice 1 go live. *After* T3 and the checks below.
- [x] **T5** Release (`learn`, then the practice site; done 2026-12-26 22:10), the trial on the owner's iPhone (G6), CPU time read from Cloudflare (11.7 ms for the run that sent one message, the first in a new isolate; 0.7 to 2.9 ms for a run without). The owner's words went to the thread that keeps the Spec.
- [x] **T6** Slice 2: `src/sound.ts`, the speaker, the moment of a correct answer. *Verify:* `tests/sound.test.ts`; the plays recorded in Chromium for six answers in `tests/flow.spec.ts`; reduced motion. *Owner:* lead.
- [x] **T7** Slice 2: screen check and full design review, the question to the owner, the release (2026-12-26 23:04), the owner's trial (G4). *After* T6.
- [x] **T8** `class-live`: `docs/board.md`, migration `0006` (`0005` belongs to another task), `src/practice/board.ts`, totals beside the progress, teacher numbers, reminder rules, sign-up sentence. *Verify:* `test/board.test.ts`, `test/reminders.test.ts`. *Owner:* lead.
- [x] **T9** Counting, profile 6, `Keep practicing`. *Verify:* `tests/streak.test.ts`, `tests/compact-progress.test.ts`, `tests/legacy-fixtures.test.ts`. *Owner:* lead.
- [x] **T10** Page: segments, days, check-in, trophy, board, switch, teacher column. *Verify:* `tests/accounts/motivation.spec.ts`, `tests/motivation.test.ts`, `tests/curve.test.ts`. *Owner:* lead.
- [x] **T11** Review of permissions and data (Opus `high`), screen check and full design review (Sonnet `high`). *After* T8 to T10.
- [ ] **T12** Pull requests, the question to the owner, the release (`learn` with migration `0006` first, then the practice site), the owner's trial with invented accounts, then delete those. *After* T11. Released 2026-12-27 08:47 (`learn` 08:39). The invented classes and accounts were deleted on 2026-12-27 15:00, after the owner's 「现在删掉」. Open: the owner's word on the trial.

Project obligations (ticked for slice 1; slice 2 repeats P3 to P6 in T7, slices 3 and 4 in T11):
- [x] **P1** Standing Spec `docs/spec.md`: add the reminder
- [x] **P3** Screen check of every changed page (desktop, tablet, phone), in the background, by a Sonnet `high` subagent that returns only the problems, each with its screenshot; the lead opens those and judges. **It runs before a pull request is opened and before each release.**
- [x] **P4** `README.md`, `help.html`, version 1.8.0, What's new, `docs/design/DESIGN.md`
- [x] **P5** Full design review by a read-only Sonnet `high` subagent (`docs/design/review-workflow.md`): P0 and P1 at zero before the release
- [x] **P6** Privacy check before each commit here: this repository is public
- [ ] **P7** Only invented students until the owner says start

## Reviews

**Permissions and data (T3)**, Opus `high`, 2026-12-26: no P0, one P1, six P2, five P3. Fixed: the zone of a phone that has travelled (P1); no second try after an unknown outcome; the push service keeps a message only until the 2 hours are over; a new notification makes a sound also when the last one is still there; off deletes the address before anything can refuse; the address of an expired sign-in goes within the hour; at most 10 devices for one account; the switch compares the key; after a failed change the page asks the service what it has; the browser forgets the address after a sign-out; the cache of time zones has an end. Accepted: a new sign-in on the same day can bring a second reminder.

**Screens and design (P3, P5)**, Sonnet `high`, full review, 2026-12-26, 62 screenshots (320, 390, 820, 1280 px, light and dark, Chromium): no P0, no P1, nine P2, sixteen P3.

| Fixed | Not changed, and why |
|---|---|
| Help: the new section stood before "Sign out" and took it over | "your phone's settings" on an Android tablet: the sentence is the owner's; an iPad now reads "iPad's" |
| The reason of a failed switch was below the window on a phone held sideways: now under the row, in its own line | The words of the three steps and the sentence above them: from the mock that the owner approved |
| Without an answer of the service the switch looked "off": now "Try again" | 3 px more space around the row than between the others |
| The time is 16 px on touch devices, so an iPhone does not zoom in | A line that says "saving" during a long wait |
| The icon in step 3 has the colours of the real icon in dark mode too | At 200 % text size the first column of the window is too wide; the desktop scrollbar gap in the window: both older than this change |
| The controls keep the focus while they work; the refusal is read out with the switch; focus ring; pressed state; no sliding when the window opens | |
| Help and roadmap pages do not let Chrome offer an install either; the privacy sentence is exact; README | |

The before/after set of `npm run design:capture` was not made: it needs WebKit, which this machine does not have, and its states did not change. `docs/design/DESIGN.md` 5.7 describes the row.

**Slice 2, screens and design**, Sonnet `high`, full review, 2026-12-26, 66 screenshots (320, 390, 820, 1280 px, light and dark, Chromium) and the live page: no P0, one P1, one P2, nine P3.

| Fixed | Not changed, and why |
|---|---|
| P1: at 200 % text size the speaker left the card: the row wraps now, with a test | Enter on the speaker within 1.5 s of a correct answer does not stop the countdown: the speaker is not part of the answer, and the countdown is an older rule (F12) |
| P2: Check answer stood 2 px above Need a hint? and Skip | |
| The button comes up when the finger slides off, with a second finger, and does not go down for the right mouse button | |
| Next question has its colour at once | |
| Sound: no resume in the background; all missing files are asked for again at the next answer | |
| Words: "it plays twice"; "An iPhone in silent mode plays no sound." | |

Not verified: a real iPhone (mute switch, return from the background, the press), a real Android phone (vibration), the sound by ear in the site. `npm run design:capture` needs WebKit, which this machine does not have.

**Slices 3 and 4, permissions and data**, Opus `high`, 2026-12-27: no P0, no P1, three P2, three P3.

| Fixed | Not changed, and why |
|---|---|
| P2: choosing the copy of another device could leave the count of the other copy on the board: the bound on the speed now looks at the week, not at the last save | P2: a name in Chinese characters is shown whole, on the board of all classes, too. The rule (`shortName`) is that of the class board, and the owner can set a short name for each student. Told to the owner before the release; there are no real students yet |
| P2: a page of 1.9 that is still open could wipe the days and the week: its save gets a conflict once the account has totals, and it asks for a reload | P3: one question can count twice when two tabs show it and the second answers before it has seen the first one's save. A tab looks when it comes to the front, so only a race of milliseconds reaches it |
| P3: two saves in the same millisecond; "Saving…" stayed after the leaderboard with a copy to choose | |

**Slices 3 and 4, screens and design**, Sonnet `high`, full review, 2026-12-27, Chromium (320, 390, 820, 1280 px, phones held sideways, 200 % text; light and dark): no P0, one P1, four P2, four P3.

| Fixed | Not changed, and why |
|---|---|
| P1: over a card with open hints, and on a phone held sideways, Keep going was below the window: the screens have their own height now and scroll into view, with a test | P3: "in a row" for questions beside "Day N": the words of the mock that the owner approved |
| P2: the check-in is read out with the button; the reminder row names itself when the service does not answer; long class names take two lines; 200 % text | |
| P3: "No connection." once; a hidden student's own line; Escape goes back | |

Not verified: a real iPhone and a real Android phone; WebKit and Firefox (not on this machine); the CPU time of a live save and board.

## Acceptance

| Item | Evidence | Result |
|---|---|---|
| One reminder on the owner's iPhone | released 2026-12-26 22:10; came on 2026-12-27 at 7:00, 「通知正常弹出」 | passed |
| Ten correct answers: the sound rises, the tenth plays twice; a wrong one is silent, the next goes on | `tests/flow.spec.ts` "each correct answer sounds one step higher, …" | passed in Chromium; on the owner's iPhone: 「没问题了」 |
| Check-in, days in a row, Keep practicing, leaderboard, teacher column | `tests/accounts/motivation.spec.ts` (14 tests), `tests/streak.test.ts`, the tests of `class-live` | passed in Chromium; the owner's trial with invented accounts: open |
| No movement, scaling or confetti with reduced motion | `tests/flow.spec.ts`, `tests/motion.spec.ts` | passed in Chromium |

Not known before the release: the CPU time of a live run. In `workerd` on this machine one message takes 0.18 ms (300 and 3,000 in a row, 2026-12-26), so 20 messages stay under the 10 ms of the free plan. Live, after the release of 1.10.0 (2026-12-27 08:47 to 14:25, all requests of `learn`): mostly 3 to 6 ms, the highest about 15 ms, no errors. A whole class at the same time is not measured.
