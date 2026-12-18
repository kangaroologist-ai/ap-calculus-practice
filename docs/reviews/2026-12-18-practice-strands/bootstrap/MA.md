# MA draft: progress, mastery, scheduling, storage, migration and transfer

Commit `7b971bf`, version 1.4.0, progress format 3, compact profile 4. `PQ` = 2026-10-21-practice-quality, `IV` = 2026-09-27-iphone-viewport-storage, used only in the two history sections.

### MA-1 Mastery estimate, pass, Ready and repair

Status: implemented

Requirements:
- Each skill has a mastery estimate (the chance the student applies the skill correctly); an unseen skill starts at a value set by its level. *Accept:* tests/mastery.test.ts, "raises a single skill by K(1 − m) in logit space". *From:* 2026-10-21-practice-quality S4. Code: src/mastery.ts:7, src/progress.ts:171
- Every recorded question updates each enabled skill it uses, in logit space: full step for the primary skill, half for the others, step shrinking with earlier primary questions down to a floor. *Accept:* tests/mastery.test.ts, "uses half the step for component skills and decays K with observations". *From:* 2026-10-21-practice-quality S4. Code: src/mastery.ts:20-24, src/mastery.ts:63-88
- A wrong combined answer lowers the lowest estimate most. *Accept:* tests/mastery.test.ts, "blames the lowest estimate most on a wrong combined answer". *From:* 2026-10-21-practice-quality S4. Code: src/mastery.ts:83
- A skill passes at the pass threshold, and stays passed. One first-try correct answer passes a level 1 or 2 skill; level 3 and up need two. *Accept:* tests/mastery.test.ts, "passes L1 and L2 after one correct answer but L3+ only after two". *From:* 2026-10-21-practice-quality G5, S4. Code: src/mastery.ts:15, src/progress.ts:284
- A passed skill is Ready at the Ready threshold (owner chose 85 percent), and stays Ready. *Accept:* tests/progress.test.ts, "keeps a passed basic line and unlocked level after a mixed-line miss". *From:* 2026-10-21-practice-quality L4. Code: src/mastery.ts:16, src/progress.ts:285
- A passed skill below the weak threshold enters repair ("Rebuilding") until it is back at the pass threshold. A skill that never passed does not enter repair. *Accept:* tests/progress.test.ts, "starts repair only after a miss takes the estimate below 60%". *From:* 2026-10-21-practice-quality S4. Code: src/mastery.ts:17, src/mastery.ts:92
- A first correct answer without a hint is good; a wrong answer or a teaching hint is not good. A question records at most once; invalid or inconclusive answers record nothing. *Accept:* tests/progress.test.ts, "counts rule help before submission as assisted Again, not independent mastery". *From:* 2026-10-21-practice-quality S4. Code: src/progress.ts:240-246, src/progress.ts:332
- A saved skill with no mastery value is seeded on first read: Ready 0.92, passed 0.82, repair 0.55, else the level start value. *Accept:* tests/mastery.test.ts, "seeds old line states in the Spec order". *From:* 2026-10-21-practice-quality S4, S7. Code: src/mastery.ts:37-47, src/progress.ts:171-183

Flow (status: draft):

Trigger: the student submits a first answer, or opens a hint.
1. The app decides good or not good and records the question once. Code: src/progress.ts:233-246
   - Failure: an invalid or inconclusive verdict, or an already recorded question, changes nothing. Code: src/progress.ts:240
2. The app updates the mastery of each enabled skill the question uses. Code: src/progress.ts:269-289
3. The app sets passed, Ready and repair flags, then raises the unlocked level. Code: src/progress.ts:284-289, src/progress.ts:329
States: not started → learning → passed → Ready; passed → repair → passed
Result: updated skill state, unlocked level and update time.
Earlier live checks: none (simulation and unit tests only)
Branches: yes: good or not; above or below each threshold

