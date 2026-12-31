# Motion trials and delivery

Test one real input and result before locking the storyboard. Show the moment of creation, correction, comparison or completion. If preparation and confirmations dominate, let output fill the frame and reveal necessary operations through visible differences. Prototype the hardest join early.

| Risk | Trial and rejection criteria |
| --- | --- |
| Whole page as a shot | Hide cursor and instructions, lock camera and compare. Follow checks, cards or button changes with actual consequences. Use real controls and meaningful detail. Reserve full workflows for tutorials and interactive pages |
| Rotating thumbnails, cards and headings | Track one asset changing content, order, interval or environment. Rebuild if only scale, drift or background changes |
| Teaser followed by replay | Identify new information. Repeat only enough for recognition then continue. Remove redundant audiovisual repeats |
| Same result in player and ending | Ignore frame, size, copy and recoloring. Count time without development. Merge repackaging. Show requested edits actually affecting material |
| Devices, paper and hinges | Check [projection](../direction/projection.md), contacts, thickness, type, force and overlap. Repair sliding surfaces or penetration before proceeding |
| Passage or masking | Check partial overlap per [projection](../direction/projection.md). Reject misaligned path and visible opening despite a smooth cut |
| Effects without development | Listen to layers separately per [sound](../audio/sound-design.md). Compare opening, action, result and ending. Remove repeated effects, default sweeps and unexplained high tones for comparison |

## Export checks

Use real rough and final MP4 files. Create audit.json per [contracts](../references/contracts.md). With no external reference set reference to null, omit study and retain shots. Keep production notes private.

- Set each shot surface to graphic, ui, spatial or live. Split mixed scenes by verification need. For ui describe the actual content change in change. For spatial record projection and occlusion checks in projection. Record moving joints per projection guidance.
- Set sound, e.g. `{"sound":{"mode":"score","file":"audio/score.wav","at":8.4,"turn":"Harmony opens on reveal as close taps stop"}}`. Resolve the score stem relative to audit.json. Use film seconds. For requested location, voice, effects or silent modes include reason. Preserve the original request on tool failure per [fallback](../audio/fallback.md).
- Run `node scripts/delivery.mjs film.mp4 audit.json` from the skill directory for each cut. Keep audit.json, brief.json and plan.json together. Verify the reported pages exist and open, then give the user clickable links. Use --no-open only for unattended runs. The --media-only option skips page delivery for isolated diagnostics. Optional top-level seconds sets target duration. Exit 1 means execution failure, 2 requires attention and 0 means no automated flags. Address blockers first for revise. Inspect checks for review. Repair actual defects. Document intentional holds, comparisons and reprises with exact times and reasons. Never change labels, add filler or move unrelated elements just to clear flags.

## Occlusion samples

For important overlaps add an occlusion array to each affected shot. Record partial overlap time at, kind (through, behind or wipe) and visible evidence. Sample entry and exit separately. Omit for unrelated shots. Text hints catch only some missing declarations. Inspect the actual picture.

For predictable composites select two points from layer originals and intended path. visible samples a feature that should remain visible, inside the opening when applicable. cover samples where foreground should obscure the subject. Use fractional width and height from top left and expected hex color. Avoid edges, highlights and fine detail.

```json
{"occlusion":[{"at":2.4,"kind":"through","evidence":"The photo top remains visible inside the sleeve while its lip covers the base","visible":[0.48,0.42,"#eee6cc"],"cover":[0.48,0.54,"#344358"]}]}
```

The script decodes the film with tolerance 36 per channel. Omit both points when colors are unreliable and inspect frame by frame. Matching points cannot establish geometry or continuity. Investigate failures against originals. Never derive expectations from a faulty export.

## Limits

The first video and audio streams are checked. Similar low-resolution grayscale motion and two-second volume envelopes are logged separately over up to 180 seconds. recurring checks sparse edges once a second across scales and positions. Quiet regions use mono windows of 50 ms below −50 dBFS for at least one second. Inspect full-size frames, geometry and complete mix for meaning, instrumentation and perspective. Verify playback then apply [QA](qa.md).
