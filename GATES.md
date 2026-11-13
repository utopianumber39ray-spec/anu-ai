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
  EVIDENCE: PASS in Chromium against development servers and again against the built web/server outputs with an isolated SQLite database and workspaces. Production API was fixed at build time with `EXPO_PUBLIC_API_URL`. Verified direct `/agents` navigation, creation, memory, Enter submission, result and real download, reload, cancellation, agent/workspace isolation, search, filters, themes, reduced motion, keyboard focus, offline recovery, and server errors. Tested 320/390/768/1440 and 200% zoom.

- [x] G7: Visual review covers phone, tablet, desktop, agent creation, task detail, and dark mode
  EVIDENCE: PASS. Opened and inspected the final production captures in `data/screenshots`: empty/populated chat, agent creation at 390/320, task result, cancellation, empty search, agents at 390/768/1440, settings in light/dark, desktop tasks/chat, 200% zoom, and offline recovery. Fixed captures taken during loading and raw Markdown result rendering before the final pass.

Native APK/IPA installation and native assistive technology were not tested. No screen-reader approval is inferred from Chromium semantics checks.