```mermaid
flowchart TD
A[Student submits first answer or hint]
B{Valid verdict, not yet recorded?}
Z[Nothing changes]
C[Record question once]
D[Update mastery of each enabled skill]
E{Estimate at or above pass threshold?}
F[Set passed flag]
G{Estimate at or above Ready threshold?}
H[Set Mixed passed]
I{Passed and below repair limit?}
J[Set repair flag]
K[Raise unlocked level]
A-->B
B-->|no|Z
B-->|yes|C
C-->D
D-->E
E-->|yes|F
E-->|no|I
F-->G
G-->|yes|H
G-->|no|I
H-->I
I-->|yes|J
I-->|no|K
J-->K
```

Shared with other features: `Progress`, `SkillState` (src/progress.ts:39-76); `Question.primarySkill`, `requiredSkills`; `Config.disabledFamilies` (teacher configuration area).

Not doing, or rejected:
- Diagnostic checks of Ready prerequisites after a miss, and the two-correct rebuild rule - replaced by the estimate. *From:* 2026-10-21-practice-quality G3, G4

### MA-2 FSRS scheduling and review dates

Status: implemented

Requirements:
- Review timing uses `ts-fsrs` 5.4.2 (FSRS-6.0): target retention 0.9, maximum interval 180 days, no fuzz, short-term steps on. *Accept:* tests/progress.test.ts, "creates an unmastered progress snapshot with the locked scheduler identity". *From:* 2026-10-21-practice-quality S4. Code: src/progress.ts:24-31
- The primary skill's card updates once per recorded question, only when the card is due: Good for a good answer, Again otherwise. *Accept:* tests/progress.test.ts, "records one unassisted due answer as one Good FSRS review". *From:* 2026-10-21-practice-quality S4. Code: src/progress.ts:259-268
- A good combined question also gives each due component skill one Good review. *Accept:* no test found; check by hand. *From:* 2026-10-21-practice-quality L5. Code: src/progress.ts:290-302
- The path shows each reviewed skill's next review time. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: src/main.ts:449

Flow (status: draft):

Trigger: a question is recorded (MA-1).
1. At or after the due time, the app asks FSRS for the next card and stores it. Code: src/progress.ts:260-268
2. For a good combined question, the same for each due component card. Code: src/progress.ts:291-302
States: FSRS states 0 to 3 (new, learning, review, relearning)
Result: a new `due` time on each updated card.
Earlier live checks: none
Branches: no

Shared with other features: card fields are in the progress code (MA-8) and the online copy (accounts area).

### MA-3 Level unlock, prerequisites and the path view

Status: implemented

Requirements:
- The unlocked level starts at the teacher's `initialUnlockedLevel`; a higher teacher level gives no mastery to any skill. *Accept:* tests/progress.test.ts, "does not synthesize mastery merely because initialUnlockedLevel is higher". *From:* the code (bootstrap). Code: src/progress.ts:116-125, src/progress.ts:193-194
- The next level opens when every enabled skill of the level has passed; a level with all skills disabled is skipped; an open level never closes. *Accept:* tests/progress.test.ts, "unlocks the next level when every enabled basic line has passed", "skips a fully disabled level without treating its skills as mastered", "keeps an already unlocked level open after a later error". *From:* 2026-10-21-practice-quality S4, S8. Code: src/progress.ts:193-202
- A skill opens for new work when its level is unlocked and each prerequisite passed; a disabled prerequisite never blocks. *Accept:* no test found for the disabled case; check by hand. *From:* 2026-10-21-practice-quality S8. Code: src/progress.ts:168-169, src/progress.ts:203-205
- Mixed work for a skill opens after its Basic line passed and one Mixed template has its prerequisites met. *Accept:* tests/progress.test.ts, "chooses basic, mixed, repair, and due-review roles with their branch reasons". *From:* 2026-10-21-practice-quality S4. Code: src/progress.ts:206-212
- The path lists each level with a title and "N of M skills ready", "Locked · preview skills" or "Not included" (all skills disabled). Skill status reads "Locked", "Ready", "Rebuilding", "Basic ✓ · NN%", "Learning · NN%" or "Not started". *Accept:* tests/app.spec.ts, "path uses singular skill counts and shows a level with no enabled skill as a plain row". *From:* 2026-10-21-practice-quality S4 (status text), L12. Code: src/main.ts:436-451

