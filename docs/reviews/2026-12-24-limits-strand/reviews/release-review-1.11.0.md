# Design review of 1.11.0: Limits in the frame of 1.10.0

Full review, 2026-12-27, one read-only reviewer (Sonnet, high) with the skill `design-review`; context: `context-1.11.0.md`. ⚠️ DEGRADED: single-context, without impeccable's detector (not allowed by the owner). Chromium only.

**Result: no P0, no P1.** One P2, fixed. The review of 2026-12-24 (`release-review.md`) stands for Limits itself.

| # | Grade | Finding | Decision |
|---|---|---|---|
| 1 | P2 | On a phone with the keyboard open the second tap on "Hint?" changed nothing on the screen: the new part landed behind the keyboard. The same in 1.10.0. | Fixed: `revealNewHint` scrolls to what is new and keeps the answer box in view; `tests/limits.spec.ts` "every hint step comes into view" failed before. DESIGN 5.3 updated. |
| 2 | P3 | Words typed on a physical keyboard look garbled ("does¬exist"); grading and messages are right. | Next round |
| 3 | P3 | "inf" is not graded, and its message does not say what to type. | Next round, with the new keyboard (Spec S9 names infinity, oo) |
| 4 | P3 | The Input guide does not say that a computer can type infinity or DNE; the help page does. | Next round |
| 5 | P3 | A screen reader on the answer box does not repeat the line "Give the exact value, …". | Next round, needs a try with VoiceOver |
| 6 | P3 | At 320 × 568 with the keyboard open "=" has a row of its own and the title leaves the screen. | Accepted for now (design judgement) |
| 7 | P3 | "f is continuous at x = 3" looks louder than the function. | Accepted for now (design judgement) |
| 8 | P3 | The keycap DNE is 12 px. | The owner sees it on the iPhone |
| 9 | P3 | The word DNE has a tint behind it while the box has the focus. | Accepted: the next key replaces the whole word |
| 10 | P3 | L'Hôpital with a straight apostrophe in hints, a curved one in the help. | Next round |
| 11 | P3 | DESIGN 5.5a dated two rules 1.7.0. | Fixed |

Looked at and fine: the start page, the Progress panel, plain, piecewise, squeeze and "Find k" questions, DNE for an infinite limit, answers that are not graded, right and wrong answers, hints and solutions, the keyboard, typed words, check-in, four of five, all caught up, What's new, help, the teacher page. The shots of two message states were wrong through the script; the reviewer took them again.

Not verified: a real iPhone, WebKit and Firefox by eye, VoiceOver, 200 % zoom. Not installed here, so run from the checklist of the skill: `design:design-critique`, `design:accessibility-review`, `design:ux-copy`, `design:design-system`, `emil-design-eng`, `apple-design`, `impeccable`.
