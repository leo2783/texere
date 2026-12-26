# <img src="skills/texere/assets/logo.svg" width="44" height="44" alt=""> Texere

English · [繁體中文](README.zh-TW.md)

Texere is an agent skill for making product launch films from a working project, screenshots or screen recordings. Go from storyboard to finished film, or start with a list of shots you still need.

![Night Crossing, a 22-second film made with Texere](examples/night-crossing/preview.webp)

## Quick start

With Node.js 20 or later, run this command from the Texere repository root and choose where to install the skill.

```sh
npm run texere -- install
```

<details>
<summary>Install from an npm package or specify a destination</summary>

If you have the npm package in `dist/`, run this from the repository root.

```sh
npx ./dist/texere-0.1.0.tgz install
```

| Destination | Command from the repository root |
| --- | --- |
| Codex | `npm run texere -- install --agent codex` |
| Claude Code | `npm run texere -- install --agent claude` |
| All detected destinations | `npm run texere -- install --agent all` |
| Custom folder | `npm run texere -- install ./skills` |

</details>

## Example prompts

Select Texere in your agent and start with what you have.

**Check your footage**

> Review these screenshots and recordings. Which features can I already show clearly? Give me a prioritized list of shots I still need.

**Compare openings**

> Storyboard two openings from the same recording. Start one with the result and the other with the action. Show them side by side and wait for my pick before editing.

**Make a launch film**

> Make a 20-second launch film in English for this project. Pick one feature with a clear before and after. Make it easy to follow for someone seeing the product for the first time. Keep the interface sounds and skip the voiceover.

## Deliverables

A full production includes the film and two pages you can open in a browser. Preview the storyboard, pacing and music in `plan.html`. In `review.html`, pause on a shot, leave a note and copy the timestamped feedback into chat.

[Example files](examples/README.md) · [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE)
