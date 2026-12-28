# Implementation examples

Open only the recipe for the operation chosen in the shot design. For radial transformation and shared plane projection see [timing and geometry](wave.md).

## Canvas compositing

Run `node scripts/library.mjs use matte`. Import matte from library/matte.mjs. Use the timeline chosen above for each opaque scene. Use logical dimensions when the canvas is scaled. Draw the shared object once above the mask so it cannot double. Combine scatter.mjs for trajectories, camera.mjs for projection and matte.mjs for visibility.

```js
const u = (frame - first) / (last - first)
matte(ctx, u, c => drawOutgoing(c, frame), c => drawIncoming(c, frame), {
  mode: 'dots', origin: [anchorX / width, anchorY / height], width, height
})
```

Dots grow from a normalized origin with deterministic delays. Slats use staggered parallel strips oriented by angle in radians. Aperture uses a polygon with count sides. Keep seed fixed when seeking fractional frames. The endpoints show the exact source and destination.
