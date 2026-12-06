---
version: alpha
name: cAshIo AI
description: Platinum, dark surfaces, and deliberate electric blue and laser red accents.
colors:
  background: "#05070c"
  deep: "#0d1017"
  graphite: "#111217"
  platinum: "#e2e6ee"
  pearl: "#f5f5f7"
  muted: "#aab2c3"
  blue: "#3578ff"
  blue-text: "#9abeff"
  red: "#ff3d55"
  red-text: "#ff8a9d"
typography:
  display:
    fontFamily: Oxanium
    fontWeight: 700
  body:
    fontFamily: Exo 2
    fontSize: 1rem
  instruments:
    fontFamily: JetBrains Mono
spacing:
  label-gap: 8px
  panel-padding: 16px
  section-gap: 32px
---

## Overview

Use cAshIo Daily Observatory as the reference for density, rhythm, and direct interaction. Use the Heart of Gold front door and rooms as the reference for how the palette works in a public site.

## Colors

Use platinum for primary text, pearl for headings, and graphite for panel surfaces. Electric blue identifies actions. Use the lighter blue for text links and focus where it improves contrast. Laser red is the smaller brand accent. Give warnings and status values a written label as well as color.

The shared palette used by the running website lives in [cashio-tokens.css](../src/branding/cashio-tokens.css). When updating the palette, update both references together and check the front door and the rooms.

## Typography

Use Oxanium for display and Exo 2 for reading. Use JetBrains Mono for instrument labels and measurements. Keep body copy at 1rem or larger, with room for wrapping on a 390px viewport.

## Layout

Use the spacing scale for control groups, cards, and section separation. Reserve the 16px clipped corner for feature panels and prominent controls. Give the primary action a clear place in each view, including at phone widths.

## Components

Give controls legible focus, meaningful text labels, and sufficient touch area. Use motion to show a change in state. Under reduced motion, keep the same controls available in a stable view. Start narration and effects from a user action.

## Verification

The front door and its rooms exercise the palette as part of `npm run test:v45`. For a rendered site, use `npm run audit:site` to check viewport fit, keyboard focus, accessibility, and desktop and phone screenshots. See [the browser audit workflow](../docs/site-audit.md).
