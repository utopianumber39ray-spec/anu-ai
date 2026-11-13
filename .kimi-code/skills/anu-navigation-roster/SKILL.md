---
name: anu-navigation-roster
description: ANU navigation, agent roster, recent-work discovery, and desktop/mobile adaptation. Read before editing tabs, sidebars, agent lists, or routing.
---

# ANU navigation and roster

## Information architecture
The agent roster is the product's entry point. Conversation, tasks, and settings are reachable from the roster or its agent, without a persistent navigation bar. The primary object is the persistent agent, not a list of disposable sessions. The agent builder and task details are focused child routes. Do not add dashboards, wallets, phone calls, routines, integrations, or team features without a real backend and explicit request.

## All screen sizes
- Use the same focused information architecture at every size: roster first, conversation second. Do not restore a desktop admin sidebar or a mobile bottom bar.
- `/` and `/agents` open the roster. There is no persistent bottom navigation on phone, tablet, desktop, or chat.
- The roster header matches the product reference: account at the far right, ANU at the center, search and + at the far left. Search expands a real filter field; + opens agent creation.
- A row has a distinctive soft geometric avatar, name, role, and an unobtrusive edit action. Tapping the row opens that agent's conversation.
- Chat has a compact header with back/roster, current agent identity, and edit. The composer stays above the safe area.
- Settings contains the real “كل المهام” route; task results also link directly to execution detail.
- Wider screens increase whitespace and the reading measure, not the number of navigation panels.

## Agent library
- Use the short title “وكلاؤك” and the + action in the header; do not add a marketing subtitle or a second creation button.
- Use one scan-friendly row per agent: 52–64px avatar, name, one-line role, optional small primary/pin marker, and an unobtrusive edit action.
- Separate rows with whitespace, not large cards, shadows, pill clouds, or a border around every row.
- Keep useful sorting stable: pinned/primary first, then existing order. Do not randomly reorder while work updates.
- Empty library explains one benefit and provides a real create action.

## Routing requirements
- `/?agent=<id>` selects an existing agent. Unknown IDs fall back to primary with no blank screen.
- A newly created agent opens its conversation.
- `agent/[id]` edits identity, instructions, and memory while preserving the agent's built-in capabilities.
- `task/[id]` opens execution detail and artifacts.
- Back behavior always has a safe route if there is no history.

## Acceptance
- Every visible control navigates somewhere real.
- Creating, switching, editing, pinning, and selecting primary preserve a predictable selected agent.
- Keyboard focus is visible; selected tabs expose accessibility state.
- Test narrow phone, tablet rotation, desktop, and long Arabic agent names. No clipped actions or overlapping composer/navigation.
