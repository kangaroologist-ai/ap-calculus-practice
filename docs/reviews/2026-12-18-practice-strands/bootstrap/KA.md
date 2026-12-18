# KA draft: Student accounts, online save, the teacher page and the server

Only task document of this area: `2026-10-22-accounts` (`docs/reviews/2026-10-22-accounts/plan.md`; Spec S1-S9, Grill G1-G8, A1-A9, L1-L2, R1-R6, T1-T11, P1-P7). Checked against the code at commit `7b971bf`. Test files are in `tests/`.

### KA-1 Student sign-in with a login code

Status: implemented

Requirements:
- A signed-out student sees a "Sign in" button next to Move progress; practice without an account stays the default. *Accept:* `tests/accounts/account.spec.ts` "signs in and shows the student name". *From:* `2026-10-22-accounts` S4, A3. Code: `src/main.ts:400`
- The sheet has one field "Login code", the approved privacy sentence and a "Sign in" button. *Accept:* same test. *From:* `2026-10-22-accounts` S4, S8. Code: `src/main.ts:1304-1310`
- A login code is a prefix of 2-8 capital letters plus 10 random characters of Crockford Base32, shown `PREFIX-XXXX-XXXX-XX`; input ignores case, spaces and hyphens and reads O as 0 and I or L as 1 in the random part only. *Accept:* `tests/account-code.test.ts` "ignores case, whitespace, and hyphens". *From:* `2026-10-22-accounts` S2, G2. Code: `src/account-code.ts:1-2`, `src/account-code.ts:26-33`, `src/account-code.ts:64`
- A code that fails local normalization shows "This code doesn't match a student. Check the code on your slip." under the field (`aria-invalid`) with no server call; the button reads "Signing in…" during the request. *Accept:* `tests/accounts/account.spec.ts` "shows the message for a code that does not exist". *From:* `2026-10-22-accounts` S4, R6 P1-2. Code: `src/main.ts:1321-1343`, `src/account.ts:169-173`
- Failures map to messages: 429 "Too many attempts. Wait 10 minutes, then try again."; offline "You're offline. Connect to the internet, then try again."; other "Online saving is unavailable right now. Try again later."; newer-version copy "Reload the page to update." *Accept:* `tests/account-client.test.ts` "maps HTTP failures to typed errors". *From:* `2026-10-22-accounts` S3, S4. Code: `src/account.ts:72-82`, `src/account.ts:103-130`
- A slip QR opens `/#login=<code>`; the page reads it at boot and on `hashchange`, clears the address bar at once, and opens the sheet with the code filled; if signed in it shows "Already signed in". The fragment never goes to the server. *Accept:* `tests/accounts/account.spec.ts` "a sign-in link fills the code field and leaves the address bar". *From:* `2026-10-22-accounts` S4. Code: `src/main.ts:1765-1774`, `src/main.ts:1433-1443`, `src/main.ts:1867-1874`
- Signed in, the header shows a status (dot and text "Saved online", "Saving…", "Offline: saved on this device", or a stop message; never truncated at 375 and 320 px) and a button "Signed in as <name>"; the footer shows "Signed in as <name>" only; the welcome card says "Your work is saved on this device and online." *Accept:* `tests/accounts/account.spec.ts` "at 390 px the signed-in header is one line without page scroll". *From:* `2026-10-22-accounts` S4, R6 P1-1, P2-3, P2-7. Code: `src/main.ts:390-416`, `src/main.ts:477`, `src/account.ts:90-101`
- At 430 px and below the brand name hides for signed-in students only, and the Move progress label reads "Move". *Accept:* `tests/accounts/account.spec.ts` "at 390 px the brand name shows while signed out". *From:* `2026-10-22-accounts` R6 P2-6, T10b. Code: `src/style.css` (not analysed)
- The account sheet lists name, class, status and last online save, or "Nothing to save yet". *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` S4, R6 P3-10. Code: `src/main.ts:1352-1362`
- The device keeps code, name, class, prefix and the sync mark (revision, `updatedAt`) in IndexedDB database `derivative-studio`, store `state`, key `account`; a temporary session (storage failed) does not write it; a stored account starts a sync at boot. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` S4. Code: `src/storage.ts:16-24`, `src/main.ts:358-360`, `src/main.ts:1810-1861`

Flow (status: draft):

Trigger: the student selects "Sign in" or opens a slip QR link.
1. The sheet opens; a QR link fills the field. Code: `src/main.ts:1304`, `src/main.ts:1442`
2. The student submits; the code is normalized locally. Code: `src/main.ts:1323`
   - Failure: the "doesn't match" message appears; no request. Code: `src/main.ts:1323-1327`
3. `POST /api/session` sends the code in the JSON body only. Code: `src/account.ts:133-150`, `src/account.ts:169-173`
   - Failure: the matching message appears under the field. Code: `src/main.ts:1337-1342`
4. The account is saved, the sheet closes, `afterSignIn` applies the first-sign-in table (KA-2). Code: `src/account.ts:523-558`, `src/main.ts:1333-1336`

States: signed out → signing in → signed in
Result: the header shows the name and the sync status.
Earlier live checks: `2026-10-22-accounts` P6 (2026-10-22, live sign-in on two browsers). P5 (iPhone check) is open.
Branches: yes: the first-sign-in table of KA-2 decides what happens to local progress.

