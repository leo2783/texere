# Optional story inspection

Run `node scripts/story.mjs film.mp4 story.json fresh-evidence-dir` for structural checks and decoded stills. The input describes the edit under review. Do not design the film around this schema. Record what is visible separately from the intended meaning. The tool cannot infer continuity, quality or audience understanding.

Use `product`, `audience`, `tension` and `beats`. Each beat covers a consecutive display-frame range [from,to) starting at zero. Include role, frame (a visible example in that range), seen (literal observation), gain, why (the causal link, contrast or inference connecting this beat to the previous one), loss (effect of removal). Optional settledFrame and readableBy are the first settled frame and the exclusive frame by which a playback trial showed the text can be read. Specify actual cut frames in the optional cuts array when a cut falls inside a beat. Mark the first incoming frame. The report indexes neighboring decoded stills for review. Beat boundaries are review points, even in a continuous take.

| Role | Additional fields |
| --- | --- |
| need, example, pause, action | Use example for footage of a sample alone. |
| decision | subjectCue, choice, consequence, actionCue. Include collaborative, proposalCue and selectionCue when both sides act. |
| result | subjectCue, proves, sourceAnchor. Locate the same source feature in the export. |
| payoff | subjectCue, before, after. Show why the difference matters. |

Use mode `workflow` (legacy default) for a decision with a subsequent result, payoff and next action, including the initial need. Use mode `capabilities` to document distinct tasks in any order. Include openingQuestion, takeaway, nextStep and on results give capability (stable task id), before, after, staging, attention, cut and soundCue. A shared camera or repeated visual treatment can demonstrate several uses.

Inspect the pictures indexed by frames, starting with 0000.png. Compare outgoing and incoming focus, action and consequence at each boundary. For masks or extended changes, inspect the full overlap with [frame analysis](../evaluation/qa.md). Recheck in real time. Treat missing or inconsistent notes as documentation issues. A clean record leaves visual review open. Never supply blindWatch results on behalf of an absent reviewer.
