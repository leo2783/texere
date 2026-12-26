# Working files and commands

Use Node.js 20+. Commands below start in the skill directory. Use absolute project paths and fresh output paths. Create only the files the task needs.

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

The agent provides the fields below. Explain the shot idea in direction and viewer takeaway in goal. Start beats at zero and increase seconds strictly. Describe visible change. Optional image paths point to PNG, JPEG or WebP inside the plan directory for embedding. Supply project-specific frames whenever appearance matters. Optional limits and musicCredit capture constraints and attribution. Include only client-facing data. Use the separate intake for draft loading.

```json
{"name":"Map","audience":"Travelers","goal":"Find the next turn","direction":"Start on the result and revisit the choice","assets":"Screen capture","sound":"Location audio","ratio":"16:9","length":"15 seconds","beats":[{"at":0,"visual":"Route fills the screen","image":"frames/result.jpg"},{"at":4,"visual":"Return to the route selection"}]}
```

For comparison add options with at least two entries. Each requires a unique label, direction, beats starting at zero and an image in those beats or a playable clip (relative MP4 inside the directory). Compare only the disputed segment if appropriate. Retain audio when mixes differ. Set selected to the recommended label or the first will be used. Keep shared fields at top level. Switching updates direction, preview and timeline. Replies and exports include the choice.

## Project review

With name and review, board shows evidence, gaps and decisions without cuts. With cuts it embeds MP4s. Use only authorized local files relative to the JSON. Embedding adds about one third to file size. Use a custom folder for large media.

```json
{
  "name":"Map",
  "review":{
    "question":"Is the junction clear?",
    "reason":"A closer view reveals the turn.",
    "context":{"audience":"New users","promise":"Recognize the turn","subject":"Route selection","constraints":"Mobile"},
    "claims":[{"question":"Which road?","answer":"Left fork","evidence":"capture.mp4","visual":"Route expands","gain":"Identify the fork","at":0,"status":"verified"}],
    "cuts":[{"name":"Wide","file":"clip.mp4","why":"Orientation","scenes":[{"at":0,"title":"Junction","note":"Check road labels"}]}]
  }
}
```

First cut is recommended. Start scenes at zero and increase strictly. Match claim at to a primary scene start. Omit before editing. Use status verified, illustrated, missing or conflict. For unverified items supply impact, next and owner (agent or user). gaps checks fields, flags, repeated descriptions and scene mapping. Verify accuracy and meaning independently.

## Intake

Without input or review or beats, board creates an optional intake. Supported fields include name, audience, goal, assets, limits, music, musicCredit, sound, notes, ratio, length, direction, reference (case ID), materials and confirmed (string arrays). Use the filled proposal or custom page for actual decisions.

## Media reports

Install FFprobe and FFmpeg on PATH for scan, audio and qc. Scan reads metadata. Audio decodes the first track to 16 kHz mono and measures RMS every 10 ms. Six-second windows estimate candidate periods in milliseconds by autocorrelating energy rises. Below −50 dBFS for 150 ms is quiet. Split long inputs to limit memory and retain offsets.

qc expects audio. For deliberate silence without an audio stream use `node scripts/media.mjs qc film.mp4 30 --silent`. Unexpected or missing audio, black intervals, stream duration mismatch over 80 ms, peak above −1 dBTP, invalid loudness or target duration error over 50 ms trigger exit 2. Decoding errors return 1. Review against the brief and destination.

## Reference and shot audit

Keep audit.json private. Use the chosen reference ID and index mode by default. Target times are film seconds. For direct study use viewed with study.id, from, to and observed in source seconds. See [delivery](../evaluation/delivery.md) for additional shot and sound fields.

```sh
node scripts/audit.mjs --find desktop opening
node scripts/audit.mjs --reference bJldMYfRvMQ
node scripts/audit.mjs film.mp4 audit.json
node scripts/audit.mjs film.mp4
```

```json
{
  "reference":"bJldMYfRvMQ",
  "study":{"mode":"index","target":{"from":0,"to":3,"before":"Two route options","action":"Expand the chosen route","after":"Junction fills the frame","evidence":"Previously obscured fork is visible"}},
  "shots":[
    {"from":0,"to":3,"surface":"graphic","before":"Two routes","after":"Selected junction","gain":"See where to turn"},
    {"from":3,"to":5,"surface":"graphic","before":"Destination","after":"Destination","holdReason":"Read address","gain":"Confirm destination"}
  ]
}
```

Cover the full film at actual cuts, including examples. Record the cost in information or rhythm of removal in gain. Set removable true for dispensable shots. Compare overlay and visibleText for redundancy. Setting both preexisting and claimsGenerated flags a conflict. The script checks supplied data and cannot prove viewing or comprehension.

FFmpeg samples 96×54 grayscale at 6 fps. Pixel differences count from 14 levels. limitedMotion requires at least 2 seconds with at most 2% changing per step and a union of at most 12% (changedPercent). Isolated changes of at least 20% indicate candidate cuts. Events more than 0.25 s from listed starts enter unlistedChanges. Large changes within 0.35 s are grouped into sustainedChanges. Check for fast edits, fleeting motion, equal-luminance colors and fine type manually. Exit 2 means review, 1 execution failure and 0 no flags.