```mermaid
flowchart TD
  A["Student opens sheet or QR link"] --> B["QR link fills the field"]
  B --> C["Student submits code"]
  C --> D{"Code valid locally?"}
  D -->|no| E["Show doesn't-match message"]
  D -->|yes| F["POST session, code in body"]
  F --> G{"Server answers ok?"}
  G -->|no| H["Show matching message"]
  G -->|yes| I["Save account, close sheet"]
  I --> J["Apply first-sign-in table"]
```

Shared with other features: IndexedDB `state` keys (`current`, `backup`, `pre-migration`, `account`) in `src/storage.ts`; `src/account-code.ts` (also server and script); the `#progress=` import link in the same `boot()` (`src/main.ts:1776`).

Not doing, or rejected:
- Email accounts; two fields; locking a code to a device - one code, a key not a lock. *From:* `2026-10-22-accounts` G2, Recon.

### KA-2 Online save and sync

Status: implemented

Requirements:
- Local IndexedDB stays the primary store; the online copy is a DSP2 progress code stored as text with a server revision, never decoded by the server. *Accept:* `tests/functions/progress.test.ts` "saves the first copy into an empty account". *From:* `2026-10-22-accounts` S1, R3. Code: `functions/api/progress.ts:57-63`
- "Changed" means `progress.updatedAt` differs from the mark; a draft or current-question save does not count; copy order uses the server revision, never device clocks. *Accept:* `tests/sync.test.ts` "does not trust device clocks: an older updatedAt online still counts as newer". *From:* `2026-10-22-accounts` S5, R3. Code: `src/sync.ts:52-66`
- After an earlier sync: same revision unchanged = nothing; same revision changed = upload; newer revision unchanged = download with no prompt; newer revision changed = prompt (adopt when copies are equal). *Accept:* `tests/sync.test.ts` "newer revision, changed: prompt". *From:* `2026-10-22-accounts` S5, A1. Code: `src/sync.ts:62-65`
- First sign-in on a device: empty account and no local progress = nothing; empty account with local progress = upload; account with progress and none local = download; both = prompt (adopt when equal). An account the teacher emptied takes this device's progress. *Accept:* `tests/sync.test.ts` "account with progress, progress here: prompt". *From:* `2026-10-22-accounts` S5, A2, T2. Code: `src/sync.ts:57-61`
- Equal copies compare the encoded progress at one shared export time; "no learning progress" means `sequence` 0 and no skills. *Accept:* `tests/sync.test.ts` "ignores the export time of a round trip". *From:* `2026-10-22-accounts` S5. Code: `src/sync.ts:37-48`
- After a change the page waits 5 s with no new change, then saves once; answer and Next within the wait make one save. *Accept:* `tests/sync.test.ts` "makes the answer and Next of one question one save". *From:* `2026-10-22-accounts` L2, S5. Code: `src/sync.ts:84`, `src/sync.ts:116-127`
- One server call runs at a time; a change during a save waits for one later save. *Accept:* `tests/sync.test.ts` "never runs two saves at once". *From:* `2026-10-22-accounts` T3. Code: `src/account.ts:275-282`, `src/sync.ts:90-127`
- On `visibilitychange` to hidden and on `pagehide`, a waiting change is saved at once with `keepalive`. *Accept:* `tests/sync.test.ts` "flush saves a waiting change now with keepalive". *From:* `2026-10-22-accounts` S5, R5. Code: `src/main.ts:248-256`, `src/main.ts:1743-1747`, `src/account.ts:474-479`
- Status is "Saving…" while a save waits or runs, "Offline: saved on this device" when the browser is offline or a request fails; the `online` event retries; practice continues offline. *Accept:* `tests/account-client.test.ts` "goes offline and retries with the waiting change when the network returns". *From:* `2026-10-22-accounts` S5, A4. Code: `src/account.ts:461-472`, `src/main.ts:257`
- After a 401 on a save the sync stops with "This code no longer works. Ask your teacher for a new one." and local progress stays; a copy from a newer site version stops it with "Reload the page to update." *Accept:* `tests/account-client.test.ts` "stops after a 401 and keeps this device progress". *From:* `2026-10-22-accounts` S5, A5. Code: `src/account.ts:305-319`
- A silent download keeps the old local backup; only a copy replaced by the student's choice becomes the backup. *Accept:* `tests/account-client.test.ts` "keeps the backup on a silent download and replaces it only on a chosen one". *From:* `2026-10-22-accounts` T3r. Code: `src/account.ts:321-338`
- A sync response that arrives after a save moved the mark is discarded and asked again. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/account.ts:504-507`
- Signed in, the Reset, Import and Restore backup confirmations add "You're signed in, so your online progress changes too." *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` S5. Code: `src/main.ts:1299-1303`

Flow (status: draft):

Trigger: progress changes, the page opens with a stored account, the page hides, or the browser goes online.
1. `persist()` stores locally, then `localSaved()` shows "Saving…" and requests a save if `updatedAt` changed. Code: `src/main.ts:361-378`, `src/account.ts:461-466`
2. After 5 s of quiet one `PUT /api/progress` runs with the last revision. Code: `src/sync.ts:116-127`, `src/account.ts:419-445`
   - Failure: the status becomes "Offline: saved on this device"; the next change or the `online` event retries. Code: `src/account.ts:305-319`
