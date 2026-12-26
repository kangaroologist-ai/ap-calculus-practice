# Review context: slice 2, sounds and the livelier correct answer (version 1.9.0)

Repository: `/home/user/ap-calculus-practice`, branch `claude/project-thread-78xzie`; the change is `git diff origin/main` plus the untracked files.

Product: AP Calculus practice for high-school students. Phone first, works offline, English interface. Design rules: `docs/design/DESIGN.md` (Chinese). Standing Spec: `docs/spec.md`, features F13, F19, F48.

## What changed

- A speaker at the top right of the question card turns the sound off and on.
- A correct answer: a sound, a green box with a check mark that is drawn, the box grows for a moment, the count jumps.
- Check answer and Next question stand on a darker edge and go down when pressed; the Check / Next key of the math keyboard, too.
- What's new 1.9.0; a part "Sound" in `help.html`.

## The rules that bind (from the owner's Spec)

Each correct answer sounds one step higher, without a top; also a corrected one. At 10 in a row the step plays twice, 20 three times, 30 four times, from 40 on each ten five times. A wrong answer is silent. Sound is on at first; one tap at the top right of the card turns it off, and the device remembers. An iPhone in silent mode is silent. Android gives a light vibration. The box turns green, a check mark is drawn, the button goes down when pressed. Confetti as before: from 10 in a row at each correct answer. While the student works on a question it is as quiet as before; no other animation. With reduced motion: no movement, scaling or confetti. Sizes, durations and words come from the mock that the owner approved, `/mnt/project-files/练习激励/样子/`.

## Screenshots

`/tmp/shots2/<size>-<scheme>-<state>.png`; sizes `small` (320 px), `phone`, `tablet`, `desktop`; schemes `light`, `dark`; states `1-question`, `2-pressed`, `3-wrong`, `4-correct-muted`, and on touch sizes `5-keyboard`, `5b-pressed`, `6-keyboard-correct`; also `7-whatsnew`, `8-help`. All from Chromium.

For more shots, a dev server runs on http://127.0.0.1:5173 ; use a Playwright script of your own outside the repository (`require('playwright')` works from any folder).

Covered by passing tests: contrast tokens, the order and number of the plays, the stored choice, the focus, reduced motion.
