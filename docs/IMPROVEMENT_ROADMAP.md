# ANU — Improvement Roadmap

**Companion to:** `docs/DESIGN_AUDIT.md`
**Repository:** `/home/ai/t3project/anu-ai` @ `6fa473d`
**Date:** 2026-11-23
**Status:** proposal — no source file has been changed, no package added, nothing committed.

---

## 0. How this plan is built

### 0.1 Rules this plan obeys

1. **`AGENTS.md` is binding:** no visual change without an explicit, scoped user request. Each stage below is therefore a *separate approvable unit* — the user can say "do Stage 1 and 2" and nothing else happens.
2. **`REDESIGN_PLAN.md` is the design authority.** It already fixed: canvas `#DCEBFF`, action blue `#2F7BF6`, IBM Plex Sans Arabic, Cue surfaces + Grok presence, five type sizes. This plan does not reopen those decisions; it fixes the *implementation gaps* against them (with one explicitly flagged exception: the action-blue contrast, §Stage 1, decision D1).
3. **No new dependency.** Everything here is CSS custom properties, existing React components, and the already-present Playwright/Chromium gate. `package.json` is not touched.
4. **`apps/web/src/styles` has a SHA-256 fingerprint** in `scripts/verify-frontend-scope.mjs` (`HANDOFF.md` §4). **Every** stage that touches CSS must update it in the same change, or G5 fails.
5. **Do not touch the untracked user work** listed in `HANDOFF.md` §8 (`store.ts`, `AppSettings.tsx`, `Modal.tsx`, `SearchModal.tsx`, `config.css`, `shell.css`, `package.json`, `packages/shared`, …). Two stages below *must* touch `config.css`, `shell.css` and `Modal.tsx`; those are marked ⚠️ and require explicit coordination with the user first.
6. **One stage = one reviewable diff = one green gate run.** No stage ships unverified.

### 0.2 Effort scale

`1 pt ≈ 1 focused hour`. A "session" is ~5 pt. Estimates assume one developer who already knows the codebase (i.e. they do not include ramp-up).

### 0.3 Sequencing logic

```
Stage 0  Measure & guard        (no visual change, unblocks everything)
   │
   ├─► Stage 1  Tokens & type   (foundation; changes colour/space everywhere)
   │      │
   │      ├─► Stage 2  Accessibility P0s   (contrast, focus, dialogs)
   │      └─► Stage 3  Layout integrity    (601–1180 band, measure)
   │             │
   │             └─► Stage 4  Components   (cards, roster, composer, empty states)
   │                    │
   │                    ├─► Stage 5  Copy & states
   │                    └─► Stage 6  Dark mode + anti-slop sweep
   │                           │
   └──────────────────────────►└─► Stage 7  Verification & handoff
```

Stage 1 must precede 2 and 3 because both consume the new tokens. Stage 4 depends on 1 and 3 (a card cannot settle its width before the column does). Stage 5 and 6 are independent of each other and can run in parallel. Stage 7 is a gate, not new work.

---

## Stage 0 — Measure before touching anything

**Why first:** the audit was static. Two of its findings (clipping at 601–773, sub-44 px targets) are *invisible to the existing gates*, so if we start editing we will not know whether we improved or regressed. This stage produces the baseline and closes the gate blind spots.

