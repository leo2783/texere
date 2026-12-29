# Motion templates

Choose at the smallest useful level. Use `core` for time, transforms and constraints. Pick an operation to change one state. Use `compositions` when multiple operations must agree on an object's position or ownership. Use `rhythm` to vary the spacing of meaningful changes. Run `node scripts/library.mjs route <method-or-case-id>` to compare alternatives. Read the selected source comments for units, tradeoffs and failure signs. If removing a gesture leaves the same inference, try the simpler version.

For narrative decisions, run `node scripts/library.mjs story` to list symptoms. Pass one id, Chinese term or English term after `story` to retrieve the concept with a camera option and a trial edit. Select by the viewer's missing inference. Keep the camera suggestion only if it makes that inference easier.

Decide the subject, its initial and final states, the operation and the reason for the cut before consulting a template. Search by the needed operation with `node scripts/library.mjs list <term>`. Inspect the matching id with `node scripts/library.mjs use <id>` for its module, cost, dependencies, API, join and checks. Consult [implementation examples](techniques.md) for the selected operation only. Leave unused recipes outside the working context.

For filming questions use `node scripts/library.mjs shot` then supply the id. For an editorial technique use `node scripts/library.mjs method <id>`. Detailed sources belong to [reference study](../references/research.md). For visible choices show the actual interaction. Keep complete text shaping units together and verify the last line remains readable.

Evaluate at t = frame / (frameCount - 1), including both endpoints. Use t = 1 for a single frame. Sample procedural animation directly at fractional time for true subframes. Avoid joining two identical endpoints by accident. Pass the same frame number, resolution, frame rate, alpha convention and color space to each engine. Benchmark one second before selecting full resolution.

For a creative tool, trace the input through a visible operation into the finished work. Keep the same composition when it clarifies the difference. Choose the motion that reveals the change and inspect the result at playback speed.

Search index.json by intent. Load only the selected module. Use its deterministic time parameter for offline rendering. For spatial movement, share a world coordinate system across depth layers. Keep type on its surface. For dense effects sample the actual subject into points, stagger release, carry momentum across the join and resolve to a sharp destination. Match cuts on silhouette or travel. Remove effects that obscure the cause.

Use projected Canvas for point clouds and simple surfaces, Three.js for textured meshes and depth testing, Blender Python for materials and shadow passes, or native C++ for simulations exceeding the measured frame budget. Export frames at the delivery rate.

Run node scripts/frames.mjs film.mp4 and inspect flagged frames with their neighbors. Test opening recognition, input continuity, legibility, clipped objects, end action and distinct outcomes using time ranges and observable conditions. Record each failure with expected behavior and evidence. Correct the underlying cause in the project and verify the next export. See [QA](../evaluation/qa.md).
