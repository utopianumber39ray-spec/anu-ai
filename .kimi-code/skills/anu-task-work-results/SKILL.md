---
name: anu-task-work-results
description: Task history, search/filtering, inline progress, execution details, artifacts, cancellation, and failure/partial results. Read before editing work screens.
---

# ANU work and results

## Task history
- Use a simple page titled “مهامك” with the actual total, a 48px search field, and four filters: الكل، قيد التنفيذ، مكتملة، أخرى.
- Search matches the Arabic goal/title and agent name/role. Filtering is instant and local over real bootstrap tasks; do not pretend server search exists.
- Results use restrained rows with avatar, goal, agent, relative time, status, and optional real progress. The entire row opens detail with a clear accessible label.
- “أخرى” includes failed and cancelled; label them distinctly, never as successful.
- Empty search says no matching work and offers “مسح البحث”. Empty history offers the real chat action.
- Do not use a stat dashboard, fake charts, or separate cards for every count.

## Activity in conversation
- Active work appears only as the agent's animated avatar and a small “يعمل…” notice. Do not show current steps, percentages, tool calls, completion cards, or execution timelines in chat.
- Stop and real progress live on the task detail/history route. Stop calls `cancelTask` and replaces state only after the server reflects it.
- Completed agent replies stay inline with their output files; input attachments stay with the user's message.

## Detail page hierarchy
1. Back, short task title, agent and status.
2. For active work, current step and progress.
3. Result first when completed, then artifacts.
4. Timeline/events collapsed behind “تفاصيل التنفيذ” by default, especially on mobile.
5. If failed/cancelled, show honest error/cancellation text and preserve the original goal.

## Results and artifacts
- Result text is selectable, uses a comfortable 16px/28px Arabic body, and is not hidden below a long timeline.
- Render Markdown headings, lists, and code as readable native text; never expose raw `#`, `-`, or backtick formatting as the primary result UI. Preserve the original Markdown in downloadable artifacts.
- Files have a document icon, real filename, size, and a clear open action. `/file/:id` previews Markdown, CSV, JSON, text/code, common web images, and PDF; native PDF uses platform preview/share and unsupported binaries get an honest fallback.
- Web download creates a Blob from the artifact content with its real MIME type and revokes the object URL after use. Input artifacts are Base64 even for textual MIME types; output artifacts are server-produced text.
- Do not show file cards before artifacts exist. Partial output is identified as partial, never as a completed final result.

## Loading and errors
- Initial detail uses a matching skeleton. Poll errors preserve the last valid task and offer retry.
- Polling stops at completed/failed/cancelled and cleans up timers on unmount.
- A server restart failure remains visible as failure, not an indefinite running spinner.

## Acceptance
- Calculate `(8 + 4) * 2`, see 24, open detail, and verify the persisted result. A calculation must not manufacture an unnecessary file.
- Attach a real Markdown note containing 24, open its preview, download the original `notes.md`, and verify that its contents match.
- Cancel a second task and verify terminal cancelled state after reload.
- Search for an existing goal, a nonexistent string, and combine search with every filter.
- Verify the result is visible without crossing a screen-long timeline on a 390px phone.
