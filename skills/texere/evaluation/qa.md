# Acceptance and fallback

Use inspectPresentation from scripts/clearance.mjs at each visible state and transition. Pass {frame,viewport,labels,choices,layers}. Labels carry id, bounds before clipping and effective alpha. Each offered choice needs a visible cue with bounds and enabled=true, including text or keyboard actions. Check every option before selection. Mark unavailable options disabled only when disclosed. Submit mutually exclusive foreground layers with id, bounds and effective alpha after occlusion to detect ghosted text. Check each moving label against the intersection of all active clipping regions, including insets. Inspect flags against actual pixels.

For each defect, identify the intended effect, the constraint it depends on, and an observation that could disprove the diagnosis. Include a failing control and a passing variation with different content. Preserve original evidence. Separate mechanical checks from judgments of style, meaning and musical fit.

For perspective, import checkProjection from scripts/projection-check.mjs. Pass samples of {frame,id,world:[x,y,z],screen:[u,v]}, a frame-to-camera function and a tolerance in output pixels. Measure screen landmarks independently from the renderer or image. Include tilted edges, surface contact and stationary anchors. Sample procedural motion at half frames. A blended frame cannot prove physical contact. Inspect only the worst misses and adjacent frames.

Measure every frame where two protected elements are visible together, including fades. Use the renderer to export ink bounds after projection. For example `{"from":4,"to":4,"minGap":6,"frames":[{"frame":4,"a":[10,20,35,40],"b":[44,20,60,40]}]}` uses left, top, right and bottom in pixels. Run `node scripts/clearance.mjs bounds.json`. Check overlapping boxes against real masks for irregular shapes. Verify the closest approach in the actual encode.

Use `node scripts/intervals.mjs scan.jsonl 0.01 2` to group frames with at least one percent changed area across gaps of up to two quiet frames. Inspect the peak and boundaries of a group to distinguish a motion, cut or transition. Narrow the crop for small controls. Use measured positions to plot speed over time. A centroid can shift when a shape deforms even if its anchor stays fixed.

| Visual regression | Failure example | Retest |
| --- | --- | --- |
| Brand clearance | A moving object touches the mark at its closest approach | Compare projected bounds or rendered masks throughout the entrance against project clearance |
| Edge fragments | A cropped suffix remains while its panel moves out | Step the entire exit at thumbnail size. Hide the label as a unit or keep it complete until the cut |
| Category ambiguity | Example artwork and an install command leave the advertised product category unclear | Read the final lockup muted without the brief. Record the category, name and action actually visible |

For a planned constant-rate render pass `--expect N` with the intended number of frames, including the last one. Check the muxed file even when the duration looks correct. Shortest-stream trimming can discard the final picture. For a tool launch, test whether a newcomer can tell what is installed, what they supply and what comes out. If the demo product could be mistaken for the advertised tool, clarify the relationship in the actual request, invocation or end lockup. Repeat muted at narrow width.

Frame analysis requires FFmpeg, ffprobe, Python 3.10+, NumPy and opencv-python-headless. Set TEXERE_PYTHON for a virtual environment. A YouTube watch URL additionally needs yt-dlp and Node. Only a silent video stream is requested. Keep a local source for repeat measurements.

If yt-dlp is installed as a Python module the tool can run it through the current interpreter. With uv installed, `--uvx` explicitly requests the yt-dlp package and its default dependencies via uvx. Only use authorized sources.

| Command after node scripts/frames.mjs | Evidence |
| --- | --- |
| film.mp4 --out scan.jsonl --step 0.5 --track | Every presentation timestamp, relative seconds, changed components and sparse feature transform in a normalized 224 by 128 analysis grid. Half rows point to adjacent originals |
| film.mp4 10-14 strip.png --step 0.5 | Numbered originals interleaved with labeled 50% blends. These are comparisons, never proof of intermediate motion |
| scan.jsonl 10-14 | Only selected rows |
| scan.jsonl --event return | Inspect checkFrame and both neighbors for short reversals |
| film.mp4 --roi 0.1,0.2,0.6,0.5 --color FF5500 --tolerance 15 | Normalized crop x,y,width,height. Trace centroid of matching pixels, velocity and acceleration in crop units per second and per second squared |

Treat affine estimates as apparent movement of visible features. Low support, multiple matching colors, occlusion and independent motion limit interpretation. Inspect scattered changes, bands and stepping in sequence before inferring an effect. To compare audio attacks run `node scripts/sync.mjs film.mp4 scan.jsonl 30 60` on aligned tracks. Positive offsets indicate later audio. Verify by ear.

