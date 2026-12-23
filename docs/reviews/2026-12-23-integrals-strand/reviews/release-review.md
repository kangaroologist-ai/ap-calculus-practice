# Release review of 1.6.0

Full review by `design-reviewer` (Sonnet, medium), 2026-12-23, on the build of 7b38e36; context: `context.md`. The lead checked
each finding against the code and the screenshots and graded it.

| # | Reviewer | Lead | Finding | Decision |
|---|---|---|---|---|
| 1 | P0 | pending work | Levels 5 to 7 have no templates yet | T6 brings them; the release waits for T6 and V6 |
| 2 | P2 | P2 | Some solution lines and one prompt still run off the card on a phone | Fixed: a part that is too wide also breaks before +, − and ·; prompts of integrals break too |
| 3 | P2 | P2 | Fraction limits such as π/6 are 9.5 to 11 px high | T5b: limits are written inline, `\pi/6` |
| 4 | P2 | P2 | "diverges" takes eight presses to delete | Fixed: one press clears it |
| 5 | P2 | P2 | "Equivalent forms are welcome." under a question that wants an exact value | Fixed: "Give an exact value, not a decimal." |
| 6 | P3 | P3 | The closed Progress line does not name its topic | Fixed when both topics have practice |
| 7 | P3 | P3 | The first solution step can repeat hint step 2 | Fixed: the page leaves the repeated formula out |
| 8, 9 | P3, Spec | P3 | A new student sees no line under the Integrals button; S14 asks for one | Fixed: "Level 1 · Powers of x" |
| 10 | P3 | P3 | Only the Integrals button has its topic in its spoken name | Accepted: the first button keeps its name of 1.5.0; both stand under their heading |
| 11 | P3 | P3 | The bars reminder names one argument | Accepted: S9 describes one |
| 12 | P3 | P3 | At 320 px the fade of the verdict covers "+ C" | Fixed: a narrower fade |
| 13 | P3 | P3 | The help page writes ln\|x\| without + C | Fixed |
| 14 | P3 | P3 | The second printed page has no class and no date | Fixed, in print only |

No P0 or P1 of the interface is open. Real iPhone and VoiceOver: step T15.
