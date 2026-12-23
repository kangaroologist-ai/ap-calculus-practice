# What MathLive stores (measured 2026-12-23 in Chromium, Firefox and WebKit, production build, all three the same)

| Typed on a physical keyboard | `field.value` | What the grader of T1 does |
|---|---|---|
| diverges, Diverges, DIVERGES (60 ms or 5 ms between keys) | `diverges`, `Diverges`, `DIVERGES` (plain letters, no `\text`) | reads the word |
| diverge | `diverge` | not graded, "Write diverges when the integral has no finite value." |
| infinity | `\infty` | not graded, the same message |
| ln, Shift+Backslash, x, Shift+Backslash, +, C | `\ln\left|x\right|+C` | correct for 1/x |
| x ^ 2 / 2, Arrow right, +, C | `\frac{x^2}{2}+C` | correct for x |

Playwright: write a bar as Shift down, `Backslash`, Shift up. `keyboard.press("|")` and `keyboard.type("|")` send the
Backslash key without Shift; MathLive then enters its LaTeX mode and the field takes no more keys. This is a fault of
the test only; a real keyboard is not affected.