Flow (status: draft):

Trigger: a question is recorded or chosen.
1. The app raises `unlockedLevel` while all enabled skills of the level have passed, up to level 6. Code: src/progress.ts:193-201
States: level locked → unlocked (never back)
Result: more skills open to selection.
Earlier live checks: none
Branches: no

Shared with other features: skill catalog, levels, prerequisites (`src/catalog.ts`); `Config.initialUnlockedLevel`, `disabledFamilies` (teacher configuration area).

### MA-4 Choosing the next question

Status: implemented

Requirements:
- The app takes the first rule that has an open template: (1) targeted Basic work for a skill in repair after two other questions, highest estimate first; (2) due review of a passed skill not in repair, earliest due first (Mixed when open, else Basic); (3) one turn in three, Mixed for a passed, not Ready skill; (4) new Basic work in catalog order; (5) Mixed for another passed, not Ready skill; (6) any other due card, at least 60 seconds after its last review. *Accept:* tests/progress.test.ts, "chooses basic, mixed, repair, and due-review roles with their branch reasons". *From:* 2026-10-21-practice-quality S4 (Mixed phase set during T3). Code: src/progress.ts:395-474
- When no rule gives a question, practice pauses and the page shows "All caught up" until a card is due. *Accept:* tests/progress.test.ts, "pauses rather than recycling Ready skills before due, but reviews them when due". *From:* README 连对与今日题数 (no task document found). Code: src/progress.ts:475, src/main.ts:670-683
- Finishing a question raises the sequence number, and adds one to the other-questions count of each skill in repair. A skip that was not recorded counts as skipped and sets the streak to 0. *Accept:* tests/activity.test.ts, "skipping breaks streak without counting an answer and no session limit terminates practice". *From:* the code (bootstrap). Code: src/progress.ts:477-498

Flow (status: draft):

Trigger: the student starts practice or finishes a question.
1. The app raises the unlocked level and lists the enabled skills at or below it. Code: src/progress.ts:352-357
2. The app tries the six rules in order. Code: src/progress.ts:395-474
   - Failure: with no result it throws `PRACTICE_PAUSE`; the session ends and "All caught up" shows. Code: src/progress.ts:475, src/main.ts:680-683
3. The app adds the question to the recent list. Code: src/progress.ts:385-388
States: chosen → answered → recorded → closed; or paused
Result: a question with a reason, or a paused session.
Earlier live checks: none
Branches: yes: six rules, pause

```mermaid
flowchart TD
A[Start practice or finish question]
B[Raise unlocked level, list enabled skills]
C{Rule 1: repair work open?}
D{Rule 2: due review open?}
E{Rule 3: Mixed turn, one in three?}
F{Rule 4: new Basic work open?}
G{Rule 5: Mixed for passed skill?}
H{Rule 6: other due card?}
Q[Question with reason]
P["All caught up, practice paused"]
A-->B
B-->C
C-->|yes|Q
C-->|no|D
D-->|yes|Q
D-->|no|E
E-->|yes|Q
E-->|no|F
F-->|yes|Q
F-->|no|G
G-->|yes|Q
G-->|no|H
H-->|yes|Q
H-->|no|P
```

Shared with other features: question generation (`src/questions.ts`, `src/templates.ts`); the `Session` object (practice session area).

### MA-5 Streak and practice-day counts

Status: implemented

Requirements:
- The streak ("in a row") adds one for each first correct answer without a hint; a first wrong answer, a hint or a skip sets it to 0; a retry, invalid or inconclusive answer changes nothing. *Accept:* tests/activity.test.ts, "counts first answers once, never retries, invalid input, or inconclusive results". *From:* README 连对与今日题数 (no task document found). Code: src/progress.ts:246, src/progress.ts:483-485
- "Practiced today" counts each recorded question once per local calendar day of the device; the app keeps 31 days. *Accept:* tests/activity.test.ts, "uses local calendar days, retains at most 31, and exports both counters exactly". *From:* README 连对与今日题数. Code: src/progress.ts:226-258, src/main.ts:506
- Both counters are in the exported snapshot. An old snapshot without them reads as zero; a malformed or far-future day key is refused. *Accept:* tests/activity.test.ts, "accepts old snapshots without activity counters and rejects malformed new counters". *From:* README 连对与今日题数. Code: src/migrate.ts:330-350, src/transfer.ts:46-51

