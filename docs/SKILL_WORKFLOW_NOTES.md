# ANU — Skill Workflow Notes

**Purpose:** record *how* the two design skills were read and applied in this audit, so the next person (or the next agent session) can reproduce the method, and know exactly which `/impeccable` command to run for the next iteration.
**Date:** 2026-11-23 · **Repo:** `/home/ai/t3project/anu-ai` @ `6fa473d` · **Nothing was changed in the repo** except the four report files in `docs/`.

---

## 1. What was read, in order, and what each source contributed

### 1.1 The comparison (orientation)

`/home/ai/aaa/design-skills/COMPARISON.md` — Arabic comparison written when both skills were downloaded. The decisive line for this task: *impeccable is the working method (decides what to build and verifies it), frontend-design is the taste layer (ensures it is not the default).* It also documented that `frontend-design` is ~71 lines with no dependencies, while `impeccable` is a skill + Rust detector + 62 deterministic rules + `live` iteration.

Consequence for this job: **impeccable supplied the structure of the audit** (modes, severity grades, states, commands); **frontend-design supplied the slop checklist** used in `DESIGN_AUDIT.md` §10.

### 1.2 `impeccable` — `SKILL.md` (v4.10.0) and its references

| File | What it gave this audit |
|---|---|
| `SKILL.md` | The four **modes** (Persuade / Operate / Read / Experience) and the rule *"choose the mode from the requested surface, not the product"*; the design principles (*brief wins, refinement preserves, visual authority is evidence*); the command table; the Setup step (`context` loads PRODUCT.md + DESIGN.md + surface brief). |
| `reference/routing.md` | Which command fits which request — used to pick the *next* commands in §4 rather than guessing them. |
| `reference/new-work.md` | The brief → world → build sequence, and the difference between refinement and redesign. **This decided the framing of the whole audit:** ANU is mid-**refinement** (the Cue world is already committed in `REDESIGN_PLAN.md`), not a redesign. So nothing here proposes a new visual world. |
| `reference/new-work-world.md` | How a world is chosen and how its forms are derived — used implicitly to judge whether ANU's forms were *derived* or *borrowed* (verdict: derived, except the capsule-everywhere radius). |
| `reference/shape.md` | The pre-code UX plan discipline: surface → mode → states → copy → acceptance. Used as the skeleton for `COMPONENT_FIXES.md` (every component gets states and acceptance, not just a look). |
| `reference/critique.md` | The review procedure: read the real surface, score against a rubric, name the top issues, never approve without looking. |
| `reference/critique-rubric.md` | The scoring dimensions that became the 8-row scorecard in `DESIGN_AUDIT.md` §1 (visual craft, layout, system integrity, components, a11y, responsiveness, copy, anti-slop), each /20. |
| `reference/audit.md` | The **P0–P3 severity ladder** and the requirement that every finding carries evidence + user impact + a concrete fix. Every finding in `DESIGN_AUDIT.md` §5 follows that shape. |
| `reference/polish.md` | The final-pass checklist (alignment, hairlines, states, focus, copy) — used to generate the P3 findings and the §20 cross-component checklist. |
| `reference/harden.md` | Errors, edge cases, i18n, empty states — source of the "five states" requirement applied per component. |
| `reference/craft-floor.md` | The non-negotiable minimum (real focus, real states, real type, no placeholder content). It is what turned "looks good" into "fails on the essentials". |
| `reference/operate.md`, `reference/mode-operate.md` | Dense-tool guidance: density over drama, motion only for state, copy = verbs. Direct basis for mapping 90 % of ANU to Operate. |
| `reference/mode-persuade.md` | One decision, one action, one moment of presence — basis for proposing sign-in as the *only* 28 px surface and the only place a display size is allowed. |
| `reference/mode-read.md` | Measure, line-height, chrome recedes — basis for judging the attachment preview as a Read surface and for the `720px` column proposal. |
| `README.md` | What the tool is, and the honest claim that the detector is deterministic (no LLM in the loop). |
| `DESIGN.md` (impeccable's own) | An example of the artefact ANU does not yet have — used to draft the seed in §5. |

### 1.3 `frontend-design` — `SKILL.md`

A single 71-line taste document. What it contributed, exactly:

1. **The four-step discipline:** plan in compressed tokens first (colour / type / layout / principles) → review the plan against the brief ("would I say this for any brief?") → build → self-critique from screenshots.
2. **The named AI-slop tells** — cream+serif+terracotta, near-black+neon, uniform card kits, all-caps eyebrows, middle-dot meta strings, gradient text, emoji-as-icon, Inter-by-default, generic hero on a tool, fake screenshots, `9999px` on everything, centred everything, placeholder-as-label, lorem metrics.
3. **The habit of asking "is this the default I would produce for any brief?"** — which is what produced `DESIGN_AUDIT.md` §10's verdict: ANU is *not* generic in palette or type, but three residual tells remain (capsule radius, middle dots, emoji glyphs).

### 1.4 Project documents (the brief, and the constraints)

`AGENTS.md` (no visual change without a scoped request; `apps/web/src/styles` gated), `PLAN.md` (product truth, agent-only reactions), `GATES.md` G1–G26 (the acceptance criteria the roadmap reuses), `HANDOFF.md` (CSS fingerprint workflow §4, untracked user files §8), `REDESIGN_PLAN.md` (the committed five decisions — the design authority this audit judges against, and does not replace), `README.md`, both `package.json`s.

---

## 2. How the method was actually applied

### 2.1 Step 1 — establish the mode before judging anything

Impeccable's first question is not "is this pretty" but "what is this surface *for*". Mapping every surface to a mode (§3 of the audit) did three useful things:

- It **explained** the existing density: ANU is a tool used repeatedly under latency, so 13–15 px and 54 px rows are correct, not cramped. This prevented a false finding ("text too small") and produced the true one ("text too *light*").
- It **localised** the motion budget: `bob`, `shimmer`, overshoot springs are legitimate on Experience surfaces (computer viewer, voice call, activity line) and illegitimate on menus, cards and the composer. That became a P3 finding and Roadmap 6.5.
- It **justified** the one place the product may shout: sign-in is the only Persuade surface, so it is the only place a 28 px title belongs.

### 2.2 Step 2 — measure, do not opine

`frontend-design` says "review against the brief"; `impeccable audit` says "technical checks". For contrast this audit did the arithmetic rather than eyeballing it:

- every alpha token was composited (`fg·α + bg·(1−α)`) over its **actual** surface, including the translucent dark pane over the dark canvas;
- every ratio quoted in `DESIGN_AUDIT.md` §0.3 is reproducible from the literal token values in `tokens.css`;
- the proposed replacements were also measured before being proposed (`#1F63D6` = 5.51 with white; `--text-3` at α .64 = 4.84/4.61/4.47 on white/sidebar/canvas).

That single decision is why the audit's headline findings are P0s and not opinions: *the product's own primary button is at 3.29:1* is not a matter of taste.

### 2.3 Step 3 — grade by consequence, not by effort

`reference/audit.md`'s ladder was applied strictly:

- **P0** = a core task or AA conformance fails → three findings (contrast, focus, dialog focus).
- **P1** = significant defect with a workaround → twelve.
- **P2** = systemic drift → fourteen.
- **P3** = polish → seven.

The test used for P0 versus P1: *can the user still complete the task with the defect present?* A keyboard user tabbing in a card can still press the button (P1 for focus-in-clipping) but cannot **see** which button it is on a blue fill (P0). A mouse user never notices either — which is exactly why the existing screenshot gates did not catch them.

### 2.4 Step 4 — five states per component, not one screenshot

`reference/harden.md` + `craft-floor.md` demand that a component be judged in default, loading, empty, error and success. Applying that to ANU produced findings that a visual review could never produce:

- `ConversationsView` and `ConversationHistory` render **loading with the empty-state class** — the two states are visually identical (`cfg-empty`).
- `ConnectCard`'s primary button **becomes** the loading label, so the state change is a label change inside the control.
- `DraftCard`'s copy action has a success state (icon swap) but its **error state is swallowed** (`catch { /* ignore */ }`).
- The toast is styled but no component renders it, so most mutations have **no success state at all**.

All of that is in `COMPONENT_FIXES.md`, per component, with the accessible contract beside the visual one.

### 2.5 Step 5 — anti-slop as a checklist, not a vibe

`frontend-design`'s tell list was run against the code line by line (`DESIGN_AUDIT.md` §10). The result is deliberately not "this looks AI-made" but a table of *which* tells are present, with evidence, and which are genuinely absent. ANU scores well here — no cream/serif, no neon-on-black, no gradient text, no Inter, no fake screenshots — and the three residuals (capsule radius ×34, middle-dot strings ×6, emoji-as-icon) are cheap.

### 2.6 Step 6 — refuse to redesign

The strongest constraint in `impeccable`'s own principles is *"Refinement preserves; redesign replaces."* ANU has an uncommitted `REDESIGN_PLAN.md` that already made the five decisions (Cue canvas, one action blue, IBM Plex Sans Arabic, Cue surfaces + Grok presence, the eye language). The audit therefore **judges the implementation against that intent** and proposes only deltas. The one place it touches a fixed decision — the action blue — is flagged as decision **D1** in the roadmap with a fallback that keeps `#2F7BF6` untouched.

### 2.7 Step 7 — never approve without looking (and the honest gap)

`critique.md` is emphatic: verify by looking at the rendered result. **This audit did not.** It was scoped read-only with no build and no browser session, so every visual claim is derived from CSS cascade + JSX. That limitation is stated in `DESIGN_AUDIT.md` §0.2 and §12.6, and it is the reason **Stage 0 of the roadmap exists**: measure in Chromium at 375/768/1440 in both themes *before* the first edit, and again after.

This is the one methodological debt in the work, and it is deliberately paid first in the plan.

---

## 3. What the existing gates do and do not cover (why the method changed the verdict)

The project already has real gates — `typecheck`, server tests, build, `test:e2e`, `test:web-api`, `test:ui` (390×844, 768×1024, 1440×900), `verify-frontend-scope` (CSS SHA-256), `verify-avatar-*`, `audit-product.mjs` (320 px, 200 % zoom, dark, labels, focus, no horizontal scroll, 44 px targets). That is more than most products ship.

The audit found **two blind spots** that matter more than any single visual defect:

1. **The overflow check measures the wrong element.** `audit-product.mjs` asserts `document.documentElement.scrollWidth <= innerWidth`, but `.app` is `overflow: hidden` (`shell.css:2`), so the document never grows. A layout that clips its own conversation passes. The correct assertion is on the bounding box of the last bubble and the send button.
2. **The touch-target check enumerates two selectors.** `audit-product.mjs:171` checks `.sidebar__controls button, .account__btn` — the two groups that were already fixed — and misses the composer (28 px), bubble tools (26 px) and the toggle (32×20). G23 reads as green while the most-used control in the product is under half the target.

Methodological lesson to carry forward: **a gate is only as good as the element it measures.** Both blind spots are closed in Roadmap Stage 0 (tasks 0.3 and 0.4) *before* any visual change, so the fixes can be proven.

---

## 4. Suggested `/impeccable` commands for the next iteration

`impeccable` is **not installed in this repo** (no `.opencode/`, no `PRODUCT.md`, no `DESIGN.md`). The commands below assume the standard install from `COMPARISON.md`:

```bash
cd /home/ai/t3project/anu-ai
npx impeccable install          # skill + commands + detector hook
# or manual:
mkdir -p .opencode/skills .opencode/commands
cp -r /home/ai/aaa/design-skills/impeccable/.opencode/skills/impeccable .opencode/skills/
cp /home/ai/aaa/design-skills/impeccable/.opencode/commands/impeccable.md .opencode/commands/
```

Then, in order. Each line is a real request to `/impeccable`, with the target that matches this codebase.

| # | Command | Why now | What to expect |
|---|---|---|---|
| 1 | `/impeccable init` | ANU has no `PRODUCT.md`. Without it every later command re-derives the product truth from `PLAN.md`. | A durable product brief: who uses ANU, what the agent does, what it must never claim. |
| 2 | `/impeccable document` | ANU has no `DESIGN.md`; the real system lives in `tokens.css` + 13 stylesheets. | A generated design system document — compare it against this audit's token table (§6.1) and fix the drift it finds. |
| 3 | `/impeccable context --target apps/web/src/components/ChatView.tsx` | Loads product + design + the surface brief for the conversation screen before editing. Do this once per session, not per file. | The directives that govern the chat surface. |
| 4 | `/impeccable shape "chat surface: card system, composer states, empty conversation"` | The Stage 4 work is UX-shaped, not pixel-shaped: cards need a slot model, the empty state needs starters, the composer needs hit areas. Shape it before writing CSS. | A UX plan with states, copy and acceptance — feed it straight into `COMPONENT_FIXES.md`. |
| 5 | `/impeccable critique apps/web/src/components/cards/Cards.tsx` | Get a second, rubric-scored opinion on the four cards **after** Stage 4 lands, to check the audit did not miss a card-level defect. | Heuristic scores + the top issues with evidence. |
| 6 | `/impeccable audit apps/web/src` | Re-run the technical pass (a11y, responsive, perf) after Stage 2 and 3, to confirm the P0/P1 closures and catch regressions. | P0–P3 findings; expect zero P0 if Stage 2 is complete. |
| 7 | `/impeccable clarify apps/web/src/components/cards/Cards.tsx apps/web/src/components/Transcript.tsx` | Stage 5 is pure copy. `clarify` is the command for labels and error messages; it will stress the `سماح` / `السماح دائماً` pair and the middle-dot strings. | Rewritten strings with rationale. |
| 8 | `/impeccable adapt --target apps/web/src/components/ChatView.tsx` | The 601–773 px band and the 375/1440 measure are adaptation problems, not styling problems. | Breakpoint and measure proposals with the device reasoning. |
| 9 | `/impeccable polish apps/web/src/styles` | Stage 6 (dark ladder, hairlines, radius discipline, dead CSS). `polish` is the right tool for systemic surface cleanup. | A final-quality diff list. |
| 10 | `/impeccable harden --target apps/web/src/components/cards` | Confirms the five states and the failure paths actually exist after the rewrite, not just in the doc. | Edge cases: empty drafts, expired approvals, failed connects, clipboard denial. |
| 11 | `/impeccable live apps/web/src/components/cards/Cards.tsx` | For the approval-card grouping and the question-card shortcut: pick the element in the browser, iterate on two variants, choose with a real click. | Two or three live variants; a decision recorded. |
| 12 | `/impeccable generate 3 "approval card action grouping"` | Only if `live` is unavailable. Same job, no manual picking. | Alternatives to compare side by side. |
| 13 | `/impeccable hooks on` | Turn on the post-edit detector so a new `0.5px` border or a hardcoded hex fails immediately instead of at review time. | Detector findings on every UI file edit. |

**Do not run `craft`** — it is a deprecated alias for an ordinary new-work request, and this project must not open a new visual world.

**Ordering note:** commands 1–3 are setup and must precede everything. 4 precedes Stage 4. 5–12 are per-stage verification, not a first step. 13 is a standing guard, best enabled right after `init`.

---

## 5. Seed for `PRODUCT.md` and `DESIGN.md` (so the next session does not start cold)

If `/impeccable init` and `document` are not run, these are the facts the next session needs anyway.

### PRODUCT.md (seed)

- **What it is:** a personal agent platform. Each *bot* (Frostling) has a role, a chat, routines, connected apps and optionally a cloud computer it can drive.
- **Who:** one owner, on desktop and phone, in Arabic, working repeatedly — not a visitor evaluating the product.
- **Truth constraints:** the agent may only do what a connected app allows; cards and notices must never imply a capability that does not exist; reactions are agent-only by product decision.
- **Surfaces and modes:** roster / conversation / details / tasks / settings / account = **Operate**; sign-in = **Persuade**; attachment preview and docs = **Read**; computer viewer and voice call = **Experience**.
- **What success looks like:** the user scans the roster, opens a bot, gives it a task in one line, and knows within a second whether the agent is working, waiting on them, or done.

### DESIGN.md (seed — matches `tokens.css` today)

- **World:** Cue surfaces (pale blue canvas, white pane, one action blue) + Grok-like presence (the agent has a face and a body). Committed in `REDESIGN_PLAN.md`; refinement only.
- **Colour:** canvas `#DCEBFF`, sidebar `#EAF3FF`, pane `#FFFFFF`, ink `#16233A`, action `#2F7BF6` (→ `--color-action #1F63D6` for fills, pending D1), danger/warn/success as existing, computer violet reserved.
- **Type:** IBM Plex Sans Arabic, self-hosted, 400/500/600/700, Arabic + Latin subsets. Sizes 12/13/14/15/17 for Operate; 22/28 reserved for Persuade and Read.
- **Shape:** radii 10 (control) / 14 / 20 (bubble) / 24 (composer, card) / full (chips and icon buttons only).
- **Motion:** one curve `--ease-out`; state changes only; ambient loops (shimmer, bob) only on Experience surfaces; a global `prefers-reduced-motion` kill switch.
- **Direction:** shell is LTR by intent, columns are RTL; every user-content run carries `dir="auto"`; edges use logical properties except where deliberately physical.
- **Hard rules:** no `letter-spacing` on Arabic, no hardcoded hex outside `tokens.css`, no text colour used as a background, no capsule on a non-interactive element, no glyph used as an icon.

---

## 6. Traceability: method → artefact

| Method element | Where it lands |
|---|---|
| Mode per surface | `DESIGN_AUDIT.md` §3 |
| Rubric scoring | `DESIGN_AUDIT.md` §1 scorecard (8 × /20) |
| P0–P3 severity + evidence + impact + fix | `DESIGN_AUDIT.md` §5 (36 findings) |
| Five states per component | `COMPONENT_FIXES.md` §1–§19 |
| Craft floor checklist | `COMPONENT_FIXES.md` §20 |
| Contrast measured, not guessed | `DESIGN_AUDIT.md` §0.3 + Stage 0 task 0.2 |
| Anti-slop tell list | `DESIGN_AUDIT.md` §10 |
| Refinement, not redesign | Roadmap §0.1 rule 2, audit §11, decision D1 |
| Gate-blind-spot detection | Roadmap Stage 0 (0.3, 0.4), audit P1-03/P1-11 |
| Command routing for next steps | this file §4 |

---

## 7. Honest limitations of this pass

1. **No rendered verification** — the one thing `impeccable` insists on. Stage 0 is the remedy, and no implementation should begin before it.
2. **No a11y tree dump** — ARIA judgements come from source. The dialog-focus finding is solid (the code has no Tab handler), but "what a screen reader actually announces" is inferred.
3. **No detector run** — impeccable's 62-rule detector would have produced a complementary list (and would have flagged the `0.5px` borders and the hex literals automatically). Running `hooks on` before the next edit is cheaper than re-auditing.
4. **Server not audited** — the agent engine, the tool-approval path and DSH are outside scope; the cards were judged as UI, not as a security surface.
5. **Two files are user-owned and untracked** — `config.css`, `shell.css`, `Modal.tsx`, `AppSettings.tsx` etc. per `HANDOFF.md` §8. Stages that touch them are marked ⚠️ in the roadmap and need coordination before they are edited.

---

*Companion documents: `DESIGN_AUDIT.md`, `IMPROVEMENT_ROADMAP.md`, `COMPONENT_FIXES.md` — all in `/home/ai/t3project/anu-ai/docs/`.*
