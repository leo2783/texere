# Reference research

Run `node scripts/audit.mjs --find Anthropic rhythm` or replace Anthropic with OpenAI. Run `node scripts/rhythm.mjs study` for all measured excerpts, then append one listed ID. The [observations](rhythm.json) store selected frame numbers and source rates. Each count includes the current event and excludes the instant one second ahead. A gap between selected peaks can contain smaller changes. These measurements cannot establish musical tempo.

For a local export run `python -B scripts/frames.py film.mp4 --out frames.jsonl` and `node scripts/rhythm.mjs scan frames.jsonl`. The scanner compares original frames only. It reports isolated changes above 15% area and 8 mean difference units with a peak over 1.5 times both neighbors. Override these three thresholds in that order. To isolate a small subject, crop the analysis first with `--roi x,y,width,height` on the Python command. Use fractions of the image size and a fresh report path. Compare the region and full image to distinguish a changing subject against a held background from a whole-frame change. Inspect neighbors to separate a cut, flash or moving edge. Gradual motion and small text changes may be absent. Check the first and last frame separately.

For original production choose the subject and staging from the brief before consulting references. Default to `node scripts/library.mjs method` and then one method id for a technique without source subjects or samples. Stop there unless a particular reference, comparison or source verification is requested. For an original concept with no selected reference, set reference to null and omit study. Keep the following case lookup for deliberate research.

For repeated style decisions start with the [compact style library](../library/guide.md). For timing evidence use [frame analysis](../evaluation/qa.md) and keep project measurements separate from transferable guidance.

Separate local technique from overall direction. For a style claim compare opening, development and resolution against directly observed shots. Record subject scale, negative space, motion path, timing of type and transition mechanics, plus a visible difference. A shared workflow proves no resemblance in art direction. If only index notes are available, identify the precise transferable action and leave overall resemblance unverified.

Search the bundled [OpenAI](openai.json) and [Anthropic](anthropic.json) studies by source and task. Use `node scripts/audit.mjs --find Anthropic` for the brand or add a term such as `meetings` or `horizon`. Default to offline use without fetching or playing originals. Distinguish launches, feature demos and presenter videos by ID. Keep timecodes separate.

Run `node scripts/audit.mjs --find desktop opening` or omit terms to list all. Use `node scripts/audit.mjs --reference ID` for samples, guidance and source. visual contains sampling notes. transfer includes suitable intent, suggested action, a failure to avoid and a check. Never present a proposed move as observed fact.

Read sample at (seconds) and frame together. Across wide gaps infer only visible endpoint differences. Decide what remains fixed, what moves and what becomes newly visible. Design the intervening action for project materials, duration and identity. Record index mode per [contracts](contracts.md). Samples are neither cut points nor timing presets.

| Opening question | IDs | Tradeoff |
| --- | --- | --- |
| Where does the tool operate? | vimeo-1161130375, vimeo-1052827364 | Locate work within workspace, drop context near a decision. Colors and opening copy vary |
| How does an input become work? | vimeo-1015752276, vimeo-1160883473 | Identify source or flaw, widen for comparison and return to the same location |
| What changed at entry? | vimeo-1129227761, vimeo-1024930683 | Lead with a new option in a familiar location only if it exists |
| How does progress read? | vimeo-1102033544, vimeo-1160883395 | Reserve status space without obscuring the target. Reframe when needed |
| How can many inputs become one decision? | YUYeHMsqbmY, 5qt_aGyAsKk | Follow notes into groups or requests into branches. Keep the human decision visible |
| Does the work reach the next person? | m7TJqx8CYG8, XpXImenrSPI | Match a detail on the recipient's screen or return to the request thread for review |
| Can a viewer test the result? | Ov-B6K1EsaI, uMsZ21ubIMM | Revisit a reference crop for a reconstruction. For a working model show a consequence |
| Can different images carry one idea? | 6a1QSJlsYpU, 1f13Bl1sYkw | Match a contour. Test legibility again when lettering crosses a light or dark boundary |
| Does a closing line need more time? | jVbGX7zJHi8 | Let the final image settle before adding text. Omit the line when the action already answers the question |

For source-free directions use `node scripts/library.mjs method` with `regroup`, `handoff`, `trace`, `motif` or `pause`, respectively. For the supporting cases use `style` in place of `method`.

The Anthropic studies cover official Claude and Anthropic channel uploads. Each record describes the video-only rendition in `coverage`. The scan decoded every frame and checked timing against the rational frame rate. Visual review covered each film at one frame per second, plus 20 evenly spaced frames including both ends and a consecutive pair at the largest mean absolute green-channel change in a reduced image. This can capture a fade or a final card. It does not identify a cut by itself. The notes retain selected observations, including that pair and extra samples for some actions. Frame indices start at zero. Audio was not reviewed.

For tools without standalone windows use real host, input and output. Distinguish simulations from measured behavior. See [desktop framing](../creative/art-direction.md).

## Original research

When asked to watch, verify or maintain the index, inspect originals. Index use alone cannot support a viewing claim.

1. Log title, source, duration, version and actual coverage. Verify player content. Watch broadly then inspect key sequences. Report sampling limits. Full musical analysis requires continuous listening.
2. Log subject, environment, perspective, motion, duration, transitions, cards, sound and product intervention. Compare adjacent frames around local changes.
3. Identify the audience question answered. Separate observation, measurement and interpretation. Require evidence for lens, software, budget and exact BPM.
4. Compare under equal conditions. Identify evidence retained in short and long edits.
5. Record a transferable relationship and limits. Preserve links. Verify on this product. Change the index only for requested maintenance.

route is a coarse legacy category. Choose with tag, visual, adapt and evidence. Preserve source, ranges, listening coverage and measurement basis. Avoid turning inference into brand rules.

For similar backgrounds compare space.from and to in seconds, start and end states and check as the trial criterion. Do not infer speed, curves or algorithms between samples. See [same-color staging](../direction/cinematography.md).

audio covers audible observations. Null means no full listening conclusion. audioEdit gives editing suggestions. Keep measured candidates in [music analysis](../audio/music-analysis.md). Use project audio for decisions.