3. A saved answer stores the new revision and `updatedAt`; status "Saved online". Code: `src/account.ts:441-444`
4. A 409 answer goes through the decision table. Code: `src/account.ts:433-439`

States: saved → saving → saved | offline | stopped
Result: both copies agree, or the conflict prompt opens (KA-3).
Earlier live checks: `2026-10-22-accounts` P6 (2026-10-22: device A saved 8 s after the answer, device B got the progress).
Branches: yes: the two decision tables choose none, adopt, upload, download or prompt.

```mermaid
flowchart TD
  A["Progress changes"] --> B["Store locally, show Saving"]
  B --> C["Wait 5 s of quiet"]
  C --> D["PUT progress with last revision"]
  D --> E{"Request result?"}
  E -->|failure| F["Offline status, retry later"]
  E -->|saved| G["Store revision, Saved online"]
  E -->|409| H["Run decision table"]
  H --> I{"Table action?"}
  I -->|prompt| J["Open conflict prompt"]
  I -->|other| K["Apply none, adopt, upload or download"]
```

Shared with other features: `Progress.updatedAt`, `makePortableProgress`, `encodeProgress`, `decodeProgress` (`src/transfer.ts`, DSP2); `replaceState` and `backup` in `src/storage.ts`; Move progress.

Not doing, or rejected:
- Ordering by device clock - clocks can be wrong. *From:* `2026-10-22-accounts` R3.
- A save at most once per 20 s - replaced by one save per question. *From:* `2026-10-22-accounts` L2.
- Merging two histories. *From:* `2026-10-22-accounts` S5.

### KA-3 Two-copies conflict prompt

Status: implemented

Requirements:
- When both sides changed and the copies differ, "Two copies of your progress" shows "This device" and "Online copy": last practice ("Unknown" when no time), unlocked level, skills started. *Accept:* `tests/accounts/account.spec.ts` "offline changes on two devices open the conflict prompt and restore the backup". *From:* `2026-10-22-accounts` S5. Code: `src/main.ts:1399-1405`
- "Use the online copy" and "Keep this device's copy"; the losing copy goes to the local backup and "Restore backup" brings it back. *Accept:* same test. *From:* `2026-10-22-accounts` S5, T3r. Code: `src/main.ts:1413-1431`, `src/account.ts:560-601`
- The prompt does not say which copy is newer. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` R6 item 15. Code: `src/main.ts:1404`
- A prompt closed with the close button stays unresolved until the next sync event; no data is lost. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` T3r. Code: `src/main.ts:1399-1432`

Flow (status: draft):

Trigger: the decision table returns "prompt" (after a sync, a 409 save, or the sign-out save).
1. The sheet opens. Code: `src/account.ts:388-414`
2. "Use the online copy" downloads and replaces local progress. Code: `src/account.ts:560-571`
3. "Keep this device's copy" saves the device copy on the online revision. Code: `src/account.ts:573-601`
   - Failure: the message from `signInFailureMessage` shows. Code: `src/main.ts:1417-1430`

States: prompt open → resolved
Result: one copy remains; the other is in the local backup.
Earlier live checks: none found.
Branches: yes: two student choices.

```mermaid
flowchart TD
  A["Decision table returns prompt"] --> B["Open conflict sheet"]
  B --> C{"Student choice?"}
  C -->|online| D["Download, replace local progress"]
  C -->|device| E["Save device copy on online revision"]
  D --> F{"Call failed?"}
  E --> F
  F -->|yes| G["Show failure message"]
  F -->|no| H["One copy remains, other in backup"]
```

Shared with other features: the `backup` key and "Restore backup" (`src/main.ts:1697`).

Not doing, or rejected:
- A "newer" hint - clocks are not trusted. *From:* `2026-10-22-accounts` R6 item 15.

### KA-4 Sign out

Status: implemented

Requirements:
- The account sheet has a subtle "Sign out" under "Signing out saves your progress online, then removes it from this device." *Accept:* `tests/accounts/account.spec.ts` "sign out clears the code and this device's progress". *From:* `2026-10-22-accounts` S4, A7, R6 P2-8. Code: `src/main.ts:1361`
- Sign out always sends one online save, then removes `current`, `backup`, `pre-migration` and `account` from IndexedDB and shows a fresh state; clearing is limited to 5 s and skipped in a temporary session. *Accept:* `tests/account-client.test.ts` "saves once more before signing out even when nothing changed". *From:* `2026-10-22-accounts` A7. Code: `src/account.ts:657-696`, `src/storage.ts:25-35`, `src/main.ts:344-357`, `src/main.ts:1748`
- Offline: it stops with "You're offline. Your latest progress isn't saved online yet. Connect to the internet, then sign out." *Accept:* `tests/accounts/account.spec.ts` "offline sign out keeps the account and progress on this device". *From:* `2026-10-22-accounts` A7. Code: `src/account.ts:83-84`, `src/account.ts:676-677`
- Practice waits while sign out runs. *Accept:* `tests/accounts/account.spec.ts` "practice waits while sign out saves, then sign out finishes". *From:* `2026-10-22-accounts` T3. Code: `src/main.ts:1366-1381`
- A change during the sign-out save keeps the device state and shows "Your progress changed while signing out, so it's still on this device. Sign out again to finish." *Accept:* `tests/account-client.test.ts` "does not clear progress that changed while the sign-out save was pending". *From:* `2026-10-22-accounts` T3. Code: `src/account.ts:87-88`, `src/account.ts:672-675`
- When the teacher replaced the code and the device has unsaved changes, sign out refuses with an export-first message; the button becomes "Remove progress and sign out" and the next press removes the progress. *Accept:* `tests/account-client.test.ts` "keeps a stopped account when its dead code cannot save local changes". *From:* `2026-10-22-accounts` T3r. Code: `src/account.ts:85-86`, `src/account.ts:670-671`, `src/main.ts:1386-1390`
- A conflict during the sign-out save opens the prompt and does not clear. *Accept:* `tests/account-client.test.ts` "opens the conflict prompt when the sign-out save sees a newer copy". *From:* `2026-10-22-accounts` T3r. Code: `src/account.ts:625-641`