| ID | Task | Deliverable | Files | Steps | Acceptance criteria | Effort | Deps |
|---|---|---|---|---|---|---|---|
| 0.1 | Baseline screenshot set | 24 PNGs in `/tmp/opencode/anu-baseline/` (12 surfaces × light/dark), plus 375/768/1024/1440 widths | none (script output only) | Start the built app; for each of roster, chat(empty), chat(4 rows incl. a card), details, tasks, conversations, account, settings, bot settings, create bot, sign-in, attachment preview → screenshot at 375×812, 768×1024, 1024×768, 1440×900 in both themes | The 24 files exist, each shows the expected surface, and none is blank | 2 | — |
| 0.2 | Contrast harness | `apps/web/scripts/audit-contrast.mjs` — parses `tokens.css` + a list of `[fg, bg, min, selector]` pairs, composites alpha, prints a table and exits non-zero on failure | new file only | Hardcode the pairs from `DESIGN_AUDIT.md` §0.3 (≈20 pairs); pure Node, no deps; wire as `npm run test:contrast` | Running it on `6fa473d` **fails** on exactly the pairs the audit lists (12 expected failures) — a harness that passes today is a broken harness | 3 | — |
| 0.3 | Layout-clip detector | Extend `apps/web/scripts/audit-product.mjs` with a `clipping` check | `apps/web/scripts/audit-product.mjs` (untracked, per `HANDOFF.md` §4 — coordinate) | Replace the `documentElement.scrollWidth` assertion with: for each of `.composer__cta`, the last `.bubble`, `.chat__pill`, assert `box.right <= innerWidth + 1 && box.left >= -1` at 601, 700, 768, 900, 1024, 1100, 1180 | Running against `6fa473d` reports failures at 601/700/768 (the P1-03 band) — proving the detector works | 2 | — |
| 0.4 | Target-size sweep | Hero-shot of every interactive element with its box, phone profile | same script file | On a 390×844 phone profile, enumerate **all** `button, a[href], [role=button], input, textarea, select` inside `.chat`, `.composer-area`, `.details`, `.sidebar`; report any `< 44` (visual) and `< 24` (WCAG 2.5.8 absolute) | Report lists `.composer__btn`, `.composer__cta`, `.bubble__tool`, `.reaction-chip`, `.toggle`; no false positives on `.btn` | 2 | — |
| 0.5 | Keyboard walk script | `apps/web/scripts/audit-keyboard.mjs` | new file | For each dialog (settings, bot settings, create, apps, preview, viewer): open → `Tab` `n+1` times → assert `document.activeElement` stays inside → `Escape` → assert focus returns to the opener | Running on `6fa473d` fails on settings / bot settings / create / apps / viewer and passes on preview (exactly as the audit claims) | 3 | 0.1 |
| 0.6 | Freeze the intent | `docs/BASELINE.md` — the numbers from 0.2–0.5, dated, with the commit hash | new doc | Copy the three reports into one table | Document exists and is referenced from Stage 7 | 1 | 0.2–0.5 |

**Stage 0 exit:** we can prove the bugs exist, and any later stage can prove it fixed them. **No visual change has occurred.**

**Total:** ~13 pt.

---

## Stage 1 — Tokens, type and space (the foundation)

**Why:** every other stage consumes these values. Doing it second means the accessibility fixes in Stage 2 are one-line changes instead of one-offs.

**⚠️ Touches `tokens.css` only** — no component file, so the fingerprint change is isolated.

| ID | Task | Deliverable | Files | Steps | Acceptance criteria | Effort | Deps |
|---|---|---|---|---|---|---|---|
| 1.1 | Split action vs accent | `--color-action #1F63D6`, `--color-action-hover #1652BC`, `--color-accent #2F7BF6`; `--color-on-action #FFFFFF` | `tokens.css` | Add the four tokens in both themes; keep `--color-primary` as a deprecated alias → `--color-accent` for one release | `#FFFFFF` on `--color-action` ≥ **4.5**; `--color-action` vs `--color-bg-chrome` ≥ **4.5**; nothing in this stage consumes them yet | 1.5 | 0.2 |
| 1.2 | Retune the text ramp | `--text-1 #16233A` / `--text-2 #576171` / `--text-3 #6A7281` / `--text-4` (non-text only); dark equivalents | `tokens.css` | Replace the four `--color-text-*` values with the measured set; keep the old names mapped to the new values for one release | Contrast harness (0.2) reports ≥4.5 for text-1/2/3 on white, sidebar, canvas; dark text-1/2/3 on `#1A2740` and `#121B2C` | 2 | 0.2 |
| 1.3 | Dark surface ladder | Opaque `--surface-0..3` for dark; single `--shadow-overlay` | `tokens.css` | `#0A111D` / `#121B2C` / `#18233A` / `#1E2B45`; header/row borders at `#EDF3FF1F`; remove `#16203294` translucency | Adjacent-step luminance ratio ≥1.25; pane vs canvas ≥1.3; contrast harness includes the three pairs | 2 | 0.2 |
| 1.4 | Spacing scale | `--space-1..12` = 4/8/12/16/20/24/32/40/48/64/80/96 | `tokens.css` | Add; do not migrate consumers yet | Tokens exist and are documented in a comment block with the allowed half-step exceptions (`1px`, `2px` optical only) | 1 | — |
| 1.5 | Type scale completion | `--text-xl 22`, `--text-2xl 28`, `--leading-tight/normal/relaxed` | `tokens.css` | Add two display steps for Persuade/Read only; keep 12–17 for Operate | Documented rule in the file: "≥22 is forbidden inside `.chat`, `.sidebar`, `.details`" | 1 | — |
| 1.6 | Radius discipline | `--radius-control 10`, keep `--radius-full` for chips/icon-buttons only | `tokens.css` + comment | Add `--radius-control`; annotate `--radius-full` with its permitted uses | A one-paragraph comment lists the four legal radii and their surfaces | 1 | — |
| 1.7 | Z-index scale | `--z-base 0 / --z-sticky 10 / --z-nav 20 / --z-overlay 100 / --z-toast 200 / --z-viewer 300` | `tokens.css` | Add; migrate in Stages 3–4 | Every current z-index (4,5,8,20,50,90,100,120,180,200,230) maps to a token in the migration table | 1 | — |
| 1.8 | Focus ring pair | `--focus-ring`, `--focus-halo` | `tokens.css` | `--focus-ring: #2F7BF6` (light) / `#8CB4FF` (dark); `--focus-halo: #FFFFFF` / `#0D1524` | Ring vs its own background ≥3:1 in both themes; halo vs ring ≥3:1 | 1 | 0.2 |
| 1.9 | Deprecation map | A comment block mapping every old token → new | `tokens.css` | Enumerate the 41 colour tokens and their replacements | No token is removed in this stage; the map is complete | 1 | — |

