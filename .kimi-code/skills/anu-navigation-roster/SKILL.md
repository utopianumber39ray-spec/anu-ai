---
name: anu-navigation-roster
description: ANU navigation, agent roster, recent-work discovery, and desktop/mobile adaptation. Read before editing tabs, sidebars, agent lists, or routing.
---

# ANU navigation and roster

## Information architecture
There are four top-level destinations only: المحادثة، المهام، الوكلاء، الإعدادات. The primary object is the persistent agent, not a list of disposable sessions. The agent builder and task details are focused child routes. Do not add dashboards, wallets, phone calls, routines, integrations, or team features without a real backend and explicit request.

## Desktop
- A fixed 260px sidebar with a subtle right-hand content separation and no heavy shadow.
- Brand at the top, a single prominent “وكيل جديد” action, then four navigation destinations.
- A short personal agent roster near the bottom, with avatar/name and an optional genuine status dot. Limit preview to three agents and use الوكلاء for the full library.
- Profile entry at the bottom opens الإعدادات, not a fake popover.
- Content begins after the sidebar with no overlap. At 1024px and above it is always visible.

## Phone and tablet
- Use a bottom tab bar below 1024px, with four labeled destinations, 44px minimum targets, safe-area padding, and a thin top border.
- Keep the composer above it. Do not add a second row of navigation inside chat.
- On mobile, الوكلاء is the full roster. Tapping an agent opens the conversation; editing is a separate labeled action.
- Do not shrink the desktop sidebar into unreadable icon-only navigation.

## Agent library
- Title “وكلاؤك”, short explanatory line, and a clear “وكيل جديد” button.
- Use one scan-friendly row per agent: 48–56px avatar, name, one-line role, optional small primary/pin marker, and actions for المحادثة and تعديل.
- Separate rows with thin lines rather than repeating large cards, shadows, and pill clouds.
- Keep useful sorting stable: pinned/primary first, then existing order. Do not randomly reorder while work updates.
- Empty library explains one benefit and provides a real create action.

## Routing requirements
- `/?agent=<id>` selects an existing agent. Unknown IDs fall back to primary with no blank screen.
- A newly created agent opens its conversation.
- `agent/[id]` edits identity, instructions, tools, and memory.
- `task/[id]` opens execution detail and artifacts.
- Back behavior always has a safe route if there is no history.

## Acceptance
- Every visible control navigates somewhere real.
- Creating, switching, editing, pinning, and selecting primary preserve a predictable selected agent.
- Keyboard focus is visible; selected tabs expose accessibility state.
- Test narrow phone, tablet rotation, desktop, and long Arabic agent names. No clipped actions or overlapping composer/navigation.
