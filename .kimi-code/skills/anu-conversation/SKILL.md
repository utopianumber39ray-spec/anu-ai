---
name: anu-conversation
description: Persistent iMessage-style agent conversation, message bubbles, attachments, composer, and real response states. Read before changing the home/chat screen.
---

# ANU conversation

## Primary principle
Chat is the main work interface, not a greeting beside an agent picker. Every agent owns a durable conversation, selected with `/?agent=<id>` and backed by `GET /v1/agents/:agentId/messages`. The user can leave, return, reload, and find the same messages, attachments, and results.

## Screen anatomy
1. A compact 56px header: roster/back at the far right, centered avatar and agent name, and edit at the far left. The centered identity opens the real profile/editor.
2. An independently scrolling transcript centered in a 960px maximum column. A short conversation collects immediately above the composer; longer history scrolls naturally. Do not insert a large gap between the latest reply and the composer.
3. An empty state containing one soft geometric avatar, one short invitation, and at most three concrete starter prompts. No marketing hero or separate agent card.
4. A normal-flow composer above the safe area. There is no bottom tab bar. Keep draft errors and attachments above the message capsule without deleting the draft.
5. Conversation content is ordinary messages and files, never an execution dashboard.

## iMessage message language
- Visual sides do not mirror with Arabic: outgoing user messages remain at the right, incoming agent messages at the left. Arabic prose inside either bubble stays right-aligned with `writingDirection: 'rtl'`; row containers use LTR only to pin the bubbles.
- Outgoing bubbles use `#007AFF` in light mode and `#0A84FF` in dark mode with white text. Incoming bubbles use `#E9E9EB` in light mode and `#2C2C2E` in dark mode with normal ink text.
- Use the shared `MessageBubble` component. Bubbles have a 16px radius on every corner, 12px horizontal and 8px vertical padding, and no tail or special lower-corner treatment. Do not substitute rectangular cards, status cards, bordered quotes, or full-width response panels.
- Message text uses bundled Alexandria as `Anu Arabic`. It is 16px/24px at weight 400. `MarkdownText compact` uses the same scale for responses. Never bundle or copy SF Arabic.
- Incoming work may show a small 24px agent avatar in an outside gutter; the outgoing side has no redundant user avatar. Consecutive agent-side items are grouped: render the avatar only on the first item of the group and keep later items left aligned. Keep the message itself visually stronger than identity and motion.
- Preserve line breaks and text selection. Input attachments stay beneath their outgoing request; output files stay with the agent's natural reply.
- Show the same user request once. Associate subsequent work with its `taskId`; do not print duplicate event messages as separate generic replies. A task has exactly one visible natural result.
- Constrain outgoing width to 82% in `MessageBubble`. Constrain incoming width once at its outer row (up to 92% of the transcript), then let the bubble use 100% of the space remaining after the avatar. Never add another nested percentage or fixed maximum that makes the reply look miniature.
- Keep the latest user message and active work visible. Auto-scroll only on a send/new incoming work, not on every polling update.

## Conversation content
- The transcript contains only the user's message, one lightweight unbubbled activity notice shared by all active tasks, the agent's natural replies, and real files. Its title is `${agent.name} يعمل…`; its description is a short Arabic explanation derived from the latest persisted work state, such as “أراجع محتوى الملف المرتبط بالطلب.” Never render one working notice per task, and never show tool names. No completion card, percentage, chain of thought, or execution timeline belongs here; those stay on the task detail/history route.
- A failed or cancelled request gets one honest natural-language reply. Never turn cancellation into success.
- Fetch details only when needed. Poll active work with cancellation and stop polling after a terminal state. A failed poll retains old messages and displays a recoverable notice.

## Composer rules
- Arabic placeholder is “اكتب رسالة…”.
- The message capsule is 48px minimum height with a 24px radius. It expands only for real multiline input, up to approximately 120px; do not leave a tall empty text area for a one-line message.
- The send button is inside the capsule at its far right. It has a 44×44px accessible target, a 32px circular visual, uses the outgoing blue only when sending is possible, and has the accessible name “أرسل الرسالة”. Blank input or pending first submission disables it.
- The `+` attachment button is integrated inside the capsule at the far left, separated by a thin divider. It opens the real document picker; do not put attachment/tool configuration in the agent creator.
- Web: Enter sends; Shift+Enter inserts a newline. Native: send with the explicit button. Do not send twice from keypress plus submit handlers.
- DOM/tab order follows the visual row: input → send → attachments. All controls have a visible keyboard focus ring.
- Preserve the draft on API failure. Clear only after the server accepts the task.
- While work is running, the user may send a new independent task; do not display an artificial approval gate.

## Attachments and files
- The document picker supports up to 10 files, 10MiB per file, and 25MiB total. Strip a picker-provided Data URL prefix before sending Base64.
- Attachment rows show the actual name, size, file type, and a clear open action. They open `/file/:id`, not a fabricated download.
- Previews render Markdown, CSV tables, formatted JSON, plain text/code, PNG/JPEG/WebP/GIF, and PDF. Web PDF uses the browser's real PDF viewer; native PDF opens through the platform preview/share path. Unsupported binary formats get an honest download/share fallback.
- Input artifacts contain Base64 even when their MIME is textual. Decode them with the shared file helpers before display. Output artifacts remain server-produced text.

## Data contract
- Add and use typed `api.agent(id)` and `api.messages(id)` functions.
- `submitTask` returns a real task and refreshes the bootstrap list.
- Completed results come from `task.result`; artifacts come from `TaskDetail.artifacts`. Never fabricate either in the client.
- Empty, loading, failed, queued, running, completed, cancelled, and partial states must be intentional and readable.

## Acceptance
- Create an agent and land directly in its conversation.
- Send a calculation and see only one working notice followed by exactly one actual natural-language result in the thread. Repeat with concurrent and queued tasks: still only one working notice, never one per task.
- Assert outgoing bubbles are physically right of incoming bubbles, including Arabic.
- Assert a useful one-line input width, far-right send, integrated far-left `+`, and input → send → attachment keyboard order.
- Attach real MD/CSV/JSON/PNG/PDF files, open each preview, verify PDF has visible document content, and verify a downloaded file's bytes/content.
- Reload the app and verify the same message/result is present. Switch agents and confirm no messages leak between them.
- Test 320/390/768/1440, long Arabic text, keyboard sending, dark mode, 200% zoom, and reduced motion.
