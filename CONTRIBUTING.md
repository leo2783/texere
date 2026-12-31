# Contributing to Texere

## Set up a checkout

Use Node.js 24.22.3 or newer and npm. Install Chrome for browser tests and put
FFmpeg and FFprobe on PATH for media checks. Frame analysis tests also need
Python 3.10+ with NumPy and opencv-python-headless. Set `TEXERE_PYTHON` to
select a Python interpreter. For full motion coverage set `BLENDER` and `CXX`
to the Blender and C++17 compiler executables if `blender` and `g++` are
not on PATH. From the repository root run

```sh
npm ci
npm test
```

| Command | Coverage |
| --- | --- |
| `npm test` | Everyday checks including routing, offline pages, motion math, browser interaction and short media fixtures |
| `npm run test:render` | Temporary template renders from source, frame decoding, Blender studio output and native C++ particles |
| `npm run test:full` | Both groups in one run, also used by `prepack` and `npm run pack:local` |

Run the render checks after changing a template or preview renderer. Check
the skipped count before reporting coverage. Missing Blender or a C++17
compiler can skip a render check.

Run `npm run motion:preview` with the tools above to rebuild the offline
gallery in `dist/motion-lab/index.html`. It includes a six-second timing
comparison, a still for the Blender studio and clips for the other modules.
Use `node test/motion-gallery.mjs --reuse` for gallery-only edits after a
full build. Keep previews and tests out of the installed skill.

Check `git status --short --branch` before starting. Branch from an up-to-date
base and name the branch for its purpose, for example `feature/clip-comparison`
or `fix/review-seeking`. Keep a change, its tests and documentation on the
same branch. Open a pull request against the intended base.

## Where changes belong

| Area | Location | Check |
| --- | --- | --- |
| Skill workflow | [SKILL.md](skills/texere/SKILL.md) and linked modules | Keep routing concise and verify every relative link |
| Reference studies | [Research workflow](skills/texere/references/research.md) and [catalog](skills/texere/references/catalog.mjs) | Preserve source IDs, timestamps and distinctions between observation and editing advice |
| Offline pages | [Templates](skills/texere/assets) and [scripts](skills/texere/scripts) | Try first load, selection, export, reload and timed feedback at desktop and mobile widths |
| Installation | [CLI](bin/texere.mjs) and [package manifest](package.json) | Install the packed artifact into a fresh directory and verify existing destinations are protected |
| Examples | [Examples](examples/README.md) | Keep working inputs and intentional outputs together. Exclude scratch renders and private data |
| Website | [React site](site/) | Check both languages, responsive layout, playback and the agent message |

Write shared instructions in English. Let users choose the language of each
deliverable. Keep [English](README.md) and [Traditional Chinese](README.zh-TW.md)
documentation in sync for user-facing changes. Avoid embedding a single
project's palette, story or pacing as a default.

Only contribute material you have permission to share. Keep credentials,
personal paths, private footage and generated working files out of Git.
Link to reference films and document the parts you actually inspected.

## Verify the change

Add regression coverage under `test/` for changed behavior. Run `npm test`
and report skipped checks or missing tools.

When editing creative guidance, review two briefs using the same product
and assets. Leave the subject open in one and assign a subject in the other.
For the open brief, check that the maker compares different viewer decisions
and consequences before choosing a motif or score. For the assigned brief,
check that the maker keeps the subject and explores ways to show its value.
Look for arbitrary shot quotas or a reference example imposed on both.
Automated tests check routing and the exported brief. Assess these creative
choices from the proposals themselves.

For film changes follow the
[rebuild instructions](examples/README.md), inspect transitions and listen
to the complete export. For packaging changes run

```sh
npm run pack:local
npx --yes --package=./dist/texere-0.2.1.tgz texere install .test-install
npm publish ./dist/texere-0.2.1.tgz --dry-run
```

Use the filename produced by your build and a fresh test directory. Verify all seven archives. Publish core and both case libraries before the three skill installers and the legacy CLI. Keep
examples, tests and local previews outside the package. Public release is a
separate maintainer action.

## Preview the website

After the root setup, use Node.js 24.22.3 and Chrome to run the site checks.

```sh
npm ci --prefix site
npm run build --prefix site
npm test --prefix site
npm run preview --prefix site
```

Open the printed URL under `/texere/`. The build reads reference titles and
links from the Skill index. [GitHub Actions](.github/workflows/pages.yml)
publishes `site/dist` when the site or its inputs change on `main`.

## Check references and rendered films

Search the offline index and compare the actual export with the planned shots.

```sh
npm run audit:film -- --find desktop opening
npm run audit:film -- --reference bJldMYfRvMQ
npm run verify:film -- film.mp4 audit.json
```

Prepare audit.json using the [delivery checks](skills/texere/evaluation/delivery.md).
Exit code 2 calls for review. Inspect flagged holds, repeated compositions,
occlusion and similar audio envelopes in context. For intentional silence
or localized pages, see the [working file formats](skills/texere/references/contracts.md).

## Commits and pull requests

Split unrelated changes into focused commits. Use an English imperative
subject with a type and scope. Common types are `feat`, `fix`, `docs`,
`style`, `refactor`, `perf`, `test` and `chore`. Explain the reason and
observable behavior in the body. Include the relevant version, paths and
maintainer. For example

```text
fix(review): preserve the selected time when typing feedback

Pin the playhead when the comment field receives focus so the note
stays attached to the frame the reviewer selected.

- version: 0.1.1
- scope: skills/texere/assets/review.html, test/skill.test.mjs
- maintainer: leo
```

Check `git diff --cached --check` and `git diff --cached --stat` before
committing. Review the full branch diff before pushing. In the pull request,
describe the problem, the change, verified results and remaining limitations.
Include a short visual comparison for visible changes.
