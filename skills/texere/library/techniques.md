# Implementation examples

Open only the recipe for the operation chosen in the shot design. For radial transformation and shared plane projection see [timing and geometry](wave.md).

## Timing a change

For a comparison, keep the subject fixed and vary one property. Place this script beside the library directory. Save the same `{fps,beats}` as JSON for `node scripts/rhythm.mjs plan score.json`.

```js
import {rhythm, sequence} from './library/rhythm.mjs'
const fps = 30
const beats = [
  {id:'locate', seconds:2, motion:1.2, read:.6},
  ...sequence(['warm','cool'], 1),
  ...sequence(['mist','rain','snow'], [.5,.3,.2]),
  {id:'chosen', seconds:2, motion:.4, read:1.5}
]
const score = rhythm(beats, fps)
const state = score.at(60) // warm is already visible here
```

Draw frames 0 through score.frames − 1. Use state.id to choose the result, state.t for linear travel or state.eased for a soft arrival. Use the global frame for motion that must cross boundaries. A row starts at from and ends just before to. The settled frame shows the destination. A read reserve protects complete frames after arrival. Cuts use zero motion. Lengthen a row if rounding leaves too few samples. Changing easing alone keeps all intervals unchanged.

If variants need labels to tell them apart, slow the comparison or show fewer. If the viewer must assess each result, redistribute the burst into even holds. Retain the fast version only if it communicates range without hiding the decision.

## Canvas compositing

Run `node scripts/library.mjs use matte`. Import matte from library/matte.mjs. Use the timeline chosen above for each opaque scene. Use logical dimensions when the canvas is scaled. Draw the shared object once above the mask so it cannot double. Combine scatter.mjs for trajectories, camera.mjs for projection and matte.mjs for visibility.

```js
const u = (frame - first) / (last - first)
matte(ctx, u, c => drawOutgoing(c, frame), c => drawIncoming(c, frame), {
  mode: 'dots', origin: [anchorX / width, anchorY / height], width, height
})
```

Dots grow from a normalized origin with deterministic delays. Slats use staggered parallel strips oriented by angle in radians. Aperture uses a polygon with count sides. Keep seed fixed when seeking fractional frames. The endpoints show the exact source and destination.