Flow (status: draft):

Trigger: a question is recorded (MA-1).
1. The app updates `streak` and the day count. Code: src/progress.ts:246-258
States: none
Result: the header shows "N in a row" and "N practiced today".
Earlier live checks: none
Branches: no

Shared with other features: the practice header and the streak celebration (practice screen area; src/main.ts:491-512).

### MA-6 Local storage, saving and the storage-failure screen

Status: implemented

Requirements:
- Progress and the current session live in IndexedDB database `derivative-studio`, store `state`, keys `current`, `backup`, `pre-migration`, `account`. The old name is kept so that old records survive the rename. *Accept:* tests/storage.test.ts, "saves and loads the current state through the storage adapter". *From:* README 项目改名与旧进度. Code: src/storage.ts:6-12
- The app saves 150 ms after a change, when the page is hidden, and at page close. *Accept:* no test found for the 150 ms debounce; check by hand. *From:* the code (bootstrap). Code: src/main.ts:253-255, src/main.ts:380-382
- After saved progress opens, the app asks the browser once for persistent storage without delaying the first screen; an error counts as "not granted". *Accept:* tests/storage.test.ts, "returns false instead of throwing when persist rejects" (and four neighbouring cases). *From:* 2026-10-21-practice-quality S5, L6. Code: src/storage.ts:41-53, src/main.ts:1792
- If saved progress does not open within 5 seconds, or fails, the page shows "We couldn’t open your saved progress." with a Reload button and a secondary "Continue without saving"; it never enters a temporary session by itself. *Accept:* tests/app.spec.ts, "when opening saved progress ${failure}, practice asks for a reload". *From:* 2026-09-27-iphone-viewport-storage S3, G1. Code: src/main.ts:1748-1763, src/main.ts:1788-1799
- In a temporary session nothing is written, the notice reads "Temporary session: export progress before leaving.", and import is refused. A save that fails in use also turns on the temporary session with "Storage is unavailable. You can keep practicing, but export your progress before leaving." *Accept:* tests/app.spec.ts, "when opening saved progress ${failure}, practice asks for a reload" (checks the notice). *From:* 2026-09-27-iphone-viewport-storage S3. Code: src/main.ts:361-376, src/main.ts:413

Flow (status: draft):

Trigger: the student opens the page.
1. The app loads the practice configuration, then reads local state within the timeout. Code: src/main.ts:1775-1792
   - Failure: timeout or error shows the reload screen; Reload reloads; "Continue without saving" starts a temporary session. Code: src/main.ts:1758-1763, src/main.ts:1793-1799
2. The app validates and migrates the saved state (MA-7) and writes it back if it changed. Code: src/main.ts:1801-1807
   - Failure: any thrown error shows "We couldn’t open practice." and "Your saved progress has not been changed." with Try again. Code: src/main.ts:1866-1868
3. With no saved state the app starts fresh progress. Code: src/main.ts:1808
States: opening → ready | reload screen → temporary
Result: the first screen.
Earlier live checks: 2026-09-27-iphone-viewport-storage, Acceptance row S3: no real-device failure could be triggered; accepted by test.
Branches: yes: saved or none; failure or not

```mermaid
flowchart TD
A[Student opens page]
B[Load configuration, read local state]
C{Opens within timeout?}
R["Reload screen shown"]
T{Student choice}
D[Reload page]
U[Start temporary session]
E[Validate and migrate saved state]
F{Saved state valid?}
X["Could not open practice, Try again"]
G{Saved state exists?}
H[Start fresh progress]
I[First screen]
A-->B
B-->C
C-->|no|R
R-->T
T-->|Reload|D
T-->|Continue without saving|U
C-->|yes|G
G-->|no|H
G-->|yes|E
E-->F
F-->|no|X
F-->|yes|I
H-->I
U-->H
```

