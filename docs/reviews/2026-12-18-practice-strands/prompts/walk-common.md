# Walk brief (shared by W1, W2, W3): run every item through a v2 chart

Goal: the teacher approved the form of the v2 charts (a loop of yes/no questions that ends at the
table formula). Before the charts are final, every practice item must be run through its chart by
the written questions, to find questions that give the wrong answer, loops that never get simpler,
and items that end at the wrong place. The lead fixes the chart from your problem list.

The chart (your own brief names the file) has: `start`; `nodes` - a `decision` with `if_yes` and
`if_no`, an `action` with `next`, an `end`, a `stop`, a `loop` node that goes back to the start;
`more_zh` and `detail_zh` are notes that belong to a node and count as part of its wording (Chinese);
`side` is a list of forms that are handled before the loop (each says what to do, then the loop is
entered for what is left).

How to walk one item
1. If a `side` entry applies, record it first (`side1`, `side2`, … by its position in the list).
2. Then walk the loop as a student would: at each decision answer yes or no from the expression only;
   after an action, write the new expression(s) and go back to the start; a product or sum gives
   several pieces - walk each piece, but record a node only once per pass.
3. Stop at an `end` (or `stop`) node. Record the walk as a list of node ids in the order met, with
   `|` between passes, for example `Q1 Q2 Q3 A3 | Q1 E`. For an item with many pieces, record the
   pass of the most complex piece and say so.
4. Check the result against the item's known answer or technique when the inventory gives one.

A problem is: a question that a careful student could answer either way; a "yes" that leads to a
step that does not solve or simplify the item; an item that reaches `stop` although it has a by-hand
answer in the AP course; a loop that returns the same expression; a needed step that no node or note
gives; a side entry that should apply but its wording does not cover the item. Do NOT bend a walk
to make it work, and do not report a problem you cannot show with the item.

Output: one JSON file (path in your own brief):
`{"walks": {"<item id>": {"side": ["side2"], "walk": "Q1 Q2 A2 | Q1 E", "ok": true}}, "problems":
[{"id": "<item id>", "expr": "<the expression, at most 100 characters>", "at": "<node id>",
"what": "<one sentence>", "fix": "<one sentence: the smallest change of wording or order>"}],
"counts": {"items": n, "ok": n, "problems": n, "by_end": {"E": n, …}, "by_action": {"A3": n, …}}}`
Items that are not a computation of this kind (their reason is in the v1.2 routes file under
`unrouted`) get `{"skip": "<reason>"}` and are not walked.
Validate the JSON with `python3 -m json.tool`. Write no other file; change nothing else.

Return message (at most 150 words): the path, the counts, and the problems grouped by node
(one line per group with the number of items and one example).
Stop: when every item has a walk or a skip.
