# Motion design

Separate the viewer's task from the mechanism. For example, grouping can show a person's choice, an automatic sort or parallel work. Test which explanation the motion implies. A moving pointer suggests a decision by the operator. A reflow without a pointer can show an automatic change. Branching links can explain simultaneous work. See the [library](../library/guide.md) for alternatives and [pacing](pacing.md) when movement is smooth but information arrives at the wrong time.

Define the world geometry, object transforms and camera separately. Project every shared surface, attachment and contact through the same lens. For flat artwork in space, attach the surface and its details to the same projected plane. Check near and far edges independently. A fixed center alone cannot detect a front-facing texture pasted onto a tilted surface.

When playback looks uneven, use `python -B scripts/cadence.py film.mp4` with the frame analysis dependencies. Compare uneven presentation steps, near-static intervals, isolated change spikes and reversing corners. Holds are inclusive frame pairs. Motion estimates use a 640 by 360 grid. Inspect flagged regions across several adjacent originals. Particles and deliberate rebounds can create reversals. Regular timestamps alone do not establish smooth movement.

Render type and its container in one coordinate space. Prefer scaling a stable text layout over rounding font sizes independently on every frame. Check both position and velocity across camera joins. For fine lines rotating quickly, sample the continuous scene several times inside the shutter interval, then average before encoding. Keep still labels crisp. Confirm real-time playback independently of offline measurements.

List initial state, trigger, changing quantity, final state and reading time. Keyframe primary motion first. Stagger secondary movement where useful.

- Input and editing. Pause at semantic breaks. Preserve keyword formation and submission feedback without line jumps.
- Selection and reordering. Keep the object recognizable. Respond quickly over short distances and allow tracking time over longer distances.
- Physical subjects and cameras. Derive acceleration, inertia and stopping from mass, pivot and friction. Use rebound only when justified.
- Kinetic type. Use baselines, spacing, masks and scale to reveal relationships. Check complete sentences at normal speed.

Remove entrances and watch again. Record or rebuild real action if the product never changes. Hold still when necessary for comparison.
