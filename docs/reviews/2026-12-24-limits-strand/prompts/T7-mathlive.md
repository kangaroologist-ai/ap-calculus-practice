# What MathLive 0.110 stores for the words of a limit (lead, 2026-12-24)

Chromium and WebKit give the same (`evidence/mathlive-words.mjs`).

| Typed or pressed | Stored |
|---|---|
| `DNE` / `dne` | `DNE` / `dne` |
| `does not exist` | `does\neg exist` |
| `infinity`, `oo` | `\infty` |
| `-infinity`, `-oo`, `(-oo)`, `+oo` | `-\infty`, `-\infty`, `\left(-\infty\right)`, `+\infty` |
| `no limit` | `no\lim_{it\to\placeholder{}}` |
| `undefined` | `undef\in ed` |
| the ∞ key after `3-` | `3-\infty`; one delete gives `3-` |
| the DNE key after `3-`, with `insertionMode: "replaceAll"` | `\text{DNE}`; one delete gives `\text{DN}` |

- The grader reads all of these forms (T1).
- One delete must take the whole word DNE away, as it does for "diverges" (`src/main.ts`, the `beforeinput` listener that
  compares `mf.value` with `\text{diverges}`).
