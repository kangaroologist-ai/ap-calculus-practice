---
task: practice-motivation
phase: implement
scope: ap-calculus-practice (page, icon, service worker), class-live (reminder routes, sending)
branch: claude/project-thread-78xzie in both repositories
version: 1.7.0 → 1.8.0 (slice 1)
commits: []
---

# Motivation: check-in, sounds, leaderboard, daily reminder

**The Spec is the page 微积分练习的学习激励 of the website document: https://claude.ai/artifact/CDaLUTnKrhfwGMzF9Ftx7W#a23cfb78-b8e1 (private).** It holds every rule, the owner's words, the refused options and the acceptance steps. This file holds only how it is built and the state. When a rule is wrong or missing: stop that part, tell the thread that keeps the Spec, wait for the page and for the owner's yes.

## Grill (decision log)

| # | Question | Owner's answer | Date (+08) |
|---|---|---|---|
| G1 | Start the code by these rules? | 「照这些规则做」. The card also said: first only one reminder, tried on the owner's iPhone; each release is asked again; if the free plan is not enough, USD 5 a month is asked then | 2026-12-26 20:17 |
| G2 | Release slice 1 | open: asked when it is ready | |

## Slices

1. **One reminder on a real iPhone.** The Home Screen icon, the sign-in from the icon (it exists since 1.7.0), the switch `Daily reminder` behind the own name, one push at the chosen time. Released alone. If nothing arrives, the work stops and the Spec changes.
2. Check-in: 5 correct a day, `Day N`, the 14-day curve, the server learns the day's count. The reminder then says the day, stays away after a check-in and pauses after 5 without practice.
3. Sounds and the livelier correct answer. `Keep practicing`.
4. The leaderboard, `Show my name on the leaderboard`, the teacher column, the two privacy sentences.

Slices 2 to 4 are released together, after a second question to the owner. Their technical part is written here when slice 1 has passed.

### What slice 1 does not do yet

- The server does not know the check-ins, so the text is `Time for today’s 5 questions.`, it comes on a day with practice too, and it does not pause.
- Only the menu behind the name has the switch; the check-in screen does not exist yet.
- An address that the push service has ended switches the reminder off. Slice 2 makes a new one at the start of the page.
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

### Not chosen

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
- [ ] **T4** Question to the owner: may slice 1 go live. *After* T3 and the checks below.
- [ ] **T5** Release (`learn`, then the practice site), the trial on the owner's iPhone, CPU time read from Cloudflare. The owner's words go to the thread that keeps the Spec.

Project obligations:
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

## Acceptance

| Item | Evidence | Result |
|---|---|---|
| One reminder on the owner's iPhone | after the release | open |

Not known before the release: the CPU time of a live run. In `workerd` on this machine one message takes 0.18 ms (300 and 3,000 in a row, 2026-12-26), so 20 messages stay under the 10 ms of the free plan; the live number is read after the first runs.