Audit style on a muted thumbnail strip and at delivery size. For each scene record the first point of focus, readable type, color role, balance, scale, depth order, materials, light direction, trajectory, effect density and recognizable brand detail. Compare a pair across every style change. Explain what stays, why the change helps and what would be lost without the effect. Check originality against the reference and whether the input, outcome and next action are recognizable without narration. Missing evidence stays unverified.

Use [frame analysis](../scripts/frames.mjs) on the final encode. Run `node scripts/frames.mjs file.mp4 > report.json`. Rows use zero-based display order, seconds relative to the first frame, mean RGB difference and changed area fraction. Cells are row-major on an 8 by 8 grid. A candidate is a review cue. Compare adjacent original frames at full size before recording a defect. Inspect intended holds, hard cuts and stepped animation against the brief. The downscaled comparison can miss small changes. For a join run `node scripts/frames.mjs file.mp4 40-48 join.png` with inclusive frame numbers.

Verify fixes against the affected footage and adjacent joins. For visual judgments keep the viewing size, mute state and specific observable condition in the project. Preserve intentional exceptions with reasons.

Run all applicable axes below before final sign-off and record passed, needs work, unverified or inapplicable with evidence and conditions. Distinguish complete data, visible proof, independent muted AI blind watch (no plan, brief or source code) and real human audience testing. Label self-assessment explicitly.

| Audit axis | Primary check / script | Return to |
| --- | --- | --- |
| Technical | `media.mjs qc`, `delivery.mjs` (decode, codec, frame count `--expect N`, loudness, peaks, A/V sync) | [Render](../production/render.md) |
| Frame-by-frame | `frames.mjs --track --step 0.5`, `intervals.mjs`, `clearance.mjs` (jumps, flashes, returns, holds, edge fragments, mark clearance) | [Transitions](../direction/transitions.md) |
| Visual style | Muted thumbnail strip + full size + morph midpoints (hierarchy, type, color roles, settled landings, brand clarity) | [Art direction](../creative/art-direction.md) |
| Motion & effects | `frames.mjs --roi --color`, `sync.mjs`, `interact`/`scatter` endpoint & midpoint checks (easing, inertia, sync) | [Motion](../direction/motion-design.md) |
| 3D & projection | `delivery.mjs` spatial `joints` + `occlusion` samples (perspective, contacts, entry/exit overlap, lighting) | [Projection](../direction/projection.md) |
| Narrative | Inspect actual inputs and outcomes, paired frames and the full cut. Optional story.mjs checks supplied notes and extracts evidence. | [Story](../creative/storytelling.md) |
| Promotional impact | Muted self-review of the export covering product identity, obstacle, demonstrated uses and next step. Disclose human testing status. | [Creative strategy](../creative/creative-strategy.md) |

| Test | Inspect | Return to |
| --- | --- | --- |
| Subject | Check that the first action demonstrates the intended use and the whole film identifies the product. For a workflow, establish the task early and keep the example subordinate. | [Stage checks](gates.md) |
| Proof | Compare promises with originals and outputs. Check button-only actions, missing baselines and misleading simulations | [Assets](../context/asset-analysis.md) |
| Explanation | Hide copy and mute related narration line by line. Remove redundant explanation and competing type | [Story](../creative/storytelling.md) |
| Gain | Test removal at real cuts, including nested examples. Replace, magnify or merge actions distinguishable only by labels | [Stage checks](gates.md) |
| Action | Play muted at speed. Track input, selection, change and outcome. Inspect cuts, midpoints, cards and cursor | [Story](../creative/storytelling.md) |
| Occlusion | Pause on partial visibility. Identify feature, edge and route. Log entry and exit separately | [Projection](../direction/projection.md) |
| Art | Compare frames and transitions at equal size for legibility, overlap, casts, hierarchy and identity | [Art direction](../creative/art-direction.md) |
| Sound | Listen through the final file. Check sync, speech, music, ambience, seams, tail, loudness and peaks | [Sound](../audio/sound-design.md) |
| Decoration | Remove individual elements. Preserve identity, function, focus, disclosures and genuine controls | [Art](../creative/art-direction.md) |
| Web | Open each delivered page. Test links and available actions including proposal approval or timed review notes as applicable. Check persistence, first-use clarity and absence of internal reports in source | [HTML](../presentation/html.md) |
| Files | Decode, specs, duration, black frames, silence, subtitles, language and reproduction | [Render](../production/render.md) |

Disclose missing originals, missing audio or frame-only coverage. Rerun affected segments, adjacent joins and full playback. Report significant results, accessible files and remaining limits.

Repeat the most important demonstrated action in the delivered artifact. Switch options, play previews and confirm choice or timestamp follows the reply. Synchronize mismatched sources and retest. A simplified simulation cannot replace required functionality. Apply [stage checks](gates.md).
