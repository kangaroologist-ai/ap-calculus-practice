# UA: the practice screen and its interface (draft for the standing Spec)

Read at `main`, commit `7b971bf`, version 1.4.0. Task folders are named in full under `docs/reviews/`. Test files are under `tests/`.

### UA-1 Practice loop (start, check, next, skip, auto-advance)

Status: implemented

Requirements:
- The welcome card shows "Start practicing", or "Continue practicing" when any skill has progress, plus a line "Level N · <skill>" naming the next skill when progress exists. *Accept:* `tests/app.spec.ts` "welcome resumes practice and names the next skill when progress exists". *From:* the code (bootstrap). Code: `src/main.ts:452`
- Start fetches `/practice-config.json` (no-store), builds a fresh session and renders the first question with focus in the answer field; global buttons are disabled while it runs. *Accept:* `tests/app.spec.ts` "delayed start config keeps global actions disabled until session starts". *From:* the code (bootstrap). Code: `src/main.ts:640`, `src/main.ts:595`
- Check answer (button, Enter in the field, or the keyboard's Check key) grades the visible field values, not the last draft. Enter with key repeat is ignored. *Accept:* `tests/flow.spec.ts` "immediate Enter grades the visible value before a delayed input event". *From:* the code (bootstrap). Code: `src/main.ts:687`, `src/main.ts:241`
- Losing focus never grades. A wrong or unreadable answer returns focus to the field and keeps the phone keyboard open. *Accept:* `tests/flow.spec.ts` "an incorrect answer restores focus to its original math field". *From:* the code (bootstrap). Code: `src/main.ts:721`
- After a correct answer, Check answer and the hint button are hidden and "Next question →" is the only primary button and takes focus. Enter then continues. *Accept:* `tests/app.spec.ts` "correct answers make Next the sole primary action and Enter continues". *From:* 2026-09-26-design-system D1. Code: `src/main.ts:595`
- After a correct answer a countdown runs 1.5 s, then moves to the next question once. The countdown stops when a dialog opens, the page is hidden, the answer is edited, or the question changes. *Accept:* `tests/flow.spec.ts` "the 1.5-second countdown advances only once"; "opening a modal cancels an armed automatic advance"; "${interruption} cancels the countdown without restarting it". *From:* 2026-09-27-keyboard-polish G25 (was 3 s in 2026-09-26-design-system D1). Code: `src/main.ts:207`
- Skip (shown as "Next question →" once the worked solution is shown) finishes the question as skipped and loads the next. Next keeps the phone keyboard open. *Accept:* `tests/app.spec.ts` "phone keyboard tab-row controls preserve focus and skip to another question"; `tests/flow.spec.ts` "on a 390px viewport, the open math keyboard and input survive Next". *From:* 2026-09-26-keyboard-followups K9. Code: `src/main.ts:757`
- The next question scrolls the practice card to the top of the page. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/main.ts:774`
- When the scheduler pauses ("PRACTICE_PAUSE") the card shows "All caught up" with Independent / With practice / Skipped counts and "Start another session". *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/main.ts:479`, `src/main.ts:683`
- After three failures on a skill a notice "Let's rebuild the idea..." appears under the actions. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/main.ts:512`
- Answer labels render as math (dy/dx, d²y/dx², r′ components); the "Use radians." domain line is hidden. *Accept:* `tests/notation.test.ts`; `tests/app.spec.ts` "mobile vector layout has no horizontal clipping". *From:* the code (bootstrap). Code: `src/main.ts:483`, `src/main.ts:512`
- A long formula shows the cue "Scroll to see the full formula →" only when it overflows. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/main.ts:266`

Flow (status: draft):

Trigger: the student presses Start / Continue (or Another session).
1. Config fetch and session creation. Code: `src/main.ts:640`
   - Failure: "Configuration is unavailable." shown in the notice line; buttons re-enabled. Code: `src/main.ts:650`
2. A question renders, `mountInputs` sets the keyboard layout for its variable and functions, focus goes to the field. Code: `src/main.ts:532`
3. Check: grader returns a verdict; progress is recorded; the answer box shows it (UA-2). Code: `src/main.ts:687`
   - Failure: a grader error shows in the notice line (`showError`); the field stays editable. Code: `src/main.ts:293`
4. Correct: countdown, then Next. Wrong: edit and retry, ask a hint (UA-3), or Skip. Code: `src/main.ts:208`, `src/main.ts:757`

States: welcome → question (unchecked → correct | incorrect | invalid | inconclusive) → next question | All caught up
Result: the next question, or the summary card.
Earlier live checks: 2026-09-26-release (production smoke, production-smoke.png); 2026-09-26-whats-new T-items (live returning-user check).
Branches: yes: correct / not correct / skip / pause.

```mermaid
flowchart TD
  A[Press Start or Continue] --> B[Fetch config, create session]
  B -->|fails| BF["Notice: Configuration is unavailable"]
  B --> C[Render question, set keyboard, focus field]
  C --> D[Check answer]
  D -->|grader error| DF["Notice shown, field stays editable"]
  D --> E{Verdict?}
  E -->|correct| F[Countdown, then Next]
  E -->|not correct| G{Student choice}
  G -->|edit and retry| D
  G -->|ask a hint| H[Hint panel]
  G -->|skip| I[Next question]
  F --> J{Scheduler pause?}
  I --> J
  J -->|no| C
  J -->|yes| K[All caught up card]
```

Shared with other features: the grader client (`src/grader-client.ts`), scheduling (`src/progress.ts`), session state in `src/storage.ts`, header and footer buttons (account, transfer, restore, reset: other areas).

Not doing, or rejected:
- Fixed question count or Level / question-number bar - removed; streak and today count replace it. *From:* the code (bootstrap); `README.md` section 连对与今日题数.
- 12-question session cap - removed. *From:* `docs/acceptance.md` 2026-09-19 update.

### UA-2 Result shown in the answer box

Status: implemented

Requirements:
- On every device, with the keyboard open or closed, the verdict shows inside the first answer box: "✓ Correct" (green border), "! Not quite" (amber border), "Check your input" (neutral border, for invalid and inconclusive). *Accept:* `tests/app.spec.ts` "phone keyboard shows in-field verdicts and clears them when the answer changes"; "answer-box results remain visible with ${view.name}". *From:* 2026-09-27-keyboard-polish S6, G11, G22. Code: `src/main.ts:785`, `src/main.ts:791`
- A correct answer shows a 3 px countdown line at the bottom of the box, driven by the same timer as UA-1. *Accept:* `tests/flow.spec.ts` "the 1.5-second countdown advances only once". *From:* 2026-09-27-keyboard-polish S6. Code: `src/main.ts:231`, `src/style.css:705`
- For invalid or inconclusive answers, one line of caption under the box gives the reason, in the warning colour with no symbol. *Accept:* `tests/app.spec.ts` "phone keyboard keeps the in-field verdict and new hints above the keyboard". *From:* 2026-09-27-keyboard-polish G19, G21. Code: `src/main.ts:799`
- Editing the answer clears the not-correct label and the caption at once. A correct verdict is not cleared by editing, but editing cancels the countdown. *Accept:* `tests/app.spec.ts` "phone keyboard shows in-field verdicts and clears them when the answer changes". *From:* 2026-09-27-keyboard-polish S6. Code: `src/main.ts:538`
- The panel `#feedback` and `#auto-next` stay in the page but are only visually hidden; `#feedback` is an `aria-live` region and carries the "Not quite" explanation sentence for screen readers. *Accept:* `tests/app.spec.ts` "answer-box results remain visible with ${view.name}". *From:* 2026-09-27-keyboard-polish S6; `docs/design/DESIGN.md` 5.3. Code: `src/style.css:806`, `src/main.ts:514`
- With several answer boxes only the first shows the verdict. *Accept:* no test found; check by hand. *From:* 2026-09-27-keyboard-polish S6. Code: `src/main.ts:791`
- A wrong "domain" verdict reads "Check the domain. Your expression is undefined...". *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/main.ts:519`

Flow (status: draft):

Trigger: a verdict arrives after Check.
1. `renderAnswerVerdict` sets `data-verdict` on the box, writes the label and the caption. Code: `src/main.ts:791`
2. `#feedback` gets the status class and text. Code: `src/main.ts:708`
   - Failure: none; a missing box returns early. Code: `src/main.ts:794`

States: none → correct | incorrect | invalid | inconclusive → cleared on edit
Result: the student sees the verdict in the box; screen readers hear it.
Earlier live checks: 2026-09-27-keyboard-polish P5 (owner on a real iPhone, rounds 12 and 15).
Branches: no

Shared with other features: verdict statuses and `incorrectFeedbackText` (`src/feedback.ts`, grading area).

Not doing, or rejected:
- Feedback box and "Next in 3s" bar below the answer - removed from view. *From:* 2026-09-27-keyboard-polish G6, G11 (round 5).
- A bottom status bar inside the box (G11 first answer) - replaced by the in-box text. *From:* 2026-09-27-keyboard-polish G11.
- Different labels for invalid vs inconclusive ("Check your typing" / "Try another form") - one label kept, reason in the caption. *From:* 2026-09-27-keyboard-polish G22, G23.
- Symbol "i" before the caption. *From:* 2026-09-27-keyboard-polish G21.

### UA-3 Hint ladder

Status: implemented

Requirements:
- The hint button reads "Need a hint?", then "Show next hint", "Show solution", and "Solution shown" (disabled after the third press). *Accept:* `tests/app.spec.ts` "worked solution keeps Check and the text-button Next action". *From:* the code (bootstrap). Code: `src/main.ts:512`, `src/main.ts:725`
- Press 1 shows the rule, press 2 adds the structure formula, press 3 shows the worked steps. The panel is headed "HINT" or "WORKED SOLUTION". *Accept:* `tests/app.spec.ts` "worked solution keeps Check and the text-button Next action". *From:* the code (bootstrap). Code: `src/main.ts:526`
- A hint cancels the auto-advance, records the hint in progress, and counts as assisted. The hint button hides after a correct answer. *Accept:* `tests/app.spec.ts` "${status} answers retain Check, hint, and Skip controls". *From:* `README.md` 学生操作. Code: `src/main.ts:729`, `src/main.ts:616`
- On a phone with the keyboard open the new hint scrolls into view just enough to show its start, and the keyboard stays open. *Accept:* `tests/app.spec.ts` "phone keyboard keeps the in-field verdict and new hints above the keyboard". *From:* 2026-09-26-design-system D8. Code: `src/main.ts:163`, `src/main.ts:750`
- The "Input guide" dialog (footer) lists typing rules and says it does not count as a hint. *Accept:* `tests/app.spec.ts` "${title} opens with heading focus and Tab reaches Close". *From:* the code (bootstrap). Code: `src/main.ts:1253`

Flow (status: draft):

Trigger: the student presses the hint button (page or keyboard top bar).
1. Guard: ignored when busy or already at 3. Code: `src/main.ts:728`
2. Record, save, render the panel, update the label. Code: `src/main.ts:734`
   - Failure: errors from `persist` switch to temporary mode with a notice. Code: `src/main.ts:371`

States: 0 hints → 1 → 2 → 3 (solution)
Result: hint panel under the actions.
Earlier live checks: none
Branches: no

Shared with other features: `recordHint` in `src/progress.ts`; the keyboard top bar button (UA-4).

Not doing, or rejected: none found in the listed documents.

### UA-4 Math keyboard (layout, abstract-function keys, confirm key)

Status: implemented

Requirements:
- One page, four rows of nine units, no page tabs and no More page. *Accept:* `tests/math-keyboard-layout.test.ts` "provides one edit-toolbar layout with four rows of nine units". *From:* 2026-09-27-keyboard-polish S1 (replaces the two-page K1 of 2026-09-26-design-system). Code: `src/math-keyboard.ts:191`, `src/math-keyboard.ts:36`
- Primary keys sit at fixed grid positions; the variable key shows the question's variable (x, t, θ; x for curve questions). *Accept:* `tests/math-keyboard-layout.test.ts` "places every primary key and width at the specified grid position". *From:* 2026-09-27-keyboard-polish S1. Code: `src/math-keyboard.ts:40`, `src/math-keyboard.ts:197`
- Every math key is a LaTeX keycap in the same face as the question; placeholders are empty boxes. *Accept:* `tests/math-keyboard-layout.test.ts` "uses a KaTeX LaTeX face and the existing primary command for every math key". *From:* 2026-09-27-keyboard-polish S2, S4. Code: `src/math-keyboard.ts:8`
- Every key has a spoken name (aria-label), and a name that follows the alt while Shift is on. *Accept:* `tests/math-keyboard-layout.test.ts` "gives every alternate its face, insertion command, class, and spoken name"; `tests/visual-tokens.spec.ts` "one-page math keyboard geometry and primary tooltips match on phone and desktop". *From:* 2026-09-26-design-system K4; 2026-09-27-keyboard-polish R14. Code: `src/math-keyboard.ts:155`, `src/main.ts:1045`
- For questions that declare functions (abstract-function skill), the tan, sec, csc and cot keys become g(▫), f(▫), f′(▫), g′(▫); every other position stays. *Accept:* `tests/math-keyboard-layout.test.ts` "puts f, f prime, g and g prime in the four function positions"; "leaves every other key and position equal to the plain layout"; `tests/app.spec.ts` "abstract questions replace tan, sec, csc, cot with f and g keys". *From:* 2026-10-21-practice-quality S6. Code: `src/math-keyboard.ts:192`
- The bottom-right key reads "Check" before grading and "Next" after a correct answer, and does the same as Enter. Shift never changes it. *Accept:* `tests/math-keyboard-layout.test.ts` "keeps the Check key behavior and action names"; `tests/app.spec.ts` "phone keyboard enter key grades and advances in two taps". *From:* 2026-09-26-keyboard-followups K8. Code: `src/math-keyboard.ts:107`, `src/main.ts:1115`
- The top bar of the keyboard has "Hint?" and "Skip" on the left, a hide-keyboard icon on the right. Hint? hides when hints are used up; after a correct answer only the hide icon remains. These controls are handled in the capture phase and hidden from MathLive. *Accept:* `tests/app.spec.ts` "phone keyboard tab-row controls preserve focus and skip to another question". *From:* 2026-09-27-keyboard-polish S5 (moved from the tab row of 2026-09-26-keyboard-followups K9). Code: `src/main.ts:1111`, `src/main.ts:1167`
- The "Math keyboard" button under the answer shows or hides the keyboard. Focus on a field opens it on touch devices (`pointer: coarse`). The undo / redo / clipboard toolbar is removed (`editToolbar: "none"`). *Accept:* `tests/app.spec.ts` "practice has one site heading and an accessible SVG keyboard button". *From:* 2026-09-26-design-system K6. Code: `src/main.ts:586`, `src/main.ts:573`, `src/main.ts:580`
- Keys give a pressed state without scaling; hover styles apply only with `(hover: hover) and (pointer: fine)`. *Accept:* `tests/motion.spec.ts` "normal motion and mobile heading and footer alignment". *From:* 2026-09-26-design-system K7, D2. Code: `src/style.css:582`, `src/style.css:1301`
- Keys are 44 px high; the keyboard layer follows the visible viewport height so the last row is not cut off. *Accept:* `tests/math-keyboard.spec.ts` "the keyboard layer follows the visible height, so the last row stays on screen". *From:* 2026-09-27-iphone-viewport-storage S1. Code: `src/style.css:1295`, `src/style.css:1287`, `src/main.ts:1070`

Flow (status: draft):

Trigger: the student taps "Math keyboard", or focuses the field on a touch device.
1. `layoutsFor(vars, functions)` is set when a question mounts. Code: `src/main.ts:577`
2. MathLive shows the keyboard; a MutationObserver adds Hint?, Skip, hide and the first-use tip each time MathLive rebuilds it. Code: `src/main.ts:1130`
3. A key types, inserts LaTeX, or runs an action; the Check key calls submit or next. Code: `src/main.ts:1171`
   - Failure: if MathLive internals needed by UA-5 are missing, the long press does nothing (`writeShiftCountWithoutRender` returns false). Code: `src/main.ts:850`

States: hidden → shown → hidden; shown key sets: plain, abstract-function
Result: the typed expression in the field.
Earlier live checks: 2026-09-27-keyboard-polish P5 (owner's iPhone, rounds 12 to 16); 2026-09-27-iphone-viewport-storage P5 (round 8).
Branches: yes: plain vs abstract layout; variable x / t / θ / curve.

```mermaid
flowchart TD
  A[Tap Math keyboard or focus field on touch] --> B[Set layout at question mount]
  B --> C{Question declares functions?}
  C -->|yes| D[Abstract layout with f and g keys]
  C -->|no| E[Plain layout]
  D --> F[Show keyboard, add Hint Skip hide]
  E --> F
  F --> G[Key types, inserts, or acts]
  G -->|MathLive internals missing| H["Long press does nothing"]
  G --> I[Check key calls submit or next]
```

Shared with other features: MathLive keyboard singleton `window.mathVirtualKeyboard`; the answer parser and grader that accept the same typed forms (grading area).

Not doing, or rejected:
- Two-page keyboard with Main / More tabs - replaced by one page plus Shift. *From:* 2026-09-27-keyboard-polish G10 (round 2).
- Cube-root key - removed; type `^(1/3)`. *From:* 2026-09-27-keyboard-polish Spec "删除".
- Undo / redo / clipboard toolbar. *From:* 2026-09-26-design-system K6.
- Hover tooltips such as "Type +" on keys. *From:* 2026-09-26-design-system K3.

### UA-5 Second symbols: Shift, long press, bubble, first-use tip

Status: implemented

Requirements:
- Each key with a second symbol (alt) can type it by tapping ⇧ first, or by holding the key until the bubble shows, then releasing on the key. Sliding off the key cancels. *Accept:* `tests/math-keyboard.spec.ts` "long press inserts alts, cancels after moving away, and exposes its bubble". *From:* 2026-09-27-keyboard-polish S3, G12, G17. Code: `src/main.ts:925`, `src/main.ts:960`, `src/math-keyboard.ts:48`
- The hold time is 450 ms; a move of more than 8 px before then cancels the hold. *Accept:* `tests/math-keyboard.spec.ts` "long press inserts alts, cancels after moving away, and exposes its bubble". *From:* 2026-09-27-keyboard-polish S3. Code: `src/main.ts:968`, `src/main.ts:979`
- ⇧ applies to the next key; two taps lock it; another tap unlocks it. The three states have an off, on and locked icon. Action keys, delete, left and Check do not change under ⇧. *Accept:* `tests/math-keyboard.spec.ts` "one-shot Shift, lock, and unlock use the lowercase alternate layer"; "Shift leaves delete, cursor-left, and Check actions unchanged". *From:* 2026-09-27-keyboard-polish G15, G20, R19. Code: `src/math-keyboard.ts:178`, `src/main.ts:1053`
- A finger tap on ⇧ survives the compatibility mouseup that iOS sends. *Accept:* `tests/math-keyboard.spec.ts` "a finger tap on shift survives the compatibility mouseup iOS sends". *From:* 2026-09-27-keyboard-polish R19. Code: `src/main.ts:1080`
- Alt symbols: sin / cos / tan → sin⁻¹ etc. (type arcsin, arccos, arctan); sec / csc / cot → squares; fraction → ÷; power → variable power; root → square root of the variable; "(" → absolute value; e^▫ → e; ln → log with a base; digits → letters x y z / u v w / r s t; 0 → θ; "." → π. *Accept:* `tests/math-keyboard-layout.test.ts` "gives every alternate its face, insertion command, class, and spoken name"; "can enter every answer operator head using a primary or alternate key". *From:* 2026-09-27-keyboard-polish S1, G17. Code: `src/math-keyboard.ts:48`, `src/math-keyboard.ts:120`
- Alts are printed faintly on keys only at a width of 700 px or more, never on action keys; phones print none. *Accept:* `tests/math-keyboard.spec.ts` "alts are printed on keys only from 700 px, and never on action keys". *From:* 2026-09-27-keyboard-polish G24 (round 12). Code: `src/style.css:1322`
- On the first keyboard open a hint line "Hold a key or tap ⇧ for more" shows in the top bar; it disappears after the first real alt use (long press or ⇧) and stays dismissed in the local store key `apcalc.keyboardAltTipSeen`. *Accept:* `tests/app.spec.ts` "first-use keyboard alt tip disappears after Shift and stays dismissed after reload". *From:* 2026-09-27-keyboard-polish G18. Code: `src/main.ts:810`, `src/main.ts:1113`
- A long-press leaves no system context menu. *Accept:* `tests/math-keyboard.spec.ts` "long press inserts alts, cancels after moving away, and exposes its bubble". *From:* 2026-09-27-keyboard-polish R19, P5. Code: `src/main.ts:1097`
- The long press writes MathLive's private `_shiftPressCount`; a guard test fails if the 0.110 internals change. *Accept:* `tests/math-keyboard.spec.ts` "MathLive 0.110 shiftPressCount setter re-renders keycaps for the long-press bridge". *From:* 2026-09-27-keyboard-polish R12; `docs/design/DESIGN.md` 6.5. Code: `src/main.ts:848`

Flow (status: draft):

Trigger: pointer down on a key with an alt (long press) or on ⇧.
1. Timer starts; after 450 ms the shift count is set without re-render and the bubble shows. Code: `src/main.ts:951`
   - Failure: the keyboard hides or a second pointer arrives, so the press is cancelled and the bubble fades. Code: `src/main.ts:917`, `src/main.ts:1104`
2. Release on the key: MathLive's own pointerup types the alt; the count resets. Code: `src/main.ts:1005`

States: ⇧ off → one-shot → locked → off; press idle → timing → fired → released
Result: the alt symbol in the field; the tip is dismissed.
Earlier live checks: 2026-09-27-keyboard-polish P5 round 15 (owner's iPhone: one tap holds ⇧, long press types the alt).
Branches: yes: ⇧ vs long press.

```mermaid
flowchart TD
  A[Pointer down on key or shift] --> B{Which control?}
  B -->|shift| C[Shift state changes]
  B -->|key with alt| D[Timer starts]
  D --> E[After 450 ms: set count, show bubble]
  E -->|keyboard hides or second pointer| F[Press cancelled, bubble fades]
  E --> G[Release on key: alt typed, count reset]
  C --> H[Next key types alt]
```

Shared with other features: the keyboard (UA-4).

Not doing, or rejected:
- Printing alt text on keys on phones - "too crowded and ugly". *From:* 2026-09-27-keyboard-polish round 4 (G16).
- Showing arcsin on the shifted trig keys - the key shows sin⁻¹ and types arcsin. *From:* 2026-09-27-keyboard-polish round 4.
- A tab bar or More page for variables. *From:* 2026-09-27-keyboard-polish round 2.

### UA-6 Phone layout with the keyboard open

Status: implemented

Requirements:
- At 700 px or less with the keyboard open, the action bar (Check, hint, Next) is visually hidden, not removed (Next must stay focusable), and the page leaves room equal to the keyboard height plus a space token. *Accept:* `tests/app.spec.ts` "mobile keyboard keeps the answer above keys, hides, and grades". *From:* 2026-09-26-keyboard-followups D9. Code: `src/style.css:1664`, `src/style.css:1684`, `src/main.ts:175`
- The answer and its caption stay above the keyboard (margin 16 px); the page scrolls only when the keyboard covers them. *Accept:* `tests/math-keyboard.spec.ts` "typing a power or a root does not scroll the page unless the keyboard covers the answer". *From:* 2026-09-27-iphone-viewport-storage S4. Code: `src/main.ts:85`, `src/main.ts:92`
- A scroll the browser makes by itself within 500 ms after a key press is undone. *Accept:* `tests/math-keyboard.spec.ts` "a scroll the browser makes by itself right after a key is undone". *From:* 2026-09-27-iphone-viewport-storage R6. Code: `src/main.ts:136`, `src/main.ts:143`
- Keys that select a placeholder leave MathLive's hidden input alone while the keyboard is open. *Accept:* `tests/math-keyboard.spec.ts` "keys that select a placeholder leave the hidden input alone while the keyboard is open". *From:* 2026-09-27-iphone-viewport-storage R8. Code: `src/main.ts:121`, `src/main.ts:123`
- The key block stays on screen across several questions. *Accept:* `tests/math-keyboard.spec.ts` "the key block stays on screen across several questions". *From:* 2026-09-27-iphone-viewport-storage S1. Code: `src/main.ts:1070`
- Root container of the keyboard is transparent, so the question stays visible. *Accept:* `tests/app.spec.ts` "mobile visual representatives: 360, 390 keyboard, 430, landscape, and 200% zoom". *From:* 2026-09-26-release K1, K2′. Code: `src/style.css:1287`

Flow (status: draft):

Trigger: MathLive fires `geometrychange`.
1. The keyboard height goes into `--practice-keyboard-height` and `body.keyboard-open` toggles. Code: `src/main.ts:175`
2. `keepAnswerVisible` runs on the next frame. Code: `src/main.ts:92`

States: keyboard closed → open → closed
Result: the answer, caption and new hints stay visible above the keyboard.
Earlier live checks: 2026-09-27-iphone-viewport-storage P5 (iPhone round 8: "没问题了"); 2026-09-26-release (production 390 px check).
Branches: no

Shared with other features: `window.mathVirtualKeyboard` (UA-4).

Not doing, or rejected:
- Debug panel `?debug=viewport` - removed after use. *From:* 2026-09-27-iphone-viewport-storage D6, T16.

### UA-7 Progress panel and learning path

Status: implemented

Requirements:
- A collapsible "Progress" panel with the title "Level N · K skills ready" lists six levels; each level opens to its skills and per-skill status. Open state survives re-render. *Accept:* `tests/app.spec.ts` "path uses singular skill counts and shows a level with no enabled skill as a plain row"; "path says one skill ready when a level has a single enabled skill". *From:* the code (bootstrap). Code: `src/main.ts:415`, `src/main.ts:435`
- Level names: The foundations, Essential functions, Products & quotients, The chain rule, Beyond the basics, Curves & coordinates. *Accept:* `tests/ux-refresh.spec.ts` "help and integrated path at ${width}px". *From:* the code (bootstrap). Code: `src/main.ts:440`
- Skill status reads Locked, Ready, Rebuilding, "Basic ✓ · N%", "Learning · N%", or "Not started"; a started skill with a due date shows "Review <date>". *Accept:* `tests/learning-path.test.ts`; `tests/compact-progress.test.ts`. *From:* 2026-10-21-practice-quality S4. Code: `src/main.ts:448`
- A level whose skills are all turned off shows "Not included" as a plain row. *Accept:* `tests/app.spec.ts` "path uses singular skill counts and shows a level with no enabled skill as a plain row". *From:* the code (bootstrap). Code: `src/main.ts:441`
- The current question's skill is marked `aria-current="step"`. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/main.ts:449`
- Level 6 shows when the teacher configuration includes any of its skills; otherwise it is "Not included". *Accept:* `tests/app.spec.ts` "level ${item.level} ${item.label} accepts its answer fields". *From:* the code (bootstrap). Code: `src/main.ts:436`

Flow (status: draft):

Trigger: the student opens Progress; a render happens after each question.
1. `render` reads which levels are open and rebuilds. Code: `src/main.ts:402`

States: closed → open; level collapsed → expanded
Result: levels, counts and statuses.
Earlier live checks: none
Branches: no

Shared with other features: mastery and unlock logic (`src/progress.ts`, scheduler area); `SKILLS` (`src/catalog.ts`).

Not doing, or rejected: none found.

### UA-8 Streak, today count and celebration

Status: implemented

Requirements:
- The card header shows "N in a row" and "N practiced today". *Accept:* `tests/activity.test.ts`; `tests/flow.spec.ts` "every success celebrates from five, with full-screen celebration from ten". *From:* the code (bootstrap); `README.md` 连对与今日题数. Code: `src/main.ts:491`, `src/main.ts:512`
- At streak 5 or more, each correct first try without a hint plays a pulse and eight sparks on the streak badge. *Accept:* `tests/flow.spec.ts` "every success celebrates from five, with full-screen celebration from ten". *From:* the code (bootstrap). Code: `src/main.ts:497`, `src/style.css:1789`
- At streak 10 or more, each such success also plays a full-screen confetti canvas for 1.6 s, 100 pieces. It is removed on render, on hide, and when the page is hidden. *Accept:* `tests/flow.spec.ts` "every success celebrates from five, with full-screen celebration from ten". *From:* 2026-09-26-design-system D7 (cancelled; kept as is). Code: `src/main.ts:501`, `src/celebration.ts:20`, `src/celebration.ts:36`
- With `prefers-reduced-motion: reduce` the streak count still updates but no sparks, pulse or confetti play. *Accept:* `tests/flow.spec.ts` "reduced motion keeps the streak without full-screen animation". *From:* `docs/design/DESIGN.md` section 7. Code: `src/celebration.ts:8`, `src/style.css:1840`
- A wrong first try, a hint or a skip resets the streak; a retry does not extend it (rules live in `src/progress.ts`). *Accept:* `tests/activity.test.ts`. *From:* `README.md` 连对与今日题数. Code: `src/progress.ts:246`

Flow (status: draft):

Trigger: a verdict recorded as a first-try correct without hint.
1. `updateActivity(true)` rewrites the badge and starts the effects. Code: `src/main.ts:706`

States: streak < 5 → 5 to 9 (badge) → 10 or more (badge and confetti)
Result: celebration, then the countdown to Next.
Earlier live checks: none
Branches: yes: threshold 5, 10; reduced motion.

```mermaid
flowchart TD
  A[First-try correct, no hint] --> B[Rewrite streak badge]
  B --> C{Streak at least 5?}
  C -->|no| D[Badge only]
  C -->|yes| E[Pulse and sparks]
  E --> F{Streak at least 10?}
  F -->|no| G[Countdown to Next]
  F -->|yes| H{Reduced motion?}
  H -->|yes| G
  H -->|no| I[Confetti 1.6 s]
  I --> G
```

Shared with other features: streak and daily counts in progress and in the export snapshot (transfer area).

Not doing, or rejected:
- Lower celebration frequency (D7). *From:* 2026-09-26-design-system D7 (owner kept every success at 10 or more).

### UA-9 What's new window

Status: implemented

Requirements:
- Release notes ship in code, newest first, one entry per version; the newest entry must equal the `package.json` version. *Accept:* `tests/whats-new.test.ts` "are strictly newest first with valid, unique versions"; "match the app version from package.json"; `tests/version-sync.test.ts` "newest What's new entry matches package.json". *From:* 2026-09-26-whats-new W0, W1. Code: `src/whats-new.ts:8`
- A returning learner (saved progress exists, a read marker exists) sees every entry newer than the marker once, in a dialog titled "What's new", closed by ✕, Esc or "Got it". *Accept:* `tests/whats-new.spec.ts` "a returning learner sees every unread note once"; "only notes newer than the last one read are listed, and Escape closes them". *From:* 2026-09-26-whats-new W2, W4. Code: `src/main.ts:1834`, `src/whats-new.ts:85`
- A first visit shows nothing and records the newest version. A device with no saved progress does the same. *Accept:* `tests/whats-new.spec.ts` "a first visit shows no notes and records the current version". *From:* 2026-09-26-whats-new W3. Code: `src/main.ts:1837`
- A progress link on a device with progress shows the import step instead of the notes. *Accept:* `tests/whats-new.spec.ts` "a progress link on a device with progress shows the import step, not the notes". *From:* 2026-09-26-whats-new W5. Code: `src/main.ts:1838`
- If browser storage for the marker is blocked, practice opens and no note shows. *Accept:* `tests/whats-new.spec.ts` "practice still opens when browser storage for the notes is blocked". *From:* 2026-09-26-whats-new W5. Code: `src/main.ts:1261`
- The footer button "What's new · v<version>" reopens all entries and returns focus to the answer on close. *Accept:* `tests/whats-new.spec.ts` "the footer shows the version, reopens all notes, and returns focus to the answer". *From:* 2026-09-26-whats-new W6, W7. Code: `src/main.ts:416`, `src/main.ts:1284`
- The marker lives in the local store key `apcalc.whatsNewSeen`, not in progress, exports or backups. *Accept:* `tests/whats-new.spec.ts` "the read marker stays out of saved progress and exports". *From:* 2026-09-26-whats-new W8. Code: `src/main.ts:1259`

Flow (status: draft):

Trigger: page load after `render`.
1. Read the marker; decide first visit, returning learner or skip. Code: `src/main.ts:1834`
2. Write the marker, then open the dialog with the unseen entries. Code: `src/main.ts:1840`
   - Failure: a write error means no dialog (the learner is not nagged on every load). Code: `src/main.ts:1840`

States: unseen → shown → seen
Result: dialog with notes; later loads show nothing.
Earlier live checks: 2026-09-26-whats-new T-items (live returning-user check, `live-returning-390-light.png`).
Branches: yes: first visit / returning / progress link / blocked storage.

```mermaid
flowchart TD
  A[Page load after render] --> B[Read marker]
  B --> C{Marker readable?}
  C -->|storage blocked| D[No dialog]
  C -->|yes| E{Saved progress?}
  E -->|no| F[Write newest version, no dialog]
  E -->|yes| G{Progress link?}
  G -->|yes| H[Import step, no notes]
  G -->|no| I{Unseen entries?}
  I -->|no| J[Nothing]
  I -->|yes| K[Write marker, open dialog]
  K -->|write fails| D
```

Shared with other features: the shared `modal` helper (UA-12); `__APP_VERSION__` from `vite.config.ts`.

Not doing, or rejected:
- Service worker to detect new versions - not needed; `/` is `must-revalidate`. *From:* 2026-09-26-whats-new R1.
- A notice for every deploy - only for entries that add a version. *From:* 2026-09-26-whats-new Q2.

### UA-10 Help page (`help.html`)

Status: implemented

Requirements:
- A static English page "How to use" with sections Answering, Your path, Saving online, Move progress, and a link back to practice. It shares the site header and brand mark. *Accept:* `tests/ux-refresh.spec.ts` "help and integrated path at ${width}px"; `tests/visual-tokens.spec.ts` "brand mark geometry and favicon match on Main and Help". *From:* 2026-09-26-docs-sync U2. Code: `help.html:1`, `src/help.ts:1`
- The page describes the single-page keyboard, alts, ⇧, long press, the f / g keys, hints, streaks, and What's new. Page text is English only. *Accept:* no test found; check by hand. *From:* 2026-09-26-docs-sync U1, U3; 2026-09-27-keyboard-polish S7. Code: `help.html:12`
- A user-visible change must update README and `help.html` in the same release. *Accept:* no test found; check by hand. *From:* 2026-09-26-docs-sync U3. Code: not code (project rule).
- Footer "How to use" links to `/help.html`. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/main.ts:416`

Flow (status: draft):

Trigger: the student follows the footer link.
1. `help.html` loads `src/help.ts`, which only imports the shared stylesheet. Code: `src/help.ts:1`

States: none
Result: the guide.
Earlier live checks: 2026-09-26-docs-sync U4 (live hash check of `/help`).
Branches: no

Shared with other features: sections Saving online and Move progress document other areas.

Not doing, or rejected: none found.

### UA-11 Saved-progress failure screen

Status: implemented

Requirements:
- If saved progress does not open within 5 s, or fails, a screen shows "We couldn’t open your saved progress." with "Reload" and "Continue without saving". *Accept:* `tests/app.spec.ts` "when opening saved progress ${failure}, practice asks for a reload". *From:* 2026-09-27-iphone-viewport-storage S3, G1, D3. Code: `src/main.ts:1748`, `src/main.ts:1758`
- "Continue without saving" starts a temporary session with the notice "Temporary session: export progress before leaving." *Accept:* `tests/app.spec.ts` "when opening saved progress ${failure}, practice asks for a reload". *From:* 2026-09-27-iphone-viewport-storage D3. Code: `src/main.ts:1798`, `src/main.ts:413`
- Any other start error shows "We couldn’t open practice." with "Try again". *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/main.ts:1864`

Flow (status: draft):

Trigger: page load.
1. Load state within 5 s. Code: `src/main.ts:1749`
   - Failure: the screen above; Reload reloads, Continue sets temporary mode. Code: `src/main.ts:1797`

States: loading → ready | failure screen → ready (temporary)
Result: normal practice, or the failure screen.
Earlier live checks: 2026-09-27-iphone-viewport-storage P5 (owner's iPhone).
Branches: yes: reload or continue unsaved.

```mermaid
flowchart TD
  A[Page load] --> B[Load state within 5 s]
  B -->|ready| C[Normal practice]
  B -->|timeout or fail| D[Failure screen]
  D --> E{Student choice}
  E -->|Reload| F[Page reloads]
  E -->|Continue without saving| G[Temporary session]
```

Shared with other features: storage, migration, account load in `src/storage.ts`, `src/account.ts` (other areas).

Not doing, or rejected:
- Auto-entering temporary mode on timeout - rejected; the student must choose. *From:* 2026-09-27-iphone-viewport-storage G1.

### UA-12 Theme, motion, dialogs and the design rules

Status: implemented

Requirements:
- The page follows the system light or dark setting; theme tokens meet WCAG AA text and control-border contrast in both themes; the smallest text is 12 px. *Accept:* `tests/contrast.test.ts` "the required text and status pairs meet WCAG AA in both themes"; "control borders meet the non-text contrast minimum in both themes"; `tests/visual-tokens.spec.ts`. *From:* 2026-09-26-design-system S2; `docs/acceptance.md` 2026-09-25. Code: `src/style.css:65`, `src/style.css:1770`
- With reduced motion the app drops movement and scaling (button press, dialog slide, keyboard slide, bubble scale, confetti) and keeps colour and opacity changes. *Accept:* `tests/motion.spec.ts` "reduced motion keeps color and opacity transitions without scale". *From:* 2026-09-26-design-system D3. Code: `src/style.css:1840`
- Dialogs use a native `<dialog>`; the focus goes to the title, Tab reaches the close ✕, Esc closes. Opening one hides the keyboard and cancels the countdown. Only one dialog is open. *Accept:* `tests/app.spec.ts` "${title} opens with heading focus and Tab reaches Close". *From:* 2026-09-26-design-system D5. Code: `src/main.ts:1224`
- The page has one `h1` (the site title); footer links share a baseline. *Accept:* `tests/app.spec.ts` "practice has one site heading and an accessible SVG keyboard button"; `tests/motion.spec.ts` "normal motion and mobile heading and footer alignment". *From:* 2026-09-26-design-system D6. Code: `src/main.ts:412`
- Formulas carry speakable `aria-label` text. *Accept:* `tests/app.spec.ts` "formula aria labels use speakable text". *From:* `README.md` 学生操作. Code: `src/main.ts:266`
- Layout breakpoints: 900 px and 700 px (phone), further rules at 430 and 320 px; the header and footer respect the safe-area insets. *Accept:* `tests/app.spec.ts` "mobile visual representatives: 360, 390 keyboard, 430, landscape, and 200% zoom". *From:* 2026-09-26-design-system S1 (DESIGN.md section 4). Code: `src/style.css:1529`, `src/style.css:1542`, `src/style.css:1694`, `src/style.css:1742`
- A release that raises the version runs `npm run design:capture`; a full review (new component, token or principle change) uses the `design-reviewer` agent; P0 and P1 findings must be cleared first; a finding in conflict with a task Spec goes back to Grill. *Accept:* no test found; check by hand. *From:* 2026-09-26-design-system S4; 2026-09-27-keyboard-polish S8. Code: not code (process, `docs/design/review-workflow.md`).
- A header notice moves users from the old host `ap-derivative-practice.pages.dev` to the new address. *Accept:* no test found; check by hand. *From:* the code (bootstrap). Code: `src/main.ts:413`

Flow (status: draft):

Trigger: any page load or dialog open.
1. Media queries and tokens apply without scripts; `modal` runs the dialog. Code: `src/style.css:65`, `src/main.ts:1224`

States: none
Result: consistent theme, motion and dialog behaviour.
Earlier live checks: 2026-09-26-release (390 and 1280 px, light and dark).
Branches: no

Shared with other features: the dialogs used by sign-in, transfer, restore and reset (other areas).

Not doing, or rejected:
- Three independent design reviewers - replaced by one `design-reviewer`. *From:* 2026-09-27-keyboard-polish round 10, 11.
- Prettier for the whole repo. *From:* 2026-09-27-housekeeping-instructions G1 (outside UI, no further note).
- Upstream issue about MathLive tab accessibility - needs owner consent to publish. *From:* 2026-09-26-design-system "本轮不做" U-R9.

## Spec history conflicts

Compared 8 task documents and about 63 Spec items (design-system K1–K7, D1–D6, D8, S1–S4; keyboard-followups K8–K10, D9, D10; keyboard-polish S1–S9; whats-new W0–W12; docs-sync U1–U4; release K1–K3, D1, K2′, D2; iphone-viewport S1–S4; housekeeping S1–S4).

1. Earlier `2026-09-26-design-system` K1 (two pages, Main / More) → later `2026-09-27-keyboard-polish` S1 (one page, More page and tabs deleted). Named.
2. Earlier `2026-09-26-design-system` K1 "no command on both pages" → later `2026-09-27-keyboard-polish` S1 (every function appears once, variables excepted). Named ("L1 复核时补写").
3. Earlier `2026-09-26-design-system` K1 / D1 (Check answer and hint bar; 3 s auto-advance) → later `2026-09-26-keyboard-followups` K8, K9 (Check key and top-bar buttons) and `2026-09-27-keyboard-polish` G25 (1.5 s). The 1.5 s change is silent about D1; the keyboard change is named.
4. Earlier `2026-09-26-keyboard-followups` D9 (in-box result only on a phone with keyboard open; desktop keeps the feedback box) → later `2026-09-27-keyboard-polish` S6 (in-box on all devices, no feedback box). Named.
5. Earlier `2026-09-26-keyboard-followups` D9 ("i Couldn’t check") → later `2026-09-27-keyboard-polish` G22 ("Check your input"). Named.
6. Earlier `2026-09-26-keyboard-followups` K10 (fraction key labelled ÷) → later `2026-09-27-keyboard-polish` S2 (fraction box; ÷ as alt). Named (G9, G13).
7. Earlier `2026-09-26-keyboard-followups` K9 (Hint? and Skip in the tab row, right side) → later `2026-09-27-keyboard-polish` S5 (left of the top bar; hide on the right; no tabs). Named.
8. Earlier `2026-09-26-docs-sync` U2 (help describes a two-page keyboard) → later `2026-09-27-keyboard-polish` S7 (help describes one page). Silent on U2; S7 says old "More page" wording must be searched out.
9. Earlier `2026-09-26-whats-new` R6 / W5 (storage failure → temporary mode) → later `2026-09-27-iphone-viewport-storage` S3 (Reload screen, temporary mode only by choice). Named (G1: "现有的失败路径").
10. Earlier `2026-09-26-design-system` D8 (action bar kept above the keyboard) → later `2026-09-26-keyboard-followups` D9 (bar hidden with keyboard open). Named.

Count: 10 candidates: 8 named, 2 silent (items 3 for the 1.5 s change, and 8).

## Drift

- `docs/acceptance.md` 2026-09-19 update says a 3 s progress bar auto-continues; the code uses 1.5 s: `src/main.ts:207`.
- `src/main.ts:512` writes "Next in 2s" in the initial `#auto-next` markup; the countdown overwrites it at once (`src/main.ts:227`). Hidden text, no user effect.
- `docs/design/DESIGN.md` cites code lines such as `src/style.css:57`, `:989`, `:1373` that no longer match the file (media query for reduced motion is at `src/style.css:1840`).
- `index.html` meta description says "Private, local progress and spaced repetition"; signed-in accounts (1.4.0) store progress online too.
- `README.md` 学生操作 states "键盘上方不再有撤销／重做／剪贴板工具栏", but `src/math-keyboard.ts:195` sets `displayEditToolbar: true` (the toolbar slot carries Hint?, Skip, hide). Wording only.

## Unknowns and questions

- Streak and today-count rules (UA-8) came from `README.md` and `docs/acceptance.md` 2026-09-19; no task document under `docs/reviews/` decides them. Find the deciding task in git history (`git log -S"practiced today"`) or mark "bootstrap".
- Tests named for UA-6 and UA-7 were chosen by title; I did not run or open each body. Confirm that each title covers its requirement.
- Whether `help.html` "Basic ✓ at 80%... early skill passes after one correct first try" matches `src/progress.ts` is not checked; it belongs to the progress / scheduler area.
- The test "${interruption} cancels the countdown without restarting it" and "${status} answers retain..." are loop-generated titles; the lead's script should match them by prefix.