Shared with other features: the account record in the same store; `loadState`, `saveState`, `replaceState`, `saveBackup` also serve sync and the conflict prompt (accounts area); `STORAGE_TIMEOUT_MS` also limits sign-out (src/main.ts:343-349).

### MA-7 Migration of old progress

Status: implemented

Requirements:
- Every entry (start-up, backup restore, DSP1 and DSP2 import) goes through `migrateProgress`: it checks the identity (curriculum, scheduler, algorithm, FSRS parameters) for the stated format, migrates by steps, stamps the current identity and validates. *Accept:* tests/migrate.test.ts, "migrates all frozen v1 progress inputs to format 3". *From:* 2026-10-21-practice-quality S7. Code: src/migrate.ts:263-289, src/storage.ts:60-77
- An unknown identity or different FSRS parameters is refused ("Unsupported review settings. No progress was changed.") and nothing changes. *Accept:* tests/migrate.test.ts, "rejects current-format data with a stale identity". *From:* 2026-10-21-practice-quality S7. Code: src/migrate.ts:61-83
- A newer format is refused with "Reload the page to update, then try again." *Accept:* tests/migrate.test.ts, "reports data from a newer format with an update instruction". *From:* 2026-10-21-practice-quality S7. Code: src/migrate.ts:273-277
- v1 to v2: a Ready skill becomes Basic passed (`legacy`) with a fresh Mixed line; a skill that was Ready in its evidence window, or sits below the unlocked level, keeps Basic passed; cards, streak, days, queues and unlocked level carry over; a saved v1 session is dropped. *Accept:* tests/migrate.test.ts, "maps a v1 Ready skill to a legacy-passed basic line and a fresh mixed line". *From:* the v1-to-v2 task (not read); README 在设备之间迁移. Code: src/migrate.ts:174-204, src/storage.ts:71
- v2 to v3: mastery is seeded from the lines, the diagnostic queue is cleared, and the unlocked level rises to the level of every Basic-passed skill. *Accept:* tests/migrate.test.ts, "seeds mastery and line flags from the frozen format-2 local state". *From:* 2026-10-21-practice-quality S7. Code: src/migrate.ts:206-251
- A migration that changes the stored state commits in one transaction: the original goes to `pre-migration` when the format upgraded or none exists, and the new state goes to `current`. `pre-migration` is separate from the manual `backup`. *Accept:* tests/storage.test.ts, "replaces pre-migration only for a format upgrade and leaves backup alone". *From:* 2026-10-21-practice-quality S7. Code: src/storage.ts:78-91, src/main.ts:1801-1807

Flow (status: draft):

Trigger: the app opens saved state, restores a backup or decodes a code.
1. The app reads the format version and checks the identity for it. Code: src/migrate.ts:270-278
   - Failure: invalid data, unsupported identity, unsupported settings, or a newer format each show their own message and change nothing. Code: src/migrate.ts:264-277, src/migrate.ts:65-83
2. The app runs v1 to v2, then v2 to v3. Code: src/migrate.ts:281-286
3. The app stamps the current identity and validates. Code: src/migrate.ts:287-288
States: format 1 → 2 → 3
Result: format 3 progress.
Earlier live checks: none
Branches: yes: by starting format

```mermaid
flowchart TD
A[Open saved state, restore, or decode]
B{Format valid and not newer?}
C{Identity known and settings match?}
Z[Message shown, nothing changes]
D{Starting format 1?}
E[Migrate v1 to v2]
F[Migrate v2 to v3]
G[Stamp current identity, validate]
H[Format 3 progress]
A-->B
B-->|no|Z
B-->|yes|C
C-->|no|Z
C-->|yes|D
D-->|yes|E
D-->|no|F
E-->F
F-->G
G-->H
```

Shared with other features: sync and the online copy use the same format (accounts area); compact profiles (MA-8).

### MA-8 Progress code (DSP2, profile 4) and QR export

Status: implemented

