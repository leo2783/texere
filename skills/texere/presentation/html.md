# Interactive proposals

Identify the decision before choosing the interface. Prefill known information and give a recommendation. Make consequential differences interactive. Templates are optional. Create custom HTML when useful. Use the language chosen for each deliverable. Localize controls and feedback as well as content.

| Decision | Present | Enable |
| --- | --- | --- |
| What can we show? | Real thumbnails, ranges, supported claims and gaps | Inspect usage and flag reshoots |
| Which narrative? | Continuous short edits of the same material | Compare in sync, switch and explain preference |
| Why this selection? | Trace an asset to the timeline | Inspect inclusion or rejection and replace sources |
| Which mix? | One shot with different mixes or markers | Loop at normal speed, switch tracks and log issues |
| Finished cut | Player, chapter navigation and timed notes | Add, reopen, delete and export versioned feedback |
| Missing evidence | Known facts, gaps and shortest remedy | Fill unresolved conditions or return a draft |

Lead with the material being judged. Remove generic introductions, duplicate labels and visible-action descriptions. Let viewers watch before explaining. Review pages contain playback, version and scene controls, timed comments and reply only. Exclude intent, audits, gaps and production instructions even from hidden sections and embedded data. Hide redundant switching for one version. Show copy after feedback exists. Surface missing dependencies and persistence warnings when relevant.

## Returning feedback

For a local review, run `node scripts/feedback.mjs <delivery-folder>` on the viewer's computer and share its loopback URL with that viewer. Keep one folder per cut. Added or removed notes and explicit plan decisions persist beside the pages as `review.feedback.json` and `plan.feedback.json`. Read those files when asked for revisions. Check scope and timestamps, including your latest export. Refresh a second browser session to verify persistence. Never embed previous comments in a different cut.

Generated plan and review pages include [feedback.js](../assets/feedback.js). For custom HTML inline it once and call `bindFeedback({scope,container,read,restore})` with a distinct cut and page ID, an element, a JSON state reader and a validating renderer. Call the returned function after each explicit edit. Keep media references inside the delivery folder. Directly opened HTML uses browser storage only. Explain the difference, offer JSON export/import and distinguish saved, pending, conflicting and failed writes. Never describe a copied reply or local browser draft as saved to the project.

## Staged delivery

Keep proposal design separate from the film. Resolve the creative premise before generating HTML. Compare different viewer outcomes or meaningful tradeoffs. Use one material study at a time. Explain the recommendation, what it leaves out and which uncertainty remains. Load the page template only through board.mjs. Pass only the compact decision export to production with original materials. Never give an agent a previous proposal as its creative starting point. If the actual page is explicitly the subject, test it before filming and faithfully match its controls and outcomes.

When [preflight](../references/contracts.md) requires a proposal, create plan.html before production with recommendation, goal, audience and key images visible immediately. Use representative frames or short animated previews, timing, tradeoffs, sound and editable recommendations. Enable approval or targeted revisions. Include the choice in a reply users can return to chat. Avoid implying automatic rerender. Keep blank collection forms separate as intake.html.

Use custom pages or [working files](../references/contracts.md). Stop for planning-only requests. For full commissions clarify unresolved major decisions, otherwise proceed within authorization. Create review.html once a cut exists. Link the two pages only when both exist. Direct production needs only the review page. Preserve user edits. Plan changes do not update the film automatically. Deliver usable HTML.

Apply [decoration tests](../creative/art-direction.md). Remove fake controls, page numbers and purposeless arrows. Keep focus, selection and comfortable hit targets clear (at least 44×44 px on primary controls and navigation links). Never leave hidden `<img>` elements with empty `src=""` that register as broken images on initial load; set or append them only when opened. Offer a primary action immediately. Align all timestamps. Distinguish real, simulated and missing assets. Expand relevant tools, setup, risks and alternatives by outcome. Explain explicit file export, copy and reload for offline work. Verify first load, switching, video playback, narrow mobile and desktop screens, approval, revision and reload in a real browser, not DOM mocks alone.
