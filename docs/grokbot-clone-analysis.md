# Grok Bot: reference and `grokbot-clone` analysis

Official product sources:

- `https://play.google.com/store/apps/details?id=ai.x.grok.bot`
- `https://docs.x.ai/grok-bot/bots`
- `https://x.ai/bot/guides/grok-bot-101`
- `https://x.ai/news/designing-grok-bot`

Independent implementation source:

- Repository: `https://github.com/nickvasilescu/grokbot-clone`
- Commit inspected: `7ee6a7e`

The repository is an independent Grok-inspired clone built with the public Grok API, Orgo, and Composio. It is not an official xAI source dump. It is useful here because it documents a runnable desktop interpretation of Grok Bot's product structure in readable TypeScript and CSS.

Official xAI sources supply product behavior; `grokbot-clone` supplies concrete UI/state-flow measurements. None of its infrastructure choices should be treated as requirements for ANU.

## Grok Bot product principles from official sources

Official Grok Bot lessons relevant to ANU:

- A Bot is a durable identity, not a disposable chat.
- Creation starts with name, shape, and color.
- A primary Bot can coordinate specialists.
- Bots have memory, durable conversations, reusable instructions/skills, and repeated routines.
- Execution may involve a cloud computer with files, apps, browser, and terminal.
- The response form is part of the answer: prose when prose fits, compact structured UI when structure fits.
- Mobile interfaces reduce concepts and avoid exposing execution plumbing in the primary conversation.

This distinguishes two layers that ANU adopts differently:

- **Product layer:** durable agents, personal work, useful final results, and internal detail access when needed.
- **Technical layer:** one shared VM, Composio apps, voice, approval cards, subagents, and group rooms are reference-only for ANU.

## Grok bot mobile/reference visual lessons

Official screenshots and the clone's design show a roster-first interface:

- Bot roster and search are more prominent than a home feed.
- A primary Bot is pinned and visually starred.
- Each row shows identity, name, and the latest useful preview.
- Working, attention, and unread states are represented by small status dots.
- Search is plain and keyboard/reachable rather than a marketing surface.
- Creation is small, modal, and immediate: name, avatar shape, avatar color, and assistant type.
- Bot detailed settings are optional after creation rather than mandatory at first run.
- Conversation content is compact and centered, with no execution dashboard in the default view.

ANU already has its own Arabic mobile interpretation: roster/account/search/create, compact identity headers, message-first chat, stable bubbles, accessible dark mode, and no persistent bottom tabs.

## Grok/`grokbot-clone` typography measurements

`web/src/styles/tokens.css`:

- Base body text: `14px`, line-height `20px`.
- Message text: `15px`, line-height `22px`.
- Title: `17px`.
- Bubble radius: `18px`.
- Composer radius: `22px`.
- Font stack: `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Inter, system-ui, sans-serif`.

`web/src/styles/base.css` and `chat.css`:

- Icons and buttons have restrained 36px target visuals.
- Standard buttons and icon controls use 36px circular surfaces.
- Composer is `44px` minimum height.
- Composer action visual size: `28px`.
- Message bubble padding: `7px` vertical, `12px` horizontal.
- Transcript column: `960px`.
- Header height: `60px`.
- Conversation identity pill: 24px avatar and 14px name.
- Empty-state avatar: 72px.

These measurements support ANU's Arabic mobile simplification:

- Message text remains an Arabic-legible `16px/24px` on phone, not the desktop `15px/22px`.
- Message radius is `16px`, close to the reference's `18px`.
- Composer is a compact capsule with `32px` send visual inside a 44px touch target.
- No arbitrary card or dashboard chrome is added to conversation rows.

## Composer and message flow

`web/src/components/Composer.tsx`:

- One familiar field with auto-growth to a maximum height.
- Enter sends; Shift+Enter creates a newline.
- Draft state is per selected Bot.
- Plus menu anchors more actions without lowering the composer.
- Send stops when text is empty; when work is running and text is empty, stop/voice actions replace send.
- Errors appear above the capsule and never erase the draft.

