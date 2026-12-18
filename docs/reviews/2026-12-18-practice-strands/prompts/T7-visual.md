# T7 visual check: site phase 1 captures against the Spec's visual acceptance

Screenshots: `/private/tmp/claude-501/s/804964225139/scratchpad/site/` (30 PNG; names say state,
width and theme: `welcome-*`, `question-*`, `dialog-*`, `dialog-selected-*`, `dialog-focus-*`,
`roadmap-top-*`, `roadmap-<chart>-*`, `help-roadmaps-*`; widths 390 and 1280; light and dark).
Crops of problems go to `/private/tmp/claude-501/s/804964225139/scratchpad/site-crops/`.

Criteria (from plan.md S1 to S3 and DESIGN.md 5.5a, 5.5b)
1. Welcome card: four rows in the order Limits, Derivatives, Integrals, Graphs and tables; exactly
   one start button, in the Derivatives row; an hourglass in the three other rows; a route icon in
   the first three rows; nothing clipped or overlapping at 390 px.
2. Each chart: a start at the top; decisions in one column; a "yes" node beside each decision; the
   last "no" leads to its own node; every step joins one path back to the start; every decision
   line carries "yes" or "no"; no line crosses a box or another line; arrowheads touch their boxes;
   no text is clipped or overflows its shape. Decision counts: limits 3, derivatives 5, integrals 5.
3. The end node (and only it) is drawn as the goal; decisions, steps and start/loop nodes have
   three different shapes.
4. At 390 px no part of a chart, the detail panel or the side table is cut off at the right edge.
5. The selected node is visibly marked and the detail panel shows its title, note and rendered
   formulas (no raw LaTeX, no "undefined").
6. Dark theme: every text is readable on its background; lines and labels are visible.
7. Practice card: the Roadmap button sits beside "Need a hint?" and does not push "Skip" or the
   primary button out of the row at either width.
8. The dialog: the chart fits its width at 390 px; the close control is visible; the link
   "All roadmaps" is visible after scrolling is not required to be in the first view.