Requirements:
- "Export progress" (in "Move your progress") shows a copyable code `DSP2.<checksum>.<body>`; the body is the profile 4 array, zlib level 9, Base64URL. *Accept:* tests/transfer.test.ts, "round-trips a small self-contained progress code". *From:* 2026-10-21-practice-quality S7. Code: src/transfer.ts:80-90, src/compact-progress.ts:360-419
- The snapshot carries FSRS cards, mastery per mille, observation counts, Basic and Mixed lines, unlocked level, streak, practice days, recent fingerprints and update time. It carries no name, account, current question, draft, attempt history or last template. *Accept:* tests/progress.test.ts, "exports progress without current question, draft, or attempt history". *From:* docs/progress-payload-review.md ("不包含的内容"); 2026-10-21-practice-quality S7. Code: src/transfer.ts:16-52
- The QR holds a link `https://ap-calculus-practice.pages.dev/#progress=<payload>`; the payload is in the URL fragment, so the server does not receive it. The app builds the direct link and a denser `DSA2` form, and uses the one with the smaller QR version. *Accept:* tests/compact-progress.test.ts, "keeps the migrated full fixture below 2000 chars in one QR version 30 or lower". *From:* README 在设备之间迁移. Code: src/transfer.ts:135-174, src/transfer.ts:186-205
- Error correction is M when M stays at version 30 or lower, else L. *Accept:* tests/compact-progress.test.ts, "keeps the migrated full fixture below 2000 chars in one QR version 30 or lower". *From:* docs/progress-payload-review.md. Code: src/transfer.ts:175-185
- Only a snapshot that does not fit one QR splits into `DSQ1` frames (at most 700 characters each, at most 188 frames); the screen shows "QR n of N" with Previous and Next. *Accept:* tests/transfer.test.ts, "creates multiple frames for a large but valid progress snapshot". *From:* README 在设备之间迁移. Code: src/transfer.ts:206-212, src/main.ts:1480-1495
- The screen offers Copy code ("Copied." or "Select and copy the code above."), Save QR image (PNG), and the note that the code is a snapshot and anyone with it can read the progress. *Accept:* tests/app.spec.ts, "constant first question: zero, blur, export/import, restore, and damaged code". *From:* README 在设备之间迁移. Code: src/main.ts:1444-1498
- Profiles 1 to 3 and DSP1 stay readable; only profile 4 encodes. Each profile's identity and skill order are frozen. *Accept:* tests/legacy-fixtures.test.ts, "migrates the full v1 snapshot and frozen DSP1 / DSP2 profiles 1, 2 and 3". *From:* 2026-10-21-practice-quality S7. Code: src/compact-progress.ts:7-134, src/compact-progress.ts:422-449
- `scripts/qr-size-audit.ts` measures size, QR version and decode for fixture snapshots and fails if decode changes a snapshot; `scripts/capture-fixtures.ts` froze the committed legacy fixtures once and must not be rerun. *Accept:* run by hand (`node --import tsx scripts/qr-size-audit.ts`); no test runs it. *From:* docs/progress-payload-review.md. Code: scripts/qr-size-audit.ts:24, scripts/capture-fixtures.ts:11-17

Flow (status: draft):

Trigger: the student presses "Move progress", then "Export progress".
1. The app saves current state. Code: src/main.ts:1446
2. The app builds the snapshot, encodes it and splits it into QR frames. Code: src/main.ts:1447-1448, src/transfer.ts:16-52
   - Failure: the modal shows the error text. Code: src/main.ts:1497-1499
3. The app shows the code and draws the QR. Code: src/main.ts:1449-1496
States: closed → code shown → QR frame n of N
Result: a code and one or more QR images.
Earlier live checks: none in the documents read.
Branches: yes: one QR or several frames

```mermaid
flowchart TD
A[Press Move progress, then Export]
B[Save current state]
C[Build snapshot, encode, split into QR frames]
D{Encoding succeeds?}
Z[Modal shows error]
E[Show code]
F{One QR frame?}
G[Draw single QR]
H[Draw QR n of N with Previous and Next]
A-->B
B-->C
C-->D
D-->|no|Z
D-->|yes|E
E-->F
F-->|yes|G
F-->|no|H
```

Shared with other features: `makePortableProgress`, `encodeProgress`, `decodeProgress` also serve sync and `saveBackup` (accounts area); the `#progress=` fragment is read at boot (MA-9).

