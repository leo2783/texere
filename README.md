# <img src="skills/texere/assets/logo.svg" width="44" height="44" alt=""> Texere

English · [繁體中文](README.zh-TW.md)

Texere is an agent skill for turning product footage, screenshots and working software into launch films. It helps you choose a story, see a filled plan before rendering and review a cut with timestamped notes. It includes 26 offline reference studies and requires no additional model weights.

## Install with npm

Texere 0.1.0 is a local package. It has not been published to the public registry. Use Node.js 20 or newer. Choose one installation route.

**From the package file** in the directory containing the download

```sh
npm install -g ./texere-0.1.0.tgz
texere install
```

**From the repository** to build a tested package first

```sh
npm ci
npm run pack:local
npm install -g ./dist/texere-0.1.0.tgz
texere install
```

For a one-time install without a global CLI, run `npx --yes --package=./texere-0.1.0.tgz texere install` beside the tarball. From source, `node cli.mjs install` works without development dependencies.

The npm command installs the CLI. The second command copies the skill into `$CODEX_HOME/skills/texere` or `~/.codex/skills/texere`. Specify a different parent with `texere install ./my-skills`. Existing destinations are protected. The CLI does not remove older skills.

## Make a film

Ask your agent in the project directory.

> $texere Make a 20-second launch film from this project. Compare two openings using our assets. Write the plan in Spanish and the film in English. Include a page for timed feedback.

Choose any language for conversation, pages, film, narration or captions. English instructions do not constrain the result. When unspecified, the agent follows the conversation and the intended audience.

The [skill](skills/texere/SKILL.md) checks evidence, selects a direction and produces the film with available tools. Ask for a plan only to stop before rendering. For full production, open **plan.html** to evaluate the recommendation and **review.html** to comment on the cut. Copy feedback into the conversation before closing. Changes to a plan do not rerender the film automatically.

## Offline tools

```sh
texere --version
texere board intake.html
texere board plan.html plan.json
texere pages delivery plan.json review.json
```

The optional intake exports a JSON draft. The plan needs a completed timeline. Paired pages require matching project names, an MP4 and scene times. Use new output paths. Read [file formats and language settings](skills/texere/references/contracts.md) for examples. Template labels default to English and support supplied translations.

In the source repository, open [Night Crossing](examples/night-crossing/plan.html) locally or try the [examples](examples/README.md). The demo and production sources stay outside the npm package.

## Development and verification

See [Contributing](CONTRIBUTING.md) for setup, commit conventions and release checks.

Install development dependencies with `npm ci`. Browser tests use Chrome. Install FFmpeg and FFprobe on PATH for media inspection and rendering. The sample rebuild uses `npm run film`. Computer control, Canvas, C++ and Blender are optional production routes.

```sh
npm test
npm run audit:film -- --find desktop opening
npm run audit:film -- --reference bJldMYfRvMQ
npm run verify:film -- film.mp4 audit.json
npm publish ./dist/texere-0.1.0.tgz --dry-run
```

Use [delivery checks](skills/texere/evaluation/delivery.md) to prepare audit.json. An exit code of 2 requests review, including holds, repeated layouts, overlap and similar audio envelopes. Check flagged frames and listen through the final mix. For intentional silence see [media reports](skills/texere/references/contracts.md).

References are for research. Use original or authorized assets and check each recording's terms and credits. The [music directory](skills/texere/references/music-sources.json) supplies links only. Texere is independent of OpenAI. See the [MIT License](LICENSE).
