---
name: Texere
description: Bilingual web controls for installing Texere and drafting agent requests.
colors:
  accent: "#d9470d"
  mark: "#ef521b"
  active: "#b6380a"
  prompt: "#ff8854"
  focus: "#155fa0"
  paper: "#fffbf4"
  ink: "#101d32"
  muted: "#4f5966"
  ink-hover: "#273c56"
  overlay: "#101d32ed"
  white: "#ffffff"
typography:
  display:
    fontFamily: "Literata, Georgia, serif"
    fontSize: "clamp(2.25rem, .7rem + 2.95vw, 6rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-.04em"
  display-zh:
    fontFamily: "Noto Serif TC, serif"
    fontSize: "clamp(2.75rem, 1.15rem + 3.1vw, 6rem)"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: ".01em"
  wordmark:
    fontFamily: "Literata, Georgia, serif"
    fontSize: "clamp(1.75rem, 1rem + 1.25vw, 3.5rem)"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-.035em"
  body:
    fontFamily: "Manrope Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, .8rem + .46vw, 2rem)"
    fontWeight: 500
    lineHeight: 1.55
  nav:
    fontFamily: "Manrope Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "clamp(1rem, .72rem + .4vw, 1.5rem)"
    fontWeight: 650
  label:
    fontFamily: "Manrope Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "clamp(.9375rem, .7rem + .35vw, 1.75rem)"
    fontWeight: 650
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Consolas, Liberation Mono, monospace"
    fontSize: "1em"
    fontWeight: 500
    lineHeight: 1.3
rounded:
  corner: "clamp(.625rem, .45rem + .45vw, 1.125rem)"
spacing:
  gutter: "clamp(1rem, 7vw, 20rem)"
  row: "clamp(3rem, 8vh, 8rem)"
  scene: "clamp(.75rem, 1.35vw, 2rem)"
  control: ".5em"
components:
  brand:
    typography: "{typography.wordmark}"
    textColor: "{colors.ink}"
  navigation:
    typography: "{typography.nav}"
    textColor: "{colors.ink}"
  navigation-hover:
    textColor: "{colors.active}"
  install:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.mono}"
    rounded: "{rounded.corner}"
    padding: "1em 1.25em"
  install-hover:
    backgroundColor: "{colors.ink-hover}"
  play:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.corner}"
    width: "clamp(3.1rem, 10%, 7rem)"
  play-hover:
    textColor: "{colors.accent}"
  duration:
    backgroundColor: "{colors.overlay}"
    textColor: "{colors.white}"
    rounded: "{rounded.corner}"
    padding: ".23em .7em"
  scene:
    typography: "{typography.label}"
    textColor: "{colors.ink}"
  scene-current:
    textColor: "{colors.active}"
---

# Design System: Texere

## Overview

**Creative North Star: "The editing desk"**

Texere helps visitors install a film production skill and prepare a message for their agent. The Night Crossing example shows one possible result. The skill supplies reference choices at build time.

**Key Characteristics:**

- A serif title with the outcome in orange.
- A dark, selectable install command.
- An editable message with an optional reference.

## Colors

### Primary

**The Orange Rule.** Preserve the original mark color. Use accent for the large title emphasis and current frame outline, active for small interactive text, and prompt for the dollar sign on ink.

### Secondary

Focus blue identifies keyboard focus. Give it a solid outline (3px) with space around the control (4px).

### Neutral

Paper and ink reverse roles on the install button. Ink lightens on hover. Muted text carries the description and timecodes. White digits on translucent ink keep the duration readable over the film.

## Typography

**The Language Rule.** Set the English outcome in Literata italic and the Traditional Chinese outcome in upright Noto Serif TC. Keep the Texere wordmark in Literata in both languages.

Manrope handles descriptions and labels, with PingFang TC and Microsoft JhengHei for Chinese. Balance short descriptions and cap English lines on wide screens (43ch). Use monospace for commands and pinned review times.

## Layout

The centered page grows to 174rem. The introduction and film share a row (39% and 57% with a 4% gap). Installation and the agent message share a row. Select a deliverable to see its example.

| Viewport width | Change |
| --- | --- |
| Up to 70rem | Reduce gutters to 4vw. |
| Up to 54rem | Stack content within 43rem, with gutters of at least 1rem or 5vw. |
| Up to 40rem | Keep the GitHub icon with its accessible label. |
| Up to 23rem | Hide the globe and reduce command padding. |

## Elevation & Depth

**The Overlay Rule.** Reserve the soft shadow for the play button and fallback link over the film. Keep the command and scene strip flat.

## Shapes

Use the same fluid corner radius for the command, player, play button, duration and stills. Clip film imagery to a widescreen frame (16:9).

## Components

| Control | Behavior |
| --- | --- |
| Navigation | Separate language choice from links with a fine divider on wide screens. Switching languages preserves playback. |
| Install | Copy the command and show a check with a brief status. If clipboard access fails, select the command for manual copying. |
| Composer | Preserve drafts per language and task. Copy the active agent prefix, editable message and optional reference together. |
| Player | Center play and place duration at bottom right. Show native controls during playback. If the film fails to load, offer the GitHub link and disable seeking. |
| Scene | Select a storyboard frame to enlarge it. Keep timestamps local to the review tool. |

## Do's and Don'ts

### Do

- **Do** keep interactive targets at least 44px wide and tall.
- **Do** keep keyboard focus distinct from the current scene.

### Don't

- **Don't** italicize Traditional Chinese emphasis.
- **Don't** animate transitions when the viewer requests reduced motion.