**Stage 1 exit criteria (measurable):**
- `npm run build` green; `node scripts/verify-frontend-scope.mjs` updated fingerprint; `npm run test:contrast` **still fails** on the 12 known pairs (because consumers are not migrated yet) but **passes** for the new tokens in isolation.
- Zero visual change in the 24 baseline screenshots (token *redefinition* only where consumers already use them — see the `text-*` caveat below).
- Note: 1.2 changes what `--color-text-secondary/tertiary/quaternary` resolve to, so screenshots **will** differ in metadata colour. That is the intended, approved change; capture a before/after pair per surface and put them in `docs/evidence/`.

**Total:** ~11.5 pt.

---

## Stage 2 — Accessibility P0s (the blockers)

**Why now:** these three findings each fail WCAG 2.2 AA on the primary path, and each is a small, surgical change once the tokens exist.

| ID | Task | Deliverable | Files | Steps | Acceptance criteria | Effort | Deps |
|---|---|---|---|---|---|---|---|
| 2.1 | Fix primary button contrast (P0-01) | `.btn--primary` and `.cfg-btn--primary` use `--color-action` / `--color-on-action` | `base.css:43-45`, `config.css:13-14` | Replace `--color-bg-chrome` text with `--color-on-action`; background → `--color-action`; hover → `--color-action-hover`; disabled → `#1F63D633` + `#16233A99` | Contrast harness: primary text ≥4.5 in light **and** dark; disabled label still ≥3:1 (it must read as inert but legible) | 2 | 1.1 |
| 2.2 | Fix focus visibility (P0-02) | Two-tone ring usable on any background | `base.css:19`; add `:focus-visible` rules for `.btn--primary`, `.composer__cta`, `.toggle.is-on`, `.conversation-bot.is-active`, `.cat-pill.is-active`, `.question-option.is-chosen` | `outline: 2px solid var(--focus-ring); outline-offset: 2px; box-shadow: 0 0 0 4px var(--focus-halo)`; change `overflow: clip` → `overflow: hidden` on `.modal` and `.card` | Manual keyboard walk (0.5) shows a visible ring on every stop in both themes; ring ≥3:1 against the element it surrounds and against the page | 3 | 1.8 |
| 2.3 | Trap focus in dialogs (P0-03) | `apps/web/src/lib/useFocusTrap.ts` + adoption | new hook; `modals/Modal.tsx` ⚠️, `config/AppSettings.tsx` ⚠️, `components/ComputerViewer.tsx` | Extract the cycle from `AttachmentPreview.tsx:44-49`; support `initialFocus`, `onEscape`, `restoreFocus`; set siblings `inert`; adopt in 4 places | `audit-keyboard.mjs` (0.5) passes on all 6 dialogs; `Escape` still closes and restores focus to the opener | 5 | 0.5 |
| 2.4 | Placeholder legibility | All placeholders use text-3 | `base.css:65`, `chat.css:168`, `modals.css:50` | Swap `--color-text-quaternary` → `--color-text-tertiary` (new value) | Harness: every placeholder ≥4.5 against its input background | 1 | 1.2 |
| 2.5 | Metadata legibility | Timestamps, outcomes, hints, task meta at text-3 | `chat.css:44,119,375`, `cards.css:13,21`, `config.css:31,43,66,92,100,102,166,194`, `details.css:26,44,45`, `content.css:76` | Mechanical swap; verify hierarchy still reads (primary → secondary → tertiary) | Harness: 0 failures on the metadata list; visual diff shows no flattening (text-2 must stay visibly darker than text-3) | 3 | 1.2 |
| 2.6 | Inline links inside user bubbles | Use a light tint that passes on the action fill | `content.css:8-9` | `#D8E9FF` (3.22) → `#FFFFFF` with a permanent underline, or `#EAF2FF` (compute ≥4.5) | Harness: user-bubble link ≥4.5 | 1 | 1.1 |
| 2.7 | Toggle target size (2.5.8) | `.toggle` 32×20 → 44×26 on coarse pointers, 32×20 → 32×24 desktop | `details.css:48-55`, `config.css:329` | Raise height to 24 (still a 16 px knob, 4 px padding); add `@media (pointer: coarse)` 44×26 block | `audit-product` target sweep (0.4) reports 0 elements `<24`; the switch still looks like a switch at 1440 | 2 | 0.4 |
| 2.8 | Toast + announce channel | `useAnnounce()` + live region | new `lib/announce.tsx`; adopt in `Cards.tsx`, `DetailsPanel.tsx:70`, `ConversationHistory`, `ConversationsView` | Render `.toast` (already styled) in a portal; `role="status"`; also `aria-live` for the message ("تم النسخ", "تم الربط", "تعذر إيقاظ الحاسوب") | Every mutation that has no inline error path produces one announcement; no duplicate announcements; toast auto-dismisses at 3 s and is dismissible by keyboard | 4 | 0.1 |
| 2.9 | Streaming announcement | Assistive-tech notification on reply completion | `Transcript.tsx:127-138` (or a wrapper) | Add a `role="status"` node that receives the completed message's first 120 chars when `streaming` flips false | Screen-reader test (manual, VoiceOver or NVDA): the reply is announced once, not per token | 2 | — |
| 2.10 | Headings + document title | One `h1` per view, dynamic `document.title` | `ChatView.tsx`, `config/TasksView.tsx`, `ConversationsView.tsx`, `AccountView.tsx`; add `.sr-only` to `base.css` | Hidden `h1` with the bot/view name; `useEffect` to set title | Heading list in the a11y tree shows one level-1 per view; browser tab reads "ANU — «اسم البوت»" | 2 | — |