Flow (status: draft):

Trigger: the student selects "Sign out".
1. Practice is blocked and the waiting save is cancelled. Code: `src/main.ts:1366-1375`, `src/account.ts:660-662`
2. One online save runs. Code: `src/account.ts:603-653`
   - Failure: offline or a dead code shows its message and keeps everything. Code: `src/account.ts:670-677`
3. The account is detached, storage is cleared, a fresh state renders. Code: `src/account.ts:678-691`, `src/main.ts:1394-1396`
   - Failure: the account is restored and "Could not clear this device. Try again." shows. Code: `src/account.ts:681-687`

States: signed in → signing out → signed out | blocked
Result: the device holds no code and no progress of the student.
Earlier live checks: none found.
Branches: yes: saved, offline, changed, conflict prompt, dead code.

```mermaid
flowchart TD
  A["Student selects Sign out"] --> B["Block practice, cancel waiting save"]
  B --> C["One online save"]
  C --> D{"Save outcome?"}
  D -->|offline or dead code| E["Show message, keep everything"]
  D -->|changed| F["Show sign out again message"]
  D -->|conflict| G["Open conflict prompt"]
  D -->|saved| H["Detach account, clear storage"]
  H --> I{"Clear succeeded?"}
  I -->|no| J["Restore account, show clear error"]
  I -->|yes| K["Render fresh state"]
```

Shared with other features: `clearDevice` in `src/storage.ts`.

Not doing, or rejected:
- A red danger sign-out button with no explanation. *From:* `2026-10-22-accounts` R6 P2-8.

### KA-5 Online store and server API

Status: implemented

Requirements:
- Three Pages Functions: `POST /api/session`, `PUT /api/progress`, `POST /api/teacher`; other methods give 405 with `Allow`. Every answer is JSON with `Cache-Control: no-store`. *Accept:* `tests/accounts/api-smoke.spec.ts` "answers unsupported methods with no-store". *From:* `2026-10-22-accounts` S1. Code: `functions/api/session.ts:75-79`, `functions/api/progress.ts:93-97`, `functions/api/teacher.ts:86-90`, `functions/_lib/http.ts:3-16`
- Session returns name, class name, class prefix, revision, online copy (or `null`) and `updatedAt` (`null` when empty). *Accept:* `tests/functions/session.test.ts` "returns the online copy and its revision". *From:* `2026-10-22-accounts` S1. Code: `functions/api/session.ts:45-69`
- Progress takes `{ code, baseRevision, progress, updatedAt }`; it writes only when the stored revision equals `baseRevision`, then adds 1 and stores progress, `updated_at` and server `saved_at`; a stale base gives 409 with the current copy. *Accept:* `tests/functions/progress.test.ts` "returns 409 with the online copy when the base revision is stale". *From:* `2026-10-22-accounts` S1, R3. Code: `functions/api/progress.ts:57-87`
- The progress text must match `DSP2.<8 hex>.<URL-safe Base64>`; `baseRevision` (at least 0) and `updatedAt` must be safe integers; otherwise 400. A wrong-clock `updatedAt` is stored as sent. *Accept:* `tests/functions/progress.test.ts` "rejects missing or invalid fields with 400". *From:* `2026-10-22-accounts` S1. Code: `functions/api/progress.ts:35-45`, `src/account-code.ts:5`
- A body over 16,384 bytes gives 413 (declared length checked before reading, bytes after); bad JSON gives 400; a database error gives 503 `unavailable`. *Accept:* `tests/functions/session.test.ts` "rejects a body over 16 KB in UTF-8 bytes with 413". *From:* `2026-10-22-accounts` S1, T1r. Code: `functions/_lib/http.ts:30-43`, `src/account-code.ts:4`, `functions/api/session.ts:70-72`
- The server stores only the SHA-256 hash of the normalized code. *Accept:* `tests/account-code.test.ts` "hashes known vectors with SHA-256". *From:* `2026-10-22-accounts` S2. Code: `src/account-code.ts:74-82`, `functions/api/session.ts:52`
- Failed attempts are counted per IP hash (`CF-Connecting-IP`, IPv6 by /64) per 10-minute window; at 60 failures the next request from that key, even with a correct code, gets 429 with `Retry-After`. Correct sign-ins do not count. One counter covers session, progress and teacher. *Accept:* `tests/functions/guessing.test.ts` "blocks the 61st failed sign-in from one IP until the window ends". *From:* `2026-10-22-accounts` S3, T1r. Code: `functions/_lib/attempts.ts:5-6`, `functions/_lib/attempts.ts:19-31`, `functions/_lib/attempts.ts:40-83`
- 30 students signing in from one IP with 20 typing errors get no 429. *Accept:* `tests/functions/guessing.test.ts` "lets 30 students sign in and make 20 typing errors without a 429". *From:* `2026-10-22-accounts` S3. Code: `functions/_lib/attempts.ts:61`
- Each recorded failure deletes counter rows older than the previous window. *Accept:* `tests/functions/guessing.test.ts` "starts a new count after the window ends". *From:* `2026-10-22-accounts` S3. Code: `functions/_lib/attempts.ts:78-80`
- Schema: `classes`, `students` (`code_hash` UNIQUE, class cascade delete, revision default 0), `teacher` (one row, `id = 1`), `login_failures`; all `IF NOT EXISTS`. *Accept:* `tests/helpers/d1-sqlite.ts` loads it for every Function test. *From:* `2026-10-22-accounts` S1. Code: `migrations/0001_accounts.sql:1-31`
- Functions run only for `/api/*`. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` L1, T10b. Code: `public/_routes.json:1-5`
- D1 is bound as `DB`, database `ap-calculus-practice`, output `./dist`. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` S1, T9. Code: `wrangler.toml:1-10`

