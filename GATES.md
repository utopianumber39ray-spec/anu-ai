# Gates: ANU personal agent

Scope: A complete local ANU product with a persistent agent API, isolated task runner, and polished Expo mobile/web app.

- [ ] G1: The researched product principles are recorded with primary Cue and Grok references
  CHECK: node scripts/verify-research.mjs
  EXPECT: RESEARCH_VERIFIED
  EVIDENCE: pending

- [ ] G2: Database and API persist agents, tasks, messages, artifacts, settings, and enforce ownership
  CHECK: npx tsx --test apps/server/tests/api.test.ts
  EXPECT: API_VERIFIED
  EVIDENCE: pending

- [ ] G3: Sandbox and harness execute real tasks with bounded resources, tool allowlists, workspace isolation, and cancellation
  CHECK: node --test tests/harness.test.mjs
  EXPECT: HARNESS_VERIFIED
  EVIDENCE: pending

- [ ] G4: Mobile and web TypeScript compile and the production web bundle exports successfully
  CHECK: npm run build
  EXPECT: ANU_BUILD_VERIFIED
  EVIDENCE: pending

- [ ] G5: Agent creation, task submission, live progress, result retrieval, persistence, and cancellation pass through the real API
  CHECK: node scripts/verify-e2e.mjs
  EXPECT: ANU_E2E_VERIFIED
  EVIDENCE: pending

- [ ] G6: The rendered app completes core interactions without browser errors or horizontal overflow at phone, tablet, and desktop sizes
  CHECK: node scripts/verify-browser.mjs
  EXPECT: BROWSER_VERIFIED
  EVIDENCE: pending

- [ ] G7: Visual review covers phone, tablet, desktop, agent creation, task detail, and dark mode
  EVIDENCE: pending
