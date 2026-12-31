# Working files and commands

Use Node.js 24.22.3+. Commands below start in the skill directory. Use absolute project paths and fresh output paths. Create only the files the task needs.

Use [templates](../library/guide.md) for selective loading, [frame inspection](../evaluation/qa.md) for motion evidence. For structured tool-launch inspection see [story format](story.md). To merge a batch of scan summaries, give each report the case ID followed by a dot and a suffix, omitting the Vimeo prefix. Append the one-line stdout summaries to a project file, then run `node scripts/study.mjs summaries.jsonl > studies.json`. A null scan marks missing measurements. Keep local files out of the installed library.

```sh
node scripts/media.mjs scan ./footage
node scripts/gaps.mjs ./project.json
node scripts/board.mjs ./plan.html ./plan.json
node scripts/board.mjs --pair ./delivery ./plan.json ./project.json
node scripts/media.mjs audio ./source.mp4
node scripts/media.mjs qc ./film.mp4 30
```

Use --pair with a new directory, a filled plan and a review with cuts for the same project name. It creates linked plan.html and review.html. The single-page command can deliver a proposal before rendering. Existing destinations are protected.

## Language

Follow the user's language choices for each artifact independently. Each input may specify lang (language tag), dir (rtl for right-to-left) and ui (English template strings mapped to localized text). For example, `{"lang":"es","ui":{"Approve this version":"Aprobar esta versión","Request changes":"Pedir cambios"}}`. Supply translations for all relevant labels, prompts and replies in each file. Look up strings marked with double braces or __text in assets, plus Film plan and Review film for paired links. Unspecified labels fall back to English. This is a label mapping, not automatic translation. Write the project content directly in the chosen language. For fully localized reference notes, specialized layouts or diagnostic text, create a custom offline page. Test direction, typography, timing and exported feedback.

## Filled proposal

Supply a tradeoff per direction. Download creative brief exports only selected direction, goal, audience, name, format, duration, sound and constraints. Keep the full JSON for reopening the plan. Never send that full archive as a generation prompt. For a capability film see [director evidence](../direction/directing.md).

The agent provides the fields below. Explain the shot idea in direction and viewer takeaway in goal. Start beats at zero and increase seconds strictly. Describe visible change. Optional image paths point to PNG, JPEG or WebP inside the plan directory for embedding. Supply project-specific frames whenever appearance matters. Optional limits and musicCredit capture constraints and attribution. Include only client-facing data. Use the separate intake for draft loading.

Use the selected project's own values. The field lists below describe structure only. Brackets indicate arrays.

- Plan text fields — `name`, `audience`, `goal`, `direction`, `assets`, `sound`, `ratio`, `length`.
- `beats[]` — `at` in seconds, `visual` as text and optional `image` as a relative path.

For comparison add options with at least two entries. Each requires a unique label, direction, beats starting at zero and an image in those beats or a playable clip (relative MP4 inside the directory). Compare only the disputed segment if appropriate. Retain audio when mixes differ. Set selected to the recommended label or the first will be used. Keep shared fields at top level. Switching updates direction, preview and timeline. Replies and exports include the choice.

## Project review

With name and review, board shows evidence, gaps and decisions without cuts. With cuts it embeds MP4s. Use only authorized local files relative to the JSON. Embedding adds about one third to file size. Use a custom folder for large media.

- Root — `name` and a `review` object with `question`, `reason`, `context`, `claims` and optional `cuts`.
- `review.context` — `audience`, `promise`, `subject`, `constraints`.
- `review.claims[]` — `question`, `answer`, `evidence`, `visual`, `gain`, `status` and optional `at` in seconds.
- `review.cuts[]` — `name`, `file`, `why` and `scenes[]` containing `at`, `title`, `note`.

First cut is recommended. Start scenes at zero and increase strictly. Match claim at to a primary scene start. Omit before editing. Use status verified, illustrated, missing or conflict. For unverified items supply impact, next and owner (agent or user). gaps checks fields, flags, repeated descriptions and scene mapping. Verify accuracy and meaning independently.

## Intake