Flow (status: draft):

Trigger: a browser calls an `/api/` endpoint.
1. Read the body; refuse an oversized or bad body. Code: `functions/_lib/http.ts:30-43`
2. Check the attempt counter. Code: `functions/_lib/attempts.ts:40-64`
   - Failure: 429 `too-many-attempts`. Code: `functions/_lib/attempts.ts:34-38`
3. Normalize and hash the code; read or update the row. Code: `functions/api/session.ts:38-53`, `functions/api/progress.ts:50-63`
   - Failure: no match records a failure and gives 401 `unknown-code`. Code: `functions/_lib/attempts.ts:66-83`
4. Answer JSON. Code: `functions/_lib/http.ts:3-24`

States: none (handlers are stateless; revision per student)
Result: the answer or an error status.
Earlier live checks: `2026-10-22-accounts` P6 (2026-10-22: live 401 with `no-store`; `_routes.json` deployed; live sync on a temporary class).
Branches: no

Shared with other features: `src/account-code.ts` (client, server, script); `functions/_lib/d1.ts`; the free quota is shared with other Cloudflare projects of the owner's account (README, Cloudflare Pages).

Not doing, or rejected:
- A separate Worker or a third-party database. *From:* `2026-10-22-accounts` R4.
- Slow password hashing - a long random code needs only SHA-256. *From:* `2026-10-22-accounts` R4.

### KA-6 Teacher page (`/teacher`)

Status: implemented

Requirements:
- `teacher.html` asks for a teacher code; it is `noindex` (meta and `X-Robots-Tag` on `/teacher` and `/teacher.html`). *Accept:* `tests/accounts/teacher.spec.ts` "a wrong teacher code shows the message". *From:* `2026-10-22-accounts` S6. Code: `teacher.html:3`, `teacher.html:11-20`, `public/_headers:3-6`
- Messages: 400, 401, 413 "This teacher code doesn't work."; 429 "Too many attempts. Wait 10 minutes, then try again."; other "Class progress is unavailable. Try again later." *Accept:* same test. *From:* `2026-10-22-accounts` S6. Code: `src/teacher.ts:14-16`, `src/teacher.ts:58-63`
- The code stays in `sessionStorage` key `teacher-code`; a stored code opens the grid at load; "Close" clears it; a rejected code is forgotten. *Accept:* `tests/accounts/teacher.spec.ts` "Close returns to the form and clears sessionStorage". *From:* `2026-10-22-accounts` S6. Code: `src/teacher.ts:13`, `src/teacher.ts:217-224`, `src/teacher.ts:240-254`, `src/teacher.ts:275-276`
- The grid has one row per student grouped by class (class headings only for all classes); fixed columns Name, Last practice, Level; then one column per skill in catalog order under "Level n" groups; skills of families off in `public/practice-config.json` do not show. *Accept:* `tests/teacher-grid.test.ts` "uses catalog order and leaves disabled families out". *From:* `2026-10-22-accounts` S6, G6. Code: `src/teacher-grid.ts:85-93`, `src/teacher-grid.ts:209-242`, `src/teacher-grid.ts:278-311`
- A cell shows mastery percent in a band (below 0.6, below 0.8, below 0.85, else); a skill not started (no `lastSeen`, not basic-passed) is blank. *Accept:* `tests/teacher-grid.test.ts` "reads mastery, percent, and band for each started skill". *From:* `2026-10-22-accounts` S6. Code: `src/teacher-grid.ts:68-73`, `src/teacher-grid.ts:115-127`, `src/mastery.ts:15-17`
- Row states: no online copy shows blank cells; a copy from a newer site version shows "Reload the page to update"; a damaged copy shows "Can't read", per row. *Accept:* `tests/teacher-grid.test.ts` "marks empty, unreadable, and newer rows without stopping the grid". *From:* `2026-10-22-accounts` S6. Code: `src/teacher-grid.ts:106-145`, `src/teacher-grid.ts:269-274`
- Class filter; sort by name (default) or last practice (newest first, no time last); student count, loaded time, "Refresh", "Close". *Accept:* `tests/teacher-grid.test.ts` "sorts by name by default and by newest practice on request". *From:* `2026-10-22-accounts` S6, G5. Code: `src/teacher-grid.ts:180-195`, `src/teacher.ts:141-159`, `teacher.html:21-41`
- Names are HTML-escaped; a numeric D1 `id` is accepted. *Accept:* `tests/teacher-grid.test.ts` "escapes student and class names". *From:* `2026-10-22-accounts` T4. Code: `src/teacher-grid.ts:154-163`, `src/teacher-grid.ts:98`
- The name column stays in view on horizontal scroll, the Name header stays above other headers, the selects are 44 px tall in WebKit; the page changes no data. *Accept:* `tests/accounts/teacher.spec.ts` "the name column stays visible after horizontal scroll at 390 px". *From:* `2026-10-22-accounts` S6, A8, R6 P2-4, P2-5. Code: `src/teacher.css` (not analysed)
- `POST /api/teacher` returns every class (by prefix) and every student (by class prefix, then name) with id, prefix, name, revision, progress, `updatedAt`, `savedAt`; one teacher code opens all classes. The teacher code has 16 characters, shown in groups of four. *Accept:* `tests/functions/teacher.test.ts` "orders classes by prefix and students by class prefix, then name". *From:* `2026-10-22-accounts` G5, G7, S2. Code: `functions/api/teacher.ts:51-80`, `src/account-code.ts:3`, `src/account-code.ts:35-40`

