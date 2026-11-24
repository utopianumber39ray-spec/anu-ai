---
name: ANU
description: Arabic personal agent workspace. Cue surfaces for work, traced Frostlings for presence.
colors:
  canvas: "#DCEBFF"
  sidebar: "#EAF3FF"
  pane: "#FFFFFF"
  ink: "#16233A"
  action: "#1F63D6"
  action-base: "#2F7BF6"
  action-hover: "#1652BC"
  text-secondary: "#16233AAD"
  text-tertiary: "#16233A8F"
  rule: "#16233A1F"
  danger: "#E72E3B"
  warn: "#DA830E"
  success: "#14C16F"
  computer: "#7C4DFF"
  dark-canvas: "#0D1524"
  dark-sidebar: "#0A111D"
  dark-pane: "#202E4A"
  dark-ink: "#EDF3FF"
  dark-action: "#5B96FF"
typography:
  body:
    fontFamily: '"IBM Plex Sans Arabic", system-ui, sans-serif'
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  message:
    fontFamily: '"IBM Plex Sans Arabic", system-ui, sans-serif'
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: '"IBM Plex Sans Arabic", system-ui, sans-serif'
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.4
  display:
    fontFamily: '"IBM Plex Sans Arabic", system-ui, sans-serif'
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.2
rounded:
  sm: "10px"
  md: "14px"
  bubble: "20px"
  composer: "24px"
  card: "24px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
  xxxl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    height: "40px"
  bubble-user:
    backgroundColor: "{colors.action}"
    textColor: "#FFFFFF"
    rounded: "{rounded.bubble}"
  bubble-agent:
    backgroundColor: "{colors.pane}"
    textColor: "{colors.ink}"
    rounded: "{rounded.bubble}"
  card:
    backgroundColor: "{colors.pane}"
    rounded: "{rounded.card}"
    padding: "20px"
---

# Design System: ANU

## Overview

**Creative north star: "Cue surfaces, Frostling presence."**

The shell is a pale blue canvas with a white pane and one action blue. Work surfaces are flat, dense and quiet. The Frostlings carry the personality: ten traced characters with nine expressions, each with a face and a body, used for presence and for the computer viewer. The face is the memorable element, so everything around it stays disciplined.

This document records the committed visual world from `REDESIGN_PLAN.md` §8. It is a refinement record, not a licence to replace the world. Values are read from `apps/web/src/styles/tokens.css`, the normative source.

## Colors

The canvas is `#DCEBFF`, the sidebar `#EAF3FF`, the pane `#FFFFFF`, and ink `#16233A`. Action blue `#1F63D6` fills buttons and user bubbles; the shell accent base is `#2F7BF6`. Danger, warn and success keep their existing roles. Computer violet `#7C4DFF` is reserved for the computer surface.

Three rules hold:

1. **Action blue carries text only with white or the approved on-action token.** `#FFFFFF` on `#1F63D6` is 5.51:1. `#FFFFFF` on the shell base `#2F7BF6` is 3.97:1, which is large-text and UI only, never normal body text.
2. **Secondary text is tinted from ink, never neutral gray.** The tertiary step must clear 4.5:1 on white, sidebar and canvas. `#606A7A` measures 5.47 / 4.89 / 4.52 on those three surfaces.
3. **Dark is a value ladder, not a recolour.** Canvas `#0D1524`, sidebar `#0A111D`, pane `#202E4A`, ink `#EDF3FF`, action `#5B96FF`. Adjacent surfaces must separate by more than 1.3:1.

Focus uses a two-tone ring, dark ring plus white halo on light surfaces and the inverse on dark, so it stays visible on paper and on action blue.

## Typography

IBM Plex Sans Arabic is self-hosted in weights 400, 500, 600 and 700 with Arabic and Latin subsets. The Operate scale is 12, 13, 14, 15 and 17 px. The 22 and 28 px steps are reserved for the few Read and Persuade moments, not for dense rows.

Arabic runs never receive `letter-spacing`. User content carries `dir="auto"`. The shell is LTR by intent, columns are RTL. Line lengths stay under 80 characters for anything that reads as prose.

## Layout

Three columns: sidebar 350 px, conversation, and an optional 320 px details panel. Rows are 54 px in the roster. The conversation column must not be given a fixed `min-width` that makes the three columns exceed the viewport between 601 and 773 px, and `.app { overflow: hidden }` must never be used as a reason to call that layout clean. Verify layout by measuring the bounding box of the last bubble and the send button, not `documentElement.scrollWidth`.

Phone view is a single column, with the account, store, tasks and search row placed deliberately. The `?view=mobile` frame is a preview only and must not change the default layout.

## Elevation & Depth

Work surfaces are flat. Shadows belong to floating layers only: popovers, modals, the composer at rest, and the pinned picker. A hairline is a rule, not depth. The old `#16233A0A 0 0 0 0.5px` card ring reads as a border at some pixel ratios; keep rings at whole pixels where they must be visible, and keep hairlines only where they carry real separation.

## Shapes

Interactive pills (buttons, segmented options and icon buttons) use the full radius `9999px`; small surfaces use 10 px, medium surfaces 14 px, bubbles 20 px, composer and cards 24 px. Containers, cards, fields and panels never take the full radius. An earlier audit counted 34 uses of the full radius, including containers, which was the single most visible residual tell; the remaining uses are interactive controls only.

## Components

Primary buttons are action blue with white text, 40 px high, 10 px radius. Hover uses `#1652BC`. User bubbles use the same fill with 20 px radius. Agent bubbles are paper on the pane, with a one-pixel ring and the Frostling face where presence is shown.

Cards carry one decision each. Approval, question, connect and draft cards share one shell and one width; their information architecture differs, so the shell must not be used to make them identical. A card shows its real states: default, loading, empty, error and success. A copy action that fails must say so, not swallow the error.

The composer keeps one action, visibly reachable. Its controls meet the touch floor on phone without raising desktop density.

## Do's and Don'ts

### Do

- Compute contrast with the WCAG 2.x formula over the composited pixels, then record the surface and the ratio beside the decision.
- Keep motion to state changes. One authored moment per surface, with exponential ease-out from an already visible default.
- Design the browser surfaces too: selection, caret, scrollbars, focus ring, underline offset and tabular numerals.
- Keep the five states real in code, not only in a document.

### Don't

- Don't put gold, violet or any decorative accent on a work surface unless it carries meaning.
- Don't use emoji or Unicode glyphs as icons. Icons come from one drawn system with one stroke weight.
- Don't use middle-dot strings for metadata, and don't add an uppercase eyebrow above a heading.
- Don't apply a global `0.01ms` reduced-motion kill. Keep the state change, drop the decoration.
- Don't add horizontal `letter-spacing` to Arabic, and don't invent a capability a connected app does not provide.
