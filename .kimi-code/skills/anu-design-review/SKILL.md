---
name: anu-design-review
description: Evidence-based final design review for every ANU screen against its dedicated skill, real references, responsive screenshots, and functional acceptance. Read before finalizing UI.
---

# ANU design review

## Required review sequence
1. Read `anu-visual-system` and the dedicated skill for the screen being reviewed.
2. Exercise the real user journey against the running API; do not review static mock data.
3. Capture and actually open the resulting screenshots. Code inspection alone cannot approve visual quality.
4. Compare the screen's hierarchy and behavior with official Cue/Grok reference lessons, not their marketing frames or copied brand assets.
5. List concrete defects, fix the cause in shared components where appropriate, then rerun the affected journey and view the new capture.

## Screen-to-skill map
- Home/chat: `anu-conversation`, `anu-motion-accessibility`, `anu-states-resilience`.
- Tabs/sidebar/agent library: `anu-navigation-roster`, `anu-visual-system`.
- Agent create/edit/profile: `anu-agent-builder`, `anu-states-resilience`.
- Task list/detail/results: `anu-task-work-results`, `anu-states-resilience`.
- Settings/profile: `anu-settings`, `anu-motion-accessibility`, `anu-states-resilience`.

## Visual acceptance
- First glance reveals the agent and the next useful action, not a wall of cards or headings.
- Consistent white/neutral space, Arabic font, text sizes, border weights, 44px targets, and one primary action per region.
- Agent identity is warm and recognizable without decorative gradients, emoji icons, or copied artwork.
- Chat/result remain readable with long content. Detail timeline never buries a completed result.
- Settings receives the same design rigor as chat: open sections, clear descriptions, valid states, and honest runtime information.
- Light/dark are intentionally styled, not color-inverted.

## Evidence matrix
- 390×844 phone: empty chat, agent create, populated chat/result, task detail, search empty, settings.
- 320px narrow phone: chat composer and all major screens without horizontal overflow.
- 768×1024 tablet: chat and roster.
- 1440×900 desktop: chat, agents, tasks, settings, and dark mode.
- 200% zoom and keyboard-only route; reduced-motion preference.
- Initial loading, empty data, API error, running, completed, cancelled, and partial/failure states where feasible.

## Functional gate
- Real agent creation persists selected identity and assigns built-in capabilities without showing tool configuration.
- New chat accepts Enter/button, runs actual tools, displays result, and survives reload.
- Memory addition is visible in actual result where supported.
- File download contents match the displayed result.
- Stop changes server state; search/filter/no-results work.
- Theme and reduced-motion persist. Invalid/unreachable server errors preserve input.
- Typecheck, lint, doctor, server tests, build, API E2E, and browser journey all pass before delivery.

## Reporting
Report what was inspected, actual commands and counts, screenshot paths, remaining limitations, and any unverified native behavior. Never claim a design skill was followed merely because it exists; read it and check its acceptance items. Do not claim native-device or video review if only Chromium frames were available.
