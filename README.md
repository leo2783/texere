# <img src="https://raw.githubusercontent.com/leo2783/texere/main/skills/texere/assets/logo.svg" width="44" height="44" alt=""> Texere

English · [繁體中文](https://github.com/leo2783/texere/blob/main/README.zh-TW.md) · [npm](https://www.npmjs.com/package/texere) · [Releases](https://github.com/leo2783/texere/releases)

Texere is an agent skill for making product launch films from a working project, screenshots or screen recordings. Go from storyboard to finished film, or start with a list of shots you still need.

![Night Crossing, a 22-second film made with Texere](https://raw.githubusercontent.com/leo2783/texere/main/examples/night-crossing/preview.webp)

## Quick start

With Node.js 20 or later, run the following command and choose your agent.

```sh
npx texere install
```

<details>
<summary>Choose an agent or a custom skills directory</summary>

| Destination | Command |
| --- | --- |
| Codex | `npx texere install --agent codex` |
| Claude Code | `npx texere install --agent claude` |
| All detected destinations | `npx texere install --agent all` |
| Custom folder | `npx texere install ./skills` |

</details>

## Example prompts

Select Texere in your agent. You can ask for a shot list, a storyboard or a finished video.

**Check your footage**

> Review these screenshots and recordings. Which features can I already show clearly? Give me a prioritized list of shots I still need.

**Compare openings**

> Storyboard two openings from the same recording. Start one with the result and the other with the action. Show them side by side and wait for my pick before editing.

**Make a launch film**

> Make a 20-second launch film in English for this project. Pick one feature with a clear before and after. Make it easy to follow for someone seeing the product for the first time. Keep the interface sounds and skip the voiceover.

## Deliverables

A full production includes the film and two pages you can open in a browser. Preview the storyboard, pacing and music in `plan.html`. In `review.html`, pause on a shot, leave a note and copy the timestamped feedback into chat.

[Example files](https://github.com/leo2783/texere/blob/main/examples/README.md) · [Contributing](https://github.com/leo2783/texere/blob/main/CONTRIBUTING.md) · [MIT license](https://github.com/leo2783/texere/blob/main/LICENSE)