### MA-9 Import, camera link and QR scan

Status: implemented

Requirements:
- "Import progress" takes a pasted code, a camera scan, or chosen QR images (each at most 10 MB, scaled to at most 1600 px). A review step shows export time, unlocked level, skills started, Basic passed and Ready counts, streak and today's count. *Accept:* tests/app.spec.ts, "cross-context transfer preserves FSRS fields and imports a generated QR image". *From:* README 在设备之间迁移 (no task document found). Code: src/main.ts:1500-1668
- If the snapshot has older activity than the device, the review step warns that importing replaces current progress; histories are never merged. *Accept:* no test found; check by hand. *From:* README 在设备之间迁移. Code: src/main.ts:1655-1668
- "Replace with this progress" saves current state, replaces it, and keeps the old state as `backup`. Importing the same code onto an unchanged imported state does nothing. *Accept:* tests/storage.test.ts, "treats an identical explicit snapshot as idempotent after a prior import". *From:* README 在设备之间迁移. Code: src/main.ts:1669-1690, src/storage.ts:108-132
- A damaged, incomplete or mismatched code or frame is refused with a plain message and changes nothing; frames of different snapshots, conflicting frames, missing frames and a wrong whole-code checksum are refused; a valid preview is cleared when the code changes. *Accept:* tests/transfer.test.ts, "rejects frames from a different transfer session"; tests/app.spec.ts, "valid import preview is cleared before a damaged code is reviewed". *From:* the code (bootstrap). Code: src/transfer.ts:91-134, src/transfer.ts:222-274
- A QR link on a device with no saved state installs the progress and starts practice. With saved state or a temporary session, it opens the import review, and confirming also starts practice. The fragment is cleared from the address bar. A damaged link opens the import screen with an error and changes nothing. *Accept:* tests/progress-link.spec.ts, "camera link restores progress on a fresh device and starts practice", "camera link asks before replacing existing practice and resumes after confirmation", "damaged camera link does not overwrite existing progress". *From:* README 在设备之间迁移. Code: src/main.ts:1776-1779, src/main.ts:1836-1851

Flow (status: draft):

Trigger: the student presses "Import progress", or opens a link with `#progress=`.
1. The student gives a code, scans, picks images or opens a link; the app collects frames until the code is whole. Code: src/main.ts:1500-1566, src/transfer.ts:222-274
   - Failure: a bad frame shows an error in the modal and clears the preview. Code: src/main.ts:1546-1552
2. The app decodes, migrates and validates the code, then shows the review. Code: src/main.ts:1527-1535, src/transfer.ts:91-134
3. On confirm the app replaces local state and keeps the old state as backup. Code: src/main.ts:1669-1690
   - Failure: in a temporary session: "Local storage is unavailable. Import cannot safely replace progress." Code: src/main.ts:1674-1678
States: input → preview → replaced
Result: the new progress is installed; practice starts with a new question.
Earlier live checks: none in the documents read.
Branches: yes: fresh device or saved state; link or manual

```mermaid
flowchart TD
A[Paste, scan, pick images, or open link]
B[Collect frames until code is whole]
C{Frame valid?}
Z[Error shown, preview cleared]
D[Decode, migrate, validate, show review]
E{Link on fresh device?}
F[Install progress, start practice]
G[Student confirms replace]
H{Temporary session?}
Y["Import cannot safely replace progress"]
I[Replace state, keep old as backup]
A-->B
B-->C
C-->|no|Z
C-->|yes|D
D-->E
E-->|yes|F
E-->|no|G
G-->H
H-->|yes|Y
H-->|no|I
```

Shared with other features: `signedInNote()` and the sync controller (accounts area); `boot()` and the `hashchange` listener handle `#progress=` (src/main.ts:1869-1875).

### MA-10 Restore backup and reset

Status: implemented

