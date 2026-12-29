# Texere examples

## Compare releases

| Version | Film | What to watch |
| --- | --- | --- |
| 0.1.0 | [Night Crossing](night-crossing/film.mp4) · 22 s | Follow the train through a change in light and setting. |
| 0.1.1 | [Hear Every Layer](hear-every-layer/film.mp4) · 60 s | Compare the three storyboard panels with the combined motion at 42 seconds. |
| 0.2.0 | [Follow the Moon](follow-the-moon/film.mp4) · 60 s | Compare the wide shot with the tracking shot after the timestamped note. |

Follow the Moon depicts the development preview with an original illustration, simulated controls and an original score. Hear Every Layer uses an illustrated synthesizer and an original instrumental score. The sounds are visualized within a single mix.

## Watch Night Crossing

Open [the plan](night-crossing/plan.html) locally. Choose **Send** to replay the closing action. In [the review](night-crossing/review.html), jump to 11.4 and 13.3 seconds to compare the two sides of the tunnel. The [22-second film](night-crossing/film.mp4) works independently. Keep the folder together for offline playback.

## Try the CLI

Run from the repository root with Node.js 24.22.3+. The two JSON files demonstrate the built-in templates. The finished example above uses custom pages.

```sh
npm run texere -- board plan.html examples/plan/plan.json
npm run texere -- pages screening examples/plan/plan.json examples/plan/review.json
node skills/texere/scripts/gaps.mjs examples/plan/review.json
```

Choose unused output paths. The generated pair embeds the MP4.

## Rebuild

Run `npm ci` then `npm run film` with FFmpeg, libx264 and the Georgia, Arial and Consolas fonts. This regenerates the film, stills, audio copy, closing preview and pages under dist/night-crossing. Existing generated files there will be replaced. Use `npm run film -- another-folder` to select another output. The example uses original artwork and an existing mix. The interaction is illustrative.

The examples stay in the repository, outside the npm package.
