# Gates: ANU personal agent

Scope: A complete local ANU product with a persistent agent API, isolated task runner, and polished Expo mobile/web app.

- [x] G1: The researched product principles are recorded with primary Cue and Grok references
  CHECK: node scripts/verify-research.mjs
  EXPECT: RESEARCH_VERIFIED
  EVIDENCE: PASS. `docs/research.md` records official product pages, store references, screenshots, and design lessons.

- [x] G2: Database and API persist agents, tasks, messages, artifacts, settings, and enforce ownership
  CHECK: npm test
  EXPECT: API_VERIFIED
  EVIDENCE: PASS. 7/7 Node tests passed. Regression coverage includes reloading task-linked messages, user isolation, and cancellation messages.

- [x] G3: Sandbox and harness execute real tasks with bounded resources, tool allowlists, workspace isolation, and cancellation
  CHECK: npm test
  EXPECT: HARNESS_VERIFIED
  EVIDENCE: PASS. Real Bubblewrap execution, file generation, traversal rejection, process isolation, timeout/cancellation, host calls, model tools, and network guards passed.

- [x] G4: Mobile and web TypeScript compile and the production web bundle exports successfully
  CHECK: npm run typecheck && npm run lint --workspace @anu/mobile && npm run doctor --workspace @anu/mobile && npm run build
  EXPECT: ANU_BUILD_VERIFIED and 20/20 doctor checks
  EVIDENCE: PASS. TypeScript, Expo lint, 20/20 doctor checks, server build, and single-page web export passed. Production uses `scripts/serve-web.mjs` for SPA fallback.

- [x] G5: Agent creation, task submission, live progress, result retrieval, persistence, and cancellation pass through the real API
  CHECK: npm run test:e2e
  EXPECT: ANU_E2E_VERIFIED
  EVIDENCE: PASS. Real HTTP task execution, persisted agent/task data, calculation result, artifact, and cancellation passed.

- [x] G6: The rendered app completes core interactions without browser errors or horizontal overflow at phone, tablet, and desktop sizes
  CHECK: node scripts/verify-browser.mjs
  EXPECT: BROWSER_VERIFIED
  EVIDENCE: PASS in Chromium against the built server/web on an isolated SQLite database and workspaces, with `EXPO_PUBLIC_API_URL` fixed at build time. Verified roster-first `/agents` navigation without bottom tabs, agent search/creation/default capabilities/memory, Enter submission, exactly one natural result per task, one shared working indicator across 65 concurrent/queued tasks, direct-task reload with shared session restoration, real queued-task cancellation, agent/workspace isolation, task filters, light/dark/reduced-motion settings, keyboard-only focus, offline recovery, server errors, and real MD/CSV/JSON/PNG/PDF attachments with preview and downloaded Markdown. Tested 320/390/768/1440 and 200% zoom, with explicit incoming-width, desktop-composer, composer-order, iMessage-side, and activity-state assertions.

- [x] G7: Visual review covers phone, tablet, desktop, agent creation, task detail, and dark mode
  EVIDENCE: PASS. Opened and inspected final production captures in `data/screenshots` before cleanup: roster with account right/search and create left, empty/populated chat, grouped consecutive agent replies without repeated avatars, compact header identity, agent creation at 390/320, task result, real cancellation, empty search, agents at 390/768/1440, settings light/dark, desktop tasks/chat, 200% zoom, offline recovery, and populated PDF preview. Implemented iMessage-style 16px/24px Arabic text with licensed bundled Alexandria, outgoing right/incoming left tail-free 16px bubbles, a 56px header, a short wide composer with integrated left `+` and 32px send visual inside a 44px target, one Arabic activity description derived from real task state, and consecutive agent-reply grouping. No execution steps, chain of thought, or completion panels appear in chat.

Native APK/IPA installation and native assistive technology were not tested. No screen-reader approval is inferred from Chromium semantics checks.