Requirements:
- "Restore backup" asks first, then swaps `current` and `backup` in one transaction, so a second restore switches back. With no backup: "There is no saved backup to restore." An invalid backup leaves both untouched. *Accept:* tests/storage.test.ts, "swaps current and backup atomically on restore". *From:* README 在设备之间迁移. Code: src/storage.ts:133-156, src/main.ts:1693-1716
- "Reset progress" asks first ("Start fresh?"), keeps the old state as `backup` and starts fresh progress. *Accept:* tests/app.spec.ts, "immediate MathLive draft survives reset and restore". *From:* the code (bootstrap). Code: src/storage.ts:157-167, src/main.ts:1717-1741

Flow (status: draft):

Trigger: the student presses "Restore backup" or "Reset progress" in the footer.
1. The app shows a confirm window. Code: src/main.ts:1693-1700, src/main.ts:1717-1724
2. On confirm the app saves current state, then swaps or resets. Code: src/main.ts:1702-1713, src/main.ts:1728-1739
   - Failure: the modal shows the error and the state does not change. Code: src/main.ts:1711-1713
States: confirm → done
Result: the practice screen with restored or fresh progress.
Earlier live checks: none
Branches: no

Shared with other features: `sync?.localSaved()` (accounts area).

### MA-11 Notice on the old site address

Status: implemented

Requirements:
- On host `ap-derivative-practice.pages.dev` the page shows a notice that the project moved, telling the student to export with Move progress and import at the new address. Old snapshots, including FSRS state, still import. *Accept:* no test found; check by hand. *From:* README 项目改名与旧进度 (no task document found). Code: src/main.ts:413

Flow (status: draft):

Trigger: the page loads on the old host.
1. The page shows the notice above the main content. Code: src/main.ts:413
States: none
Result: a visible notice.
Earlier live checks: none
Branches: no

Shared with other features: export (MA-8) and import (MA-9).

## Spec history conflicts

Compared: 2 task documents (PQ: Grill G1-G10, L1-L12, Spec S1-S8; IV: Grill G1, Spec S1-S4), about 14 items of this area. The v1-to-v2 task (Phase 1 and 2) is not in my reading list.

1. PQ G6 (keep the current levels) → PQ L8, L10, S8 (six skills moved, three combination skills, level 6 off). The path changed after the owner rejected the order. `silent` (L8 does not name G6).
2. PQ G7 (abstract skill at level 4) → PQ L2 (level 5). `named` (L2 is a loop-back on G7).
3. PQ S4 ("Until T7, the compact export does not carry the estimates") → PQ S7 (profile 4 holds the mastery fields). `named` ("Until T7").

Result: 3 candidates: 2 named, 1 silent. IV has no conflict with PQ in this area.

## Drift

- docs/progress-payload-review.md calls profile 3 current (26 skills, `ap-derivatives-1`, `recent` evidence, `lastFailureAt`). src/compact-progress.ts:449 makes profile 4 current (28 skills, mastery, observations, `ap-derivatives-3`). The file's head says its numbers are history.
- docs/progress-payload-review.md says the dense `DSA2` form is tried above 2,250 URL characters. src/transfer.ts:186-205 always builds both and keeps the smaller QR version.
- docs/progress-payload-review.md says `pendingDiagnostics` drives a prerequisite check. No code reads it for scheduling: src/progress.ts:72, :127 keep it, src/migrate.ts:249 clears it, src/compact-progress.ts:417 still stores it. README 掌握度、FSRS 与升级 says the diagnostic rule was cancelled. The field is a dead leftover.

## Unknowns and questions

- README numbers (first product question at 29, 28-skill export of 1,862 characters, 31-L QR) are not checked. The lead can run `node --import tsx scripts/qr-size-audit.ts` and tests/simulation.test.ts.
- The v1-to-v2 task document is not named in my brief. MA-7 and MA-8 point to PQ S7 only. The lead can search `docs/reviews/` for the Phase 1 and 2 tasks.
- No test found for: Good review of a component card, a disabled prerequisite, the recent-fingerprint list, "No enabled skills", the older-snapshot warning, the old-site notice, the 150 ms save. tests/flow.spec.ts:341 fires `visibilitychange`; I did not read its title.
- No real-device check of export, import or QR scan found in PQ or IV. The lead can search `docs/acceptance.md`.