**Stage 2 exit criteria:**
- `npm run test:contrast` → **0 failures**.
- `audit-keyboard.mjs` → **all 6 dialogs pass**.
- `audit-product.mjs` target sweep → **0 under 24 px**.
- `npm run test:ui` still green (no layout regressions).
- Fingerprint updated; 24 screenshots refreshed.

**Total:** ~25 pt. **This is the stage that turns the product from "looks good" into "usable".**

---

## Stage 3 — Layout integrity

**Why:** the 601–773 px band is the only *broken* layout in the product, and the 1440 measure wastes 440 px per line. Both are cheap once we commit to the column math.

| ID | Task | Deliverable | Files | Steps | Acceptance criteria | Effort | Deps |
|---|---|---|---|---|---|---|---|
| 3.1 | Remove the 424 floor | `.chat` flexes to 0 | `chat.css:3` | `min-width: 424px` → `min-width: 0`; confirm bubbles still cap at 640 | No horizontal clipping at any width ≥601; `.chat` never collapses below 320 while the sidebar is 350 unless the mobile layout has engaged | 1 | 0.3 |
| 3.2 | Move the mobile breakpoint | 600 → 880 px (JS + the CSS that mirrors it) | `lib/mobileLayout.ts:5,9` | Change both `matchMedia` calls; audit every `.is-mobile-layout` rule for 880 correctness (mostly spacing) | Roster/chat split happens at 880; no rule fires in the wrong mode; `?view=mobile` unaffected | 3 | 3.1 |
| 3.3 | Details as overlay < 1200 | Panel floats instead of shrinking the column between 880 and 1200 | `details.css` (add media query), `chat.css:231` pattern reused ⚠️ `shell.css` | Reuse the mobile overlay recipe at `chat.css:231` under `@media (max-width: 1199px)`; add a scrim; keep the 320 px column ≥1200 | At 1024 with the panel open, the composer is fully visible; the panel covers the transcript as a sheet and closes on Escape | 4 | 3.2 |
| 3.4 | One measure | Transcript column, composer and cards share 720 / 480 | `chat.css:35,149`, `cards.css:2,18` | `.transcript__col { max-width: 720px }`; `.composer__area` inner `max-width: 720px`; `.card { width: min(480px, 100%) }`; `.question-card { width: min(560px, 100%) }` | At 1440, bubble right edge, composer right edge and card right edge are within 1 px of each other (RTL: left edges align to the column's inline-end) | 3 | 3.1 |
| 3.5 | Empty state position | Not pinned to the bottom of a tall column | `chat.css:35,141` | Give `.transcript__col` `justify-content: flex-end` only when there are rows; use `:has()` or a `.transcript__col--empty` modifier from `Transcript.tsx:128` | Empty chat sits in the upper third at 1440 and just above the composer at 375 | 2 | 3.4 |
| 3.6 | Safe-area insets | Composer and top bars respect notch/home bar | `chat.css:146`, `voice.css:5` pattern | `padding-bottom: max(16px, env(safe-area-inset-bottom))` on `.composer-area`; `padding-top: env(safe-area-inset-top)` on `.app` in standalone | On a 390×844 emulated notched device, the composer is fully above the home indicator | 1 | 3.2 |
| 3.7 | Re-run the clip detector | `audit-product.mjs` clipping check green | gate file | Run 0.3 at 601/700/768/900/1024/1100/1180/1440 | 0 clipped elements at every width, both with and without the details panel | 1 | 0.3 |

**Stage 3 exit criteria:** no clipping at any width from 320 to 1920; composer/card/bubble align to one measure; tablet portrait (768) fully usable; 1440 no longer has a 440 px dead island.

**Total:** ~15 pt.

---

## Stage 4 — Components

**Why:** the system is now sound; the components can be rebuilt against it. This is the largest visual change and should be reviewed screen by screen.

| ID | Task | Deliverable | Files | Steps | Acceptance criteria | Effort | Deps |
|---|---|---|---|---|---|---|---|
| 4.1 | One `<Card>` shell | `components/cards/Card.tsx` + 4 bodies migrated | new file; `cards/Cards.tsx`; `cards.css` | Slots: `icon`, `title`, `sub`, `body`, `actions`, `outcome`, `wide`; move inline styles (`Cards.tsx:32,55`) into variants | All four card types render through `Card`; no inline `style={{}}` in `Cards.tsx`; width ≥480 desktop, 100 % mobile | 5 | 1.4, 3.4 |
| 4.2 | Approval card semantics | Two-grant + deny grouping, copy from `APPROVAL_OUTCOME` | `Cards.tsx:18-25` | Rename to `السماح مرة واحدة`; order deny / once / always; outcome uses the same strings | Copy table in `DESIGN_AUDIT.md` §9 satisfied; RTL order puts denial at the reading end | 2 | 4.1 |
| 4.3 | Question card affordance | Either implement A/B/C or drop to a radio | `Cards.tsx:29-33`, `cards.css:25-35` | Preferred: `aria-keyshortcuts` + `A/B/C` handler scoped to the focused card; fallback: neutral radio | Pressing `A` on a focused card answers; screen reader announces the shortcut | 3 | 4.1 |
| 4.4 | Bot row rebuild | One row primitive, no letter-spacing, `min-height` | `shell.css:35-53`, `Sidebar.tsx:25-38,102-111` | Remove 4 letter-spacing rules; `height: 54` → `min-height` + padding; apply `aria-current` consistently to roster, pinned tile and rail | Roster shows 0 `letter-spacing`; row survives 1.5× line-height without clipping; the collapsed rail exposes the selected state to AT | 3 | 1.4, 2.5 |
| 4.5 | Reaction treatment | Emoji as content, not a chip | `Transcript.tsx:82`, `chat.css:312-318` | Render as a muted inline run `😄 ×2` on the bubble meta line, or a 28 px badge with `role="img"` and one label | No pill-shaped non-interactive control remains; one accessible name per reaction | 2 | 1.2 |
| 4.6 | Attachment tile icon | `Icon name="external_link"` | `Transcript.tsx:80`, `content.css:31` | Replace `↗`; mirror in RTL | No raw glyph used as an icon anywhere (`grep -n "↗"` → 0) | 0.5 | — |
| 4.7 | Empty conversation | Presence + 3 capability-derived starters | `Transcript.tsx:128,140-142`, `chat.css:141-143` | Derive starters from routines/connections/computer; chips fill the composer | Empty state has ≥3 actionable starters, each producing a valid composer draft; mobile position per 3.5 | 4 | 3.5 |
| 4.8 | Profile tabs | Complete ARIA tabs or convert to segmented | `DetailsPanel.tsx:84-96`, `details.css:21-23` | ids + `aria-controls` + `role="tabpanel"` + roving tabindex + arrows; replace `translateY` with a 2 px underline | Arrow keys move between the three tabs; the panel is announced; keyboard walk passes | 3 | 2.3 |
| 4.9 | Settings shell unification | One `SettingsPage`, one `SettingRow` | `config.css:87-93,208-250` ⚠️, `config/AppSettings.tsx` ⚠️ | Decide (see audit §12.4) whether bot settings becomes a page; extract `SettingRow`; delete the uppercase label rule and its override | Only one row primitive; header heights consistent; back affordance in one place | 6 | 4.1 |
| 4.10 | Theme tiles honesty | Tiles render the real tokens | `config.css:270-289` | Replace the 6 hand-picked hexes with the actual surface/text tokens via `var()` | The dark tile shows `#0D1524`/`#162032`-equivalent, not `#161616` | 1.5 | 1.3 |
| 4.11 | Sign-in as the one Persuade surface | One larger title, one moment of presence | `modals.css:125-138`, `SignIn.tsx` | `--text-2xl` title; remove the `bob` loop from the avatar (it is a decorative loop on the only screen that should be still); keep the Google + email paths | Title is 28 px and the only 28 px text in the product; no infinite animation on sign-in | 2 | 1.5 |
| 4.12 | Task row simplification | 2 wrappers instead of 4 | `config.css:148-182`, `config/TasksView.tsx` | Merge `.task-row__main` into `.task-row`; stop hiding the chip on mobile; `text-align: start` | Same visual, one flex layer; chip visible on phone | 3 | 4.9 |

**Stage 4 exit criteria:** all four cards share one shell; zero inline styles in `Cards.tsx`; roster is `letter-spacing`-free and spacing-safe; empty state has starters; tabs are a real tablist; one settings shell; no capsule on non-interactive content.

**Total:** ~34.5 pt (largest stage — split into two review rounds: 4.1–4.6, then 4.7–4.12).

---

## Stage 5 — Copy and states

**Why:** the copy is already good; this is 2 hours of discipline plus one new pattern (errors that tell you what to do).

| ID | Task | Deliverable | Files | Steps | Acceptance criteria | Effort | Deps |
|---|---|---|---|---|---|---|---|
| 5.1 | Copy pass | Every string in `DESIGN_AUDIT.md` §9 changed as proposed | `Cards.tsx`, `Transcript.tsx`, `ChatView.tsx`, `DetailsPanel.tsx`, `ConversationsView.tsx` | Apply the table; keep "اطلب من الوكيل…" as the empty-state template | A `grep` for `·` in TSX returns 0; `حدث خطأ ما` returns 0 | 2 | 4.2 |
| 5.2 | Error taxonomy | Three levels: field (inline, `aria-invalid` + `aria-describedby`), action (toast), surface (inline block + retry) | `config/ui.tsx:7-9`, `Cards.tsx:12`, `ConversationHistory.tsx:45-50` | Extend `Field` with `error`; route action errors through 2.8; keep surface errors where they are | Every failing action has a next step in the copy; `aria-invalid` has more than one producer | 3 | 2.8 |
| 5.3 | Empty/loading/error audit | Matrix of 9 surfaces × 4 states, gaps filled | `ConversationsView`, `TasksView`, `DetailsPanel`, `AccountView`, `AptSettings` | Table in the PR description; fill missing loading (skeletons or `جارٍ …`) and empty states | No surface shows a bare empty `<div>`; every async surface has a loading and an error path | 4 | 4.12 |
| 5.4 | Voice consistency | One person, one tense | all copy | Imperative second-person singular; `جارٍ` for progress; no `!`; no `عذراً` | Lint by grep: `!/عذراً/يبدو أن` → 0 outside user-generated content | 1 | 5.1 |

**Total:** ~10 pt.

---

## Stage 6 — Dark mode design pass + anti-slop sweep

**Why:** dark mode is the last thing still "derived" rather than designed, and the three remaining slop tells are cheap.

| ID | Task | Deliverable | Files | Steps | Acceptance criteria | Effort | Deps |
|---|---|---|---|---|---|---|---|
| 6.1 | Apply the dark ladder | Consumers use `--surface-0..3`, opaque | `tokens.css` + every file that hardcodes a dark value (`config.css:221,228`, `content.css:37,55`, `chat.css:336`, `config.css:274-287`) | Replace hardcoded `#162032`, `#0D1524`, `#101725`, `#1A2740` with tokens | No hex inside `[data-theme='dark']` blocks except the token file; harness: pane vs canvas ≥1.3 | 4 | 1.3 |
| 6.2 | Border normalisation | 85 half-pixel hairlines → `1px` at `--color-border-tertiary` | all CSS files | Global replace `0.5px` → `1px`; visually verify 1× and 2× | `grep -c "0\.5px"` → 0 in styles; no visual thickening at 2× (Chromium 1px is already device-pixel-snapped) | 5 | 1.3 |
| 6.3 | Radius discipline | `--radius-full` only on chips + icon buttons | `chat.css:18,26,135,249,273,315,359`, `details.css:18,22,50`, `config.css:9,15,17,22,35,45,111,167,204,242`, `modals.css:13,81` | Swap to `--radius-control` (10) except chips/icon buttons/avatars | `grep -c "radius-full"` ≤ 12 and each remaining use is a chip, icon button or avatar | 3 | 1.6 |
| 6.4 | Emoji/metric font declaration | One emoji stack, tabular numerals globally | `base.css` | `font-variant-numeric: tabular-nums` on body; emoji family declared on the reaction element | Columns of timestamps align; no local `tabular-nums` overrides left | 1 | 4.5 |
| 6.5 | Motion budget | Experience motion only in Experience surfaces | `chat.css:292`, `modals.css:7`, `base.css:96` | Delete `.bubble` unconditional animation → `.is-new` only; remove overshoot from `.modal`/`.menu` (use `--ease-out`); keep `bob`/`shimmer` for avatar/call/activity | Every remaining `cubic-bezier(...,1.56,...)` is on an Experience surface; opening a 40-row conversation does not animate 40 bubbles | 2 | 4.7 |
| 6.6 | Dead code removal | `interactions.css` deleted or filled; `.share-btn`, duplicate rules, unused tokens removed | `interactions.css`, `chat.css:25-30`, `config.css:220` duplicate, `cards.css` | Coverage pass; delete | No stylesheet under 200 bytes; no duplicate selector blocks | 2 | 6.2 |

**Total:** ~17 pt.

---

## Stage 7 — Verification and handoff

| ID | Task | Acceptance criteria | Effort |
|---|---|---|---|
| 7.1 | Full gate run | `npm run typecheck && npm test && npm run build && npm run test:e2e && npm run test:web-api && CHROME_BIN=/usr/bin/chromium npm run test:ui && node --import tsx scripts/verify-frontend-scope.mjs && node apps/web/scripts/audit-product.mjs` all green, in that order, on Node 24 | 2 |
| 7.2 | Contrast gate | `npm run test:contrast` → 0 failures | 0.5 |
| 7.3 | Keyboard gate | `audit-keyboard.mjs` → 6/6 | 0.5 |
| 7.4 | After-set screenshots | The same 24 baseline shots, same viewports/themes, diffed against `docs/evidence/baseline/` | 2 |
| 7.5 | `docs/BASELINE.md` update | Before/after table with the measured numbers (contrast, clipped widths, target sizes) | 1 |
| 7.6 | Fingerprint | `apps/web/src/styles` SHA-256 updated in the same commit as the last CSS change | 0.2 |
| 7.7 | Handoff note | What changed, what was deliberately not changed, which audit IDs closed | 1 |

**Total:** ~7 pt.

---

## Aggregate

| Stage | Points | Sessions | Risk | Can be approved alone? |
|---|---|---|---|---|
| 0 Measure & guard | 13 | 2.5 | none (no product change) | yes |
| 1 Tokens & type | 11.5 | 2.5 | low (global colour shift) | yes |
| 2 Accessibility P0 | 25 | 5 | low | yes — highest value per hour |
| 3 Layout integrity | 15 | 3 | medium (breakpoint change) | yes |
| 4 Components | 34.5 | 7 | medium-high (largest visual diff) | split 4.1–4.6 / 4.7–4.12 |
| 5 Copy & states | 10 | 2 | low | yes |
| 6 Dark + anti-slop | 17 | 3.5 | low | yes |
| 7 Verification | 7 | 1.5 | none | terminal |
| **Total** | **133** | **~27** | | |

**Recommended approval order if the user wants the biggest visible improvement per session:** `0 → 2 (with the token subset from 1.1/1.2/1.8) → 1 (rest) → 3 → 4.1–4.7 → 7`. That gets the product from "looks designed, fails a11y" to "looks designed, works" in ~4 sessions.

---

## Finding → task traceability

| Finding | Severity | Closed by |
|---|---|---|
| P0-01 primary contrast | P0 | 1.1, 2.1 |
| P0-02 focus invisible | P0 | 1.8, 2.2 |
| P0-03 dialog focus escape | P0 | 2.3 |
| P1-01 dark surface 1.06:1 | P1 | 1.3, 6.1 |
| P1-02 muted text ramp | P1 | 1.2, 2.4, 2.5, 2.6 |
| P1-03 clip 601–773 / measure | P1 | 3.1–3.7 |
| P1-04 Arabic letter-spacing | P1 | 4.4 |
| P1-05 four button systems | P1 | 1.4, 4.1, 4.9 |
| P1-06 card widths | P1 | 3.4, 4.1 |
| P1-07 empty conversation | P1 | 3.5, 4.7 |
| P1-08 tabs without panels | P1 | 4.8 |
| P1-09 emoji reactions | P1 | 4.5 |
| P1-10 `↗` glyph | P1 | 4.6 |
| P1-11 touch targets + gate blind spot | P1 | 0.4, 2.7 |
| P1-12 hairlines / hex / dead css | P1 | 6.2, 6.3, 6.6 |
| P2-01 no spacing scale | P2 | 1.4, 6.2 |
| P2-02 type scale leaks | P2 | 1.5, 6.2 |
| P2-03 `text-align: left` | P2 | 4.4, 4.12 |
| P2-04 fixed heights / 1.4.12 | P2 | 4.4 |
| P2-05 three icon systems | P2 | 6.2 (partial), 4.6 |
| P2-06 middle-dot strings | P2 | 5.1 |
| P2-07 three settings shells | P2 | 4.9 |
| P2-08 toast unused | P2 | 2.8 |
| P2-09 no headings | P2 | 2.10 |
| P2-10 streaming silent | P2 | 2.9 |
| P2-11 `aria-current` | P2 | 4.4 |
| P2-12 fake keycaps | P2 | 4.3 |
| P2-13 approval copy | P2 | 4.2 |
| P2-14 capsule everywhere | P2 | 1.6, 6.3 |
| P3-01 dead rules | P3 | 6.6 |
| P3-02 duplicate declarations | P3 | 6.6 |
| P3-03 bubble animation replay | P3 | 6.5 |
| P3-04 numeric alignment | P3 | 6.4 |
| P3-05 outcome colour | P3 | 4.1 |
| P3-06 search outside click | P3 | 4.4 |
| P3-07 `aria-invalid` producer | P3 | 5.2 |

**Coverage:** 36/36 findings mapped. No finding is left without a task, and no task exists without a finding (except the four guard scripts in Stage 0, which exist to keep them closed).

---

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| The `#2F7BF6` change is rejected (decision D1) | medium | P0-01 stays open | Fallback in audit §12.2: primary buttons become ink-filled; zero change to the brand blue |
| Breakpoint 600→880 breaks a rule that assumed 600 | medium | visual regressions on tablet | 3.2 explicitly audits every `.is-mobile-layout` rule; capture 768 before/after |
| `config.css` / `shell.css` / `Modal.tsx` are untracked user work | **high** | merge conflict / lost work | Stages 2.3, 4.4, 4.9 are marked ⚠️; ask the user to commit or explicitly hand those files over before touching them |
| Fingerprint update forgotten | high | G5 fails after an otherwise good change | Each stage's acceptance list includes it; last step of every PR |
| Dark mode pass changes contrast in unexpected pairs | medium | new failures | Harness runs on both themes from Stage 0 onward |
| Scope creep into "redesign" | medium | violates `AGENTS.md` | Every task traces to a finding ID; anything without one is out of scope by definition |

---

## What is explicitly **not** in this plan

- Changing the five `REDESIGN_PLAN.md` decisions (canvas, blue, typeface, Cue/Grok split, eye language).
- Rebuilding the Frostlings (90 SVGs) — the avatar system passes its own gates and is a strength.
- Touching the server, the agent engine, DSH, or any API contract.
- Adding a component library, Tailwind, CSS-in-JS, or any dependency.
- Rewriting `AppSettings`, `SearchModal`, `store.ts` — user-owned.
- Making DSH default, or claiming any capability the product does not have.

---

*Next: `COMPONENT_FIXES.md` gives the concrete before/after for each component with code and all five states; `SKILL_WORKFLOW_NOTES.md` records the method and the exact impeccable commands to run for the next iteration.*