Flow (status: draft):

Trigger: the teacher opens `/teacher`.
1. A stored session code loads the grid; otherwise the form shows. Code: `src/teacher.ts:275-276`
2. The teacher presses "Open"; the page calls `/api/teacher`, then loads `practice-config.json`. Code: `src/teacher.ts:176-196`
   - Failure: the message shows above the form. Code: `src/teacher.ts:210-231`
3. The grid renders; filter and sort re-render with no request. Code: `src/teacher.ts:197-209`, `src/teacher.ts:266-273`
4. "Refresh" repeats the request; "Close" clears the tab. Code: `src/teacher.ts:261-265`

States: gate → loading → grid → gate (Close)
Result: the teacher sees the class grid.
Earlier live checks: `2026-10-22-accounts` P6 (live `/teacher` 200 with noindex; the teacher API showed a row at revision 1). P5 (phone check) is open.
Branches: yes: filter and sort.

```mermaid
flowchart TD
  A["Teacher opens page"] --> B{"Stored session code?"}
  B -->|yes| D["Call teacher API"]
  B -->|no| C["Show form, teacher presses Open"]
  C --> D
  D --> E{"Request ok?"}
  E -->|no| F["Show message above form"]
  E -->|yes| G["Render grid"]
  G --> H["Filter or sort re-renders"]
  G --> I["Refresh repeats request"]
  G --> J["Close clears tab"]
  I --> D
```

Shared with other features: `src/teacher-grid.ts` is used by `scripts/accounts.ts` (report); `validateConfig` in `src/catalog.ts`; `src/style.css` tokens.

Not doing, or rejected:
- A one-row summary per student. *From:* `2026-10-22-accounts` G6.
- Several teachers. *From:* `2026-10-22-accounts` G7.
- Editing students on the page. *From:* `2026-10-22-accounts` A8.

### KA-7 Teacher script (`npm run accounts`)

Status: implemented

