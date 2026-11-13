---
name: anu-conversation
description: Persistent agent conversation, composer, inline work, message grouping, and real response states. Read before changing the home/chat screen.
---

# ANU conversation

## Primary principle
Chat is the main work interface, not a greeting beside an agent picker. Every agent owns a durable conversation, selected with `/?agent=<id>` and backed by `GET /v1/agents/:agentId/messages`. The user must be able to leave, return, reload, and find the same messages and results.

## Screen anatomy
1. A restrained 64px header with roster/back, a small agent avatar, name and short role, and edit. The identity opens its real profile/editor. Do not show technical IDs or runtime jargon.
2. A scrollable transcript centered in a 760px maximum column, with generous top/bottom breathing room.
3. An empty state containing one soft geometric avatar, one short invitation, and at most three concrete starter prompts. No giant marketing hero or separate agent card.
4. A single soft, rounded composer in normal flex flow above the safe area. There is no bottom tab bar. Keep input and circular send control inside the same surface, without a separate keyboard hint row on mobile.
5. An optional small sending/error status. Errors stay near the composer and offer retry without deleting the draft.

## Message rules
- User messages use a right-aligned rounded bubble with a contrasting but calm background; preserve line breaks and allow selection.
- Agent content is left visually subordinate to identity: use a small avatar, soft surface or open text, and a 25–28px line height.
- Show the same user request once. Associate subsequent work with its `taskId`; do not print duplicate event messages as separate generic replies.
- Keep the latest user message and active work visible. Auto-scroll only on a send/new incoming work, not on every polling update.
- The transcript may contain messages, progress, structured task results, and files. Do not send the user to a separate route just to discover whether work finished.
- Fetch details only when needed. Poll active work with cancellation and stop polling after a terminal state. A failed poll retains old messages and displays a recoverable notice.

## Composer rules
- Arabic placeholder is specific: “اكتب ما تريد إنجازه…” and does not pretend unsupported attachments or voice exist.
- Multiline field, 56px minimum and approximately 120px maximum height; text starts at the top with comfortable padding.
- A 44–48px high-contrast send button has label “أرسل المهمة”. It is disabled for blank input or while the first submission is pending.
- Web: Enter sends; Shift+Enter inserts a newline. Native: send with the explicit button. Do not send twice from keypress plus submit handlers.
- Preserve the draft on API failure. Clear only after the server accepts the task.
- While work is running, the user may send a new independent task; do not display an artificial approval gate.

## Data contract
- Add and use typed `api.agent(id)` and `api.messages(id)` functions.
- `submitTask` returns a real task and refreshes the bootstrap list.
- Completed results come from `task.result`; artifacts come from `TaskDetail.artifacts`. Never fabricate either in the client.
- Empty, loading, failed, queued, running, completed, cancelled, and partial states must be intentional and readable.

## Acceptance
- Create an agent and land directly in its conversation.
- Send a calculation and see its progress and actual result in the thread.
- Open the task for full steps and download the real generated file.
- Reload the app and verify the same message/result is present.
- Switch agents and confirm no messages leak between them.
- Test 320/390/768/1440, long Arabic text, keyboard sending, dark mode, and reduced motion.