`web/src/components/Transcript.tsx`:

- A transcript is an append-only row list with sequence numbers.
- Assistant updates replace the same streaming row instead of appending a duplicate reply.
- Consecutive same-sender messages within five minutes group visually.
- Date separators appear after long gaps.
- Bottom pinning is sticky unless the user scrolls away.
- The live activity line is hidden while the assistant message itself streams.
- Tool calls are transformed into a collapsible step list, not a buffer of raw events.

ANU implements the useful part without tool traces in chat:

- One final natural result per task.
- Current activity notice derived from latest persisted work state.
- Real task messages and real attachments.
- No visible tool code, no fake event stream, and no approval cards in chat.

## Agent loop and activity model

`server/src/agent/loop.ts`:

- Each Bot has a serial per-Bot queue, preventing parallel turns for the same identity.
- A new user turn invalidates an old pending approval as expired.
- Model history, live state, durable rows, and UI rows are separate concerns.
- Tool calls execute in order and persist as tool-call rows.
- Activity state changes per tool kind, then returns to thinking after the tool batch.
- Stop aborts the running turn and writes one honest stopped notice.
- Long-running turns are bounded by a step limit and abort handling.

`web/src/lib/events.ts`:

- One reconnectable Server-Sent Events stream carries row updates, live status, roster changes, and computer state.
- Open/resync logic refreshes Bots and selected Bot data when connection is recovered.
- The frontend treats SSE as live state but keeps durable rows as the source of truth.

ANU does not need Cue/Orgo/Composio, but it follows the same state discipline in its own Expo/Node architecture:

- Durable messages and task details are persisted.
- Real runner events update the server task's current natural step.
- Active work polling stops at terminal state.
- A running task gets one honest activity line; completed tasks leave one final result.

## Creation and settings

`CreateBotModal.tsx`:

- First step offers name, shape, color, and personal/teammate choice.
- It immediately creates the Bot and lands in its conversation.
- No infrastructure checkboxes or tool-permission terms appear in first-run creation.

`BotSettingsModal.tsx`:

- Optional settings are grouped into General, Skills, Memories, and Routines.
- General includes name, label, description, instructions, thinking effort, personal/teammate mode, new conversation, primary choice, and deletion.
- Skills are named reusable how-tos.
- Memories are separately managed durable facts.
- Routines are scheduled/repeating jobs.

`AppSettings.tsx`:

- App settings are separate from chat: theme, computer, permissions, connected apps, account.
- The reference's permissions page reflects approval decisions, not a ANU creation-time requirement.

ANU uses the adoption: creation is identity-first; post-creation agent settings include real profile fields, instructions, memory, and task history. Runtime/tool configuration is not exposed as user-facing creation infrastructure.

## What ANU takes from this reference and what it does not

Take:

- Identity-first roster.
- Modal sweet creation with immediate chat.
- Durable messages and compact conversation grouping.
- Stable draft behavior and explicit stop.
- Honest working state tied to actual backend activity.
- Optional post-creation settings rather than runtime-heavy first run.
- Reference pacing and restrained control sizes.

Do not take:

- Permanent desktop sidebar in the mobile product; ANU intentionally remains roster-first.
- Approval-centric workflow.
- One shared cloud VM across agents.
- Composio connection complexity and voice stack.
- Tool trace rows in primary chat.
- Row streaming where ANU currently persists a natural final result.

## Verification limits

The repository was read as source code at commit `7ee6a7e`; it was not installed, run, or connected to Grok/Orgo/Composio keys. Its Playwright suite requires real external providers and Chrome and is outside ANU's verification scope.

Therefore this document reports source-verified implementation measurements, not an execution test of grokbot-clone. Official xAI pages supply product behavior, while the clone supplies concrete reference dimensions.