Requirements:
- Commands `create-class`, `add-students`, `reissue`, `delete-student`, `delete-class`, `teacher-code`, `report`, `list`; options `--local` (local D1; default remote) and `--out <dir>`. *Accept:* `tests/accounts-script.test.ts` "builds class, reissue, delete, and teacher-code statements". *From:* `2026-10-22-accounts` S7, G1. Code: `scripts/accounts.ts:47-61`, `scripts/accounts.ts:890-944`, `package.json:16`
- `add-students` reads one name per line (trims; skips blanks; refuses duplicates ignoring case and an empty file; refuses a name already in the class), makes one code per student, writes a print sheet (name, class, formatted code, "Keep this slip. You need the code to sign in on a new device.", link, QR) and a CSV, and only then writes names and code hashes to D1. *Accept:* `tests/accounts-script.test.ts` "refuses duplicate names". *From:* `2026-10-22-accounts` S7, G3, A9. Code: `scripts/accounts.ts:209-222`, `scripts/accounts.ts:681-737`, `scripts/accounts.ts:44-45`
- The slip link is `https://ap-calculus-practice.pages.dev/#login=<formatted code>`. *Accept:* `tests/accounts-script.test.ts` "builds the sign-in link from the formatted code". *From:* `2026-10-22-accounts` S4, S7. Code: `scripts/accounts.ts:36`, `scripts/accounts.ts:306-308`
- `reissue` gives a new code, keeps student id and progress, writes the new slip before the update, and refuses zero or several matches. *Accept:* `tests/accounts-script.test.ts` "builds class, reissue, delete, and teacher-code statements". *From:* `2026-10-22-accounts` A5. Code: `scripts/accounts.ts:739-770`
- `delete-student` and `delete-class` delete only after the teacher types `DELETE`. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` A5. Code: `scripts/accounts.ts:784-826`
- `teacher-code` replaces the stored hash and prints the new code once; the old code stops. *Accept:* same SQL test as above. *From:* `2026-10-22-accounts` S7, G7. Code: `scripts/accounts.ts:828-833`
- `report [PREFIX]` writes one self-contained HTML file with the teacher grid (inline styles, no external requests, A4 landscape print) as `report-<date>.html`. *Accept:* `tests/accounts-script.test.ts` "inlines the styles and makes no external requests". *From:* `2026-10-22-accounts` G5, S7. Code: `scripts/accounts.ts:399-502`, `scripts/accounts.ts:835-856`
- Default output is `~/Documents/20_Study/AP Calculus/accounts-private/`; the script refuses a folder inside any worktree of this repository (symlinks resolved), uses mode 700 for the folder and 600 for files, and never overwrites a file. *Accept:* `tests/accounts-script.test.ts` "lists every checkout of the repository, not only this one". *From:* `2026-10-22-accounts` S7, T5. Code: `scripts/accounts.ts:37-43`, `scripts/accounts.ts:120-128`, `scripts/accounts.ts:242-292`
- Names reach wrangler only in a private temporary SQL file; read queries carry no names; `WRANGLER_WRITE_LOGS` is `false`; SQL values escape single quotes; a prefix outside 2-8 letters is refused before any SQL. *Accept:* `tests/accounts-script.test.ts` "adds students with escaped names". *From:* `2026-10-22-accounts` T5. Code: `scripts/accounts.ts:130-138`, `scripts/accounts.ts:590-647`

Flow (status: draft):

Trigger: the teacher runs `npm run accounts -- <command>` after `npx wrangler login`.
1. Parse arguments; read class and students through `wrangler d1 execute --json`. Code: `scripts/accounts.ts:512-552`, `scripts/accounts.ts:590-640`
   - Failure: "accounts: wrangler d1 execute failed" with a login hint; exit code 1. Code: `scripts/accounts.ts:614-621`, `scripts/accounts.ts:946-954`
2. Write private files, then run the SQL file. Code: `scripts/accounts.ts:715-736`
   - Failure: files are removed if writing fails; D1 stays unchanged. Code: `scripts/accounts.ts:716-723`
3. Print the written paths. Code: `scripts/accounts.ts:735-736`

States: none
Result: classes and students in D1; slips, CSV and reports in the private folder.
Earlier live checks: `2026-10-22-accounts` P6, T5 (2026-10-22; live create, add, delete-class, teacher-code on a temporary class). P7 (first real class) is open; unsure whether done.
Branches: no

Shared with other features: `src/account-code.ts`, `src/teacher-grid.ts`, `src/style.css`, `src/teacher.css`, `public/practice-config.json`.

Not doing, or rejected:
- Names only on the laptop - the owner chose names on the server. *From:* `2026-10-22-accounts` G3.
- Automatic deletion of old data. *From:* `2026-10-22-accounts` A5.

### KA-8 Class set-up double-click script

Status: implemented

Requirements:
- `scripts/new-class.command` lists classes, asks for a prefix (2-8 letters, upper-cased, re-asks) and a class name (skipped for an existing class; empty name uses the prefix). *Accept:* no test found; check by hand (T11 records a local run). *From:* `2026-10-22-accounts` T11. Code: `scripts/new-class.command:19-48`
- It takes a dragged names file, or opens a new `names-<prefix>.txt` in TextEdit on an empty answer; a missing or empty file stops it. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` T11. Code: `scripts/new-class.command:51-67`
- It runs `add-students` and opens the slip page for printing, except when `ACCOUNTS_OUT` is set. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` T11. Code: `scripts/new-class.command:69-81`
- When the remote database is unreachable it offers `npx wrangler login`. `ACCOUNTS_LOCAL=1` uses the local database. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` T11. Code: `scripts/new-class.command:4`, `scripts/new-class.command:22-30`

Flow (status: draft):

Trigger: the teacher double-clicks the file.
1. List classes. Code: `scripts/new-class.command:22-33`
   - Failure: the teacher may log in; declining ends the window. Code: `scripts/new-class.command:23-27`
2. Ask prefix and name; create the class if new. Code: `scripts/new-class.command:35-48`
3. Get the names file; run `add-students`; open the slips. Code: `scripts/new-class.command:51-80`

States: none
Result: slips and a code CSV in the private folder; the slip page opens.
Earlier live checks: `2026-10-22-accounts` T11 (local run, 2026-10-22).
Branches: yes: class exists or not; dragged file or new file.

