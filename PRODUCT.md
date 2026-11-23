# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 18 + Vite 8 + TypeScript + Zustand 5. An existing codebase, not a greenfield stack choice.

## Users

One owner, working in Arabic on desktop and phone. The owner returns repeatedly during the day to give a personal agent a task in one line, check what it is doing, and act on what it produced. The owner is not a visitor evaluating a product: no marketing surface is the primary entry point.

Inferred from `PLAN.md`, `docs/DESIGN_AUDIT.md` §2.2 and `AGENTS.md`, not from an `init` interview. Mark as inferred if an interview later confirms or corrects it.

## Product Purpose

ANU is a personal agent platform. Each bot, called a Frostling, has a role, a chat, routines, connected apps, and optionally a cloud computer it can drive. The product makes it possible to delegate work to a bot and see, within a second, whether the agent is working, waiting on the owner, or done.

Success is measured by the scan to action loop: the owner scans the roster, opens a bot, gives it a task in one line, and reads the agent state without guessing.

## Positioning

ANU is a single Arabic language workspace for one owner and their agents, not a multi-tenant assistant marketplace. The interface speaks the user's language and shows only capabilities that actually exist behind the connected apps. A neighbouring product could not truthfully claim the same owner-only, agent-only reaction model and the same traced Frostling faces.

## Operating Context

The owner signs in, lands on the roster, opens a conversation, and may open details, tasks, settings, account, search, attachment previews, a computer viewer and a voice call. The web app is reachable in a phone frame via `?view=mobile`. The server exposes `/v1` contracts; the agent engine is selected by `ANU_AGENT_ENGINE` and defaults to `current`. A DeepSeek Harness engine exists but is not default and is not claimed equivalent before twelve scenarios are proven.

## Capabilities and Constraints

- The agent may only act through a connected app. Cards and notices must never imply a capability that is not connected.
- Reactions are agent-only by product decision (`react_to_message`). The owner has no emoji picker.
- The computer is watch-only unless explicitly configured with `ANU_COMPUTER_NOVNC_URL` and `ANU_COMPUTER_SCREENSHOT_URL`; absence must read as "not configured".
- Screen sharing needs explicit owner consent. No Android system-level Computer Use is claimed.
- No manual schedule creation in the UI. The owner asks in chat and `schedule_task` creates it in the backend.
- Sixteen visual surfaces are documented in `docs/DESIGN_AUDIT.md` §2.2. Visitor mode per surface is strategy that belongs in `.impeccable/surfaces/` briefs, not in this file.
- `apps/web/src/**` changes require an explicit scoped request and approval per `AGENTS.md`; the same applies to `package.json` and the committed design decisions in `REDESIGN_PLAN.md`.

## Brand Commitments

- Arabic first, with RTL document direction and physical right used deliberately where the approved screenshots show it.
- Frostlings are ten traced characters with nine expressions, sourced from the owner's reference image and stored locally under `apps/web/public/assets/avatars/frostlings/`. No hotlinking, no generated silhouettes from the old shape system.
- IBM Plex Sans Arabic is self-hosted with Arabic and Latin subsets. No `letter-spacing` on Arabic.
- Voice is plain, specific, and honest. No invented integrations, no fake success, no hedging.

## Evidence on Hand

- `PLAN.md`, `GATES.md`, `HANDOFF.md`, `REDESIGN_PLAN.md` and `AGENTS.md` record product truth and the approved visual scope.
- `docs/DESIGN_AUDIT.md` records 36 findings, a reproducible contrast methodology, and the surface inventory.
- `apps/web/src/styles/tokens.css` is the normative source for colours, type sizes, radii and motion.
- `package.json` scripts `test:ui`, `test:audit`, `test:web-api`, `test:e2e` and `verify-frontend-scope` are executable gates.
- No customer testimonials, quantified outcome studies, pricing or licensing claims are on hand. Do not fabricate them.

## Product Principles

1. Show the real state. A bot that is working, waiting or done must look different, and a failed connection must not be painted as a success.
2. Keep the density. This is a tool used repeatedly under latency, not a landing page. Legibility comes from weight and colour, not from enlarging everything.
3. One action, one voice. Each card carries one decision; labels name the action in plain Arabic and keep the same name through success and error.
4. Refinement preserves. `REDESIGN_PLAN.md` holds the five committed decisions. Change them only with a new explicit request.
5. Measure, then edit. Contrast is computed, not eyeballed; layout is measured on the element that actually clips.

## Accessibility & Inclusion

- WCAG 2.2 AA target: normal text at 4.5:1, large text and UI/focus indicators at 3:1, with alpha composited over the actual surface.
- Keyboard reachable controls with a visible two-tone focus ring on both paper and action blue. Dialogs contain focus and restore it on close.
- Touch targets meet WCAG 2.5.8 AA at 24x24 CSS px at minimum and the project G23 target of 44x44 where the layout allows.
- `prefers-reduced-motion` keeps state changes visible; it must not zero every duration and destroy feedback.
- Arabic text uses logical properties and `dir="auto"` for user content. ZWNJ and locale-aware digits must survive sanitisation.