Without input or review or beats, board creates an optional intake. Supported fields include name, audience, goal, assets, limits, music, musicCredit, sound, notes, ratio, length, direction, reference (case ID), materials and confirmed (string arrays). Use the filled proposal or custom page for actual decisions.

## Media reports

Install FFprobe and FFmpeg on PATH for scan, audio and qc. Scan reads metadata. Audio decodes the first track to 16 kHz mono and measures RMS every 10 ms. Six-second windows estimate candidate periods in milliseconds by autocorrelating energy rises. Below −50 dBFS for 150 ms is quiet. Split long inputs to limit memory and retain offsets.

qc expects audio. For deliberate silence without an audio stream use `node scripts/media.mjs qc film.mp4 30 --silent`. Unexpected or missing audio, black intervals, stream duration mismatch over 80 ms, peak above −1 dBTP, invalid loudness or target duration error over 50 ms trigger exit 2. Decoding errors return 1. Review against the brief and destination.

## Reference and shot audit

Keep audit.json private. For original work set reference to null and omit study. When a specific reference is selected, use its ID and index mode for indirect observations. Target times are film seconds. For direct study use viewed with study.id, from, to and observed in source seconds. See [delivery](../evaluation/delivery.md) for additional shot and sound fields.

```sh
node scripts/library.mjs method
node scripts/audit.mjs film.mp4 audit.json
node scripts/audit.mjs film.mp4
```

- Root — `reference`, optional `study` and `shots[]`.
- `study.target` — `from`, `to`, `before`, `action`, `after`, `evidence`. Keep film times distinct from observed source times.
- `shots[]` — `from`, `to`, `surface`, `before`, `after`, `gain`. Include `holdReason` when the state stays unchanged.

Cover the full film at actual cuts, including examples. Record the cost in information or rhythm of removal in gain. Set removable true for dispensable shots. Compare overlay and visibleText for redundancy. Setting both preexisting and claimsGenerated flags a conflict. The script checks supplied data and cannot prove viewing or comprehension.

FFmpeg samples 96×54 grayscale at 6 fps. Pixel differences count from 14 levels. limitedMotion requires at least 2 seconds with at most 2% changing per step and a union of at most 12% (changedPercent). Isolated changes of at least 20% indicate candidate cuts. Events more than 0.25 s from listed starts enter unlistedChanges. Large changes within 0.35 s are grouped into sustainedChanges. Check for fast edits, fleeting motion, equal-luminance colors and fine type manually. Exit 2 means review, 1 execution failure and 0 no flags.

## Production routing

For a film or proposal, save the original decisions in brief.json. Mark user choices specified, explicitly authorized choices delegated and open major choices unresolved. Handle reversible details within scope. Never infer delegation from silence. For example, a user who chose the look and authorized story and sound decisions can go straight to production.

```json
{
  "requestProposal": false,
  "planningOnly": false,
  "decisions": {
    "goal": "specified", "audience": "specified", "visualStyle": "specified",
    "story": "delegated", "assets": "specified", "sound": "delegated", "delivery": "specified"
  }
}
```

Run `node scripts/preflight.mjs ./brief.json --route` to choose the mode. Keep a filled plan.json beside the brief in both modes using the board format above. In proposal mode preflight creates and opens plan.html. To preserve an existing custom page set customPlan to true in brief.json. Test the page before the cut. For open decisions include recommendations and record the user's actual answers in brief.json under resolutions, for example `"resolutions":{"sound":"User chose silence"}`. Preserve the original statuses. Direct mode skips plan.html.

Run `node scripts/preflight.mjs ./brief.json` before production. Only exit 0 with produce permits a cut. Exit 1 requires fixing the inputs. Exit 2 means deliver-proposal and stop for planning alone, or await-decision and ask about pending choices, then rerun. The HTML check only detects missing or empty pages. Test interactions in a browser. Run delivery.mjs with the film and audit.json beside brief.json. It embeds the film in review.html and opens the page. Provide viewer-facing shot gains as chapter titles. For headless runs append --no-open to either stage. Use fresh folders for revisions to preserve feedback.
