# <img src="https://raw.githubusercontent.com/leo2783/texere/main/skills/texere/assets/logo.svg" width="44" height="44" alt=""> Texere

English · [繁體中文](./README.zh-TW.md) · [Website](https://leo2783.github.io/texere/?lang=en) · [npm](https://www.npmjs.com/package/@texere-labs/skill) · [Releases](https://github.com/leo2783/texere/releases)

Texere is an agent skill for making product launch films from a working project, screenshots or screen recordings. Go from storyboard to finished film, or start with a list of shots you still need.

| 0.2.0 · Follow the Moon | 0.1.1 · Hear Every Layer | 0.1.0 · Night Crossing |
| --- | --- | --- |
| [![Jupiter and its orbiting moon](https://raw.githubusercontent.com/leo2783/texere/main/examples/follow-the-moon/poster.jpg)](https://leo2783.github.io/texere/?lang=en&film=0.2.0#films) | [![Bouncing spheres, a bass cone and waves of strings](https://raw.githubusercontent.com/leo2783/texere/main/examples/hear-every-layer/poster.jpg)](https://leo2783.github.io/texere/?lang=en&film=0.1.1#films) | [![Train crossing a viaduct](https://raw.githubusercontent.com/leo2783/texere/main/site/src/daylight.webp)](https://leo2783.github.io/texere/?lang=en&film=0.1.0#films) |
| [▶ Watch 1:00](https://leo2783.github.io/texere/?lang=en&film=0.2.0#films) · See a timestamped note turn a wide shot into a tracking shot. | [▶ Watch 1:00](https://leo2783.github.io/texere/?lang=en&film=0.1.1#films) · See how one synth screenshot becomes a storyboard and three animated sound layers. | [▶ Watch 0:22](https://leo2783.github.io/texere/?lang=en&film=0.1.0#films) · Follow a train from daylight into night. |

## Quick start

With Node.js 24.22.3 or later, run this command in your terminal and choose your agent.

```sh
npx @texere-labs/skill install
```

### Advanced installation options

By default, Texere installs all 57 OpenAI and Anthropic film studies. Choose the collection with `--brand` and the destination with `--agent`. Any combination works.

| Option | Values |
| --- | --- |
| `--agent` | `codex`, `claude`, `all` (all detected agents) |
| `--brand` | `openai` (27 films), `anthropic` (30 films), `all` (default) |

For example, install only the OpenAI collection for Codex.

```sh
npx @texere-labs/skill install --agent codex --brand openai
```

For a custom destination, replace `--agent` with a directory path, as in `npx @texere-labs/skill install ./skills`.

## Example prompts

Select Texere in your agent. You can ask for a shot list, a storyboard or a finished video.

**Follow the Moon · Storyboard and revision**

> Turn this star chart into a 20-second launch film. Compare a wide opening with a shot tracking the moon. Let me mark where to change the framing on the review page.

**Check your footage**

> Review these screenshots and recordings. Which features can I already show clearly? Give me a prioritized list of shots I still need.

**Study a reference**

> Find the Anthropic film about Claude Meetings in the offline catalog. How does it show a brainstorm becoming a plan? Adapt that idea to my footage and tell me what I still need to capture.

**Compare openings**

> Storyboard two openings from the same recording. Start one with the result and the other with the action. Show them side by side and wait for my pick before editing.

**Make a launch film**

> Make a 20-second launch film in English for this project. Pick one feature with a clear before and after. Make it easy to follow for someone seeing the product for the first time. Keep the interface sounds and skip the voiceover.

## Deliverables

When the brief settles the major choices or delegates them to Texere, production can start directly. Request a proposal or leave a major choice open to preview the storyboard, pacing and music in `plan.html`. Preflight opens the proposal automatically when needed. Delivery opens `review.html` for every film. Pause on a shot, leave a note and copy the timestamped feedback into chat.

**Save feedback in the project.** For pages generated with 0.1.1 or later, run the following command from the installed `texere` directory. Replace the example path with the folder containing the generated page or pages. Open the printed local URL. Submitted notes are saved to the corresponding `plan.feedback.json` or `review.feedback.json` beside the pages. Opening an HTML file directly keeps notes in the browser. Export them before switching browsers.

```sh
node scripts/feedback.mjs /path/to/delivery
```

**Inspect an edit.** From the same directory, use `node scripts/library.mjs story` to find a narrative technique by symptom and `node scripts/library.mjs shot` for camera choices. For frame analysis, install FFmpeg, FFprobe and Python 3.10+ with NumPy and opencv-python-headless.

```sh
node scripts/frames.mjs /path/to/film.mp4 --step 0.5
```

The report keeps each decoded frame and adds blended samples for comparison. The blends cannot recover motion the source never captured.

**Design motion and pacing.** Run `node scripts/library.mjs route regroup` to compare ways to show grouping. Use `node scripts/library.mjs use layout` for parameter notes and playback checks. The library has 37 entries. Run `node scripts/rhythm.mjs study` to find five measured excerpts from the 57 OpenAI and Anthropic studies. Try the same shot with a sustained move, one change per second and a short burst. Keep the version that makes the result easiest to judge.

[Example files](https://github.com/leo2783/texere/blob/main/examples/README.md) · [Contributing](https://github.com/leo2783/texere/blob/main/CONTRIBUTING.md) · [MIT license](https://github.com/leo2783/texere/blob/main/LICENSE)
