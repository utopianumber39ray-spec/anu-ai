---
name: anu-states-resilience
description: Loading, empty, error, success, partial, offline, cancellation, persistence, and async state rules for every ANU screen. Read before wiring data or reviewing completeness.
---

# ANU states and resilience

## State model for every request
Every asynchronous region must account for initial loading, valid empty, success, recoverable error, and unmount cleanup. Do not replace the whole app with a spinner after one failed request. Keep last valid data visible on refresh/poll failures.

## Loading
- Use low-contrast skeletons shaped like the real rows/messages, not a centered spinner with a blank page.
- Buttons use a small inline activity indicator and preserve width/label meaning.
- Avoid skeleton flashing for fast polling; reserve it for initial loads and explicit reconnects.

## Empty states
- Empty chat: identity, short invitation, three actionable prompts.
- Empty tasks: explain that a chat starts real work and link to it.
- Empty search: state no match and clear search/filter.
- Empty memory: explain explicit user-provided memory, not pretend learned knowledge.
- Empty agents: create first agent. No dead-end text.

## Errors and offline
- Display a short human message and preserve drafts, field values, and last successful data.
- Retry invokes the actual failed request. Do not merely dismiss the error.
- Server connection errors include the actual configured host in the existing API error, not fake offline detection.
- Unauthorized responses clear the session token through the API client and offer the existing reconnect path.
- JSON/network/timeout errors retain their distinct useful messages.

## Success and partial work
- Completed work has actual `task.result` and optional artifacts. Partial output, failed tool use, or stopped work must never be styled as a completed success.
- Stopping is pending until cancellation is reflected in the task, then shows “توقفت”. Existing completed steps remain inspectable.
- A failed task retains the goal and error and allows the user to start a fresh request, not silently replay it.
- Server restart failures remain terminal after recovery, as defined by the harness.

## Persistence and concurrency
- Authenticated requests share and await session restoration, including direct task-route loads. Only a 401 for the still-current token clears it; a stale or unauthenticated response must not erase a newer session.
- Messages are per-agent and task-linked. Clear state when agent ID changes to avoid cross-agent flashes.
- All polling/subscriptions have cancellation and cleanup. No state update after unmount.
- Prevent duplicate create/save/connect operations while pending.
- Refresh bootstrap after real mutations. Do not insert optimistic success that the backend may reject.
- New agent creation returns the saved object and selects its real ID.

## Review checklist
- Force API offline for chat, agents, tasks, settings, and editor; capture recoverable UI.
- Verify empty database, one item, many items, long Arabic, and long Latin/URL content.
- Reload after create, task completion, memory addition, settings change, and cancellation.
- Check double-click/Enter handling for duplicate tasks and duplicate agent creation.
- Confirm no console errors, unhandled promise rejections, or timers left after route changes.