```mermaid
flowchart TD
  A["Teacher double-clicks file"] --> B["List classes"]
  B --> C{"Database reachable?"}
  C -->|no| D["Offer wrangler login"]
  D -->|declined| E["Window ends"]
  D -->|accepted| B
  C -->|yes| F["Ask prefix and name"]
  F --> G{"Class exists?"}
  G -->|no| H["Create class"]
  G -->|yes| I["Skip create"]
  H --> J{"Names file dragged?"}
  I --> J
  J -->|no| K["Open new names file"]
  J -->|yes| L["Run add-students"]
  K --> L
  L --> M["Open slip page"]
```

Shared with other features: calls KA-7.

Not doing, or rejected: none found.

### KA-9 Local D1 and account end-to-end setup

Status: implemented

Requirements:
- `npm run db:local` runs the migration with `wrangler d1 execute --file` (not `migrations apply`, which waits for a confirmation), then loads a seed: class `TEST`, two test students, a test teacher code (invented values). *Accept:* `tests/accounts/api-smoke.spec.ts` "signs in with a seed code". *From:* `2026-10-22-accounts` T1b. Code: `scripts/local-d1.ts:13-25`, `tests/helpers/account-seed.ts:1-40`
- `npm run test:e2e:accounts` builds, runs `db:local`, starts `wrangler pages dev dist` on `127.0.0.1:8788`, and runs `tests/accounts/` in Chromium and WebKit with one worker. *Accept:* the run itself. *From:* `2026-10-22-accounts` T1b. Code: `playwright.accounts.config.ts:1-37`, `package.json:14`
- `npm run dev` forwards `/api` to `http://127.0.0.1:8788`. *Accept:* no test found; check by hand. *From:* `2026-10-22-accounts` T1b. Code: `vite.config.ts:23`
- Function unit tests call the handlers directly with a D1 adapter over `node:sqlite`. *Accept:* `tests/helpers/d1-sqlite.ts`. *From:* `2026-10-22-accounts` R4. Code: `tests/helpers/d1-sqlite.ts`

Flow (status: draft):

Trigger: a developer runs `npm run db:local` or `npm run test:e2e:accounts`.
1. Create the local tables and seed rows. Code: `scripts/local-d1.ts:16-22`
   - Failure: "[db:local]" message, exit code 1. Code: `scripts/local-d1.ts:27-30`

States: none
Result: a local D1 with the seed class.
Earlier live checks: `2026-10-22-accounts` T1b (2026-10-22, 8 API tests).
Branches: no

Shared with other features: `vite.config.ts` (three page inputs including `teacher.html`), `tests/helpers/account-seed.ts`.

Not doing, or rejected:
- `@cloudflare/vitest-plugin` - a `node:sqlite` adapter, no new dependency. *From:* `2026-10-22-accounts` R4.

## Spec history conflicts

Compared: 1 task document, 9 Spec items (S1-S9) with its Grill, loop (L1-L2), review (R6) and acceptance "Changes from the Spec" entries. No later task document touches this area.

- Earlier `2026-10-22-accounts` S5 and R5 (save at most once per 20 s); later L2 and T10a (wait 5 s after the last change, one save per question). Changed the timing rule. `named`.
- Earlier S5 (the losing copy goes to the local backup on every replacement); later T3r and acceptance (only a student-chosen replacement keeps the backup). Narrowed. `named`.
- Earlier S4 (sign out removes code and progress); later T3r (a replaced code with unsaved answers needs "Remove progress and sign out"). Narrowed. `named`.
- Earlier T3 step text (status text may hide on phones); later T3 deviation and R6 P2-3 (never truncated). Reversed. `named`.
- Earlier G3 and G4 recommendations (no names on the server; no teacher page); later the owner's answers in the same document. Reversed before the Spec. `named`.
- Earlier `README.md` line 3 and `docs/design/DESIGN.md` §1 ("no accounts", "no student database"); later S8, S9, T7. Reversed. `named`.

Silent: none found.

## Drift

- `docs/reviews/2026-10-22-accounts/plan.md` T1 (round 2: "a future `updatedAt` refused") versus `functions/api/progress.ts:35-45` and `tests/functions/progress.test.ts` "stores a client timestamp from a wrong device clock": the code stores any safe integer, including a future time.
- Plan S7 command list versus `scripts/accounts.ts:47-61`: the code adds `list`, `--local` and `--out`.
- Plan S5 (notice for Reset and Import) versus `src/main.ts:1697`: the notice also shows for Restore backup.
- `README.md` 学生账号与在线保存 ("删除 20 分钟以前的计数") versus `functions/_lib/attempts.ts:78-80`: rows between 10 and 20 minutes old are deleted.
- Plan T9 (teacher code written straight to `accounts-private/teacher-code.txt`) versus `scripts/accounts.ts:828-833`: the script prints the code and has no file option; how the file was made is unsure.

## Unknowns and questions

- Whether "fail open" is set in the Cloudflare dashboard, and whether P5 (iPhone check) and P7 (first real class) are done. Ask the owner; `docs/acceptance.md` was not read in full.
- CSS behaviour (`src/style.css`, `src/teacher.css`) was taken from the task document and test titles, not read. A CSS reader can confirm.
- The generated titles of the width-parameterised e2e test (`tests/accounts/account.spec.ts:427`) and the titles in `tests/storage.test.ts` were not read.
- Production state (tables, teacher row) was not checked; no network call was made.
