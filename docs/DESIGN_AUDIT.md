# ANU — Design Audit

**Repository:** `/home/ai/t3project/anu-ai` (`https://github.com/utopianumber39ray-spec/anu-ai.git`)
**Commit audited:** `6fa473d fix(web): separate attachments and refine goals`
**Date:** 2026-11-23
**Auditor method:** read-only static audit of `apps/web/src` (CSS + TSX), the project's own acceptance gates (`GATES.md`, `PLAN.md`, `HANDOFF.md`), and the existing `REDESIGN_PLAN.md`. No files were modified, no packages installed, no build or browser session was run.
**Language of this report:** English, with Arabic UI strings quoted verbatim, because the findings are for the developer/designer, not for end users.

---

## 0. How to read this audit

### 0.1 What was actually inspected

| Layer | Files | Coverage |
|---|---|---|
| Tokens & base | `apps/web/src/styles/tokens.css` (178 L), `base.css` (129 L) | full |
| Layout | `shell.css` (80 L), `chat.css` (403 L), `details.css` (76 L) | full |
| Surfaces | `config.css` (329 L), `modals.css` (167 L), `content.css` (119 L), `cards.css` (53 L) | full |
| Niche | `viewer.css` (31 L), `voice.css` (68 L), `avatar.css` (77 L), `interactions.css` (1 byte) | full |
| Shell & nav | `App.tsx`, `Sidebar.tsx`, `ChatView.tsx`, `Transcript.tsx`, `Composer.tsx`, `DetailsPanel.tsx`, `AccountView.tsx`, `ConversationsView.tsx`, `ConversationHistory.tsx`, `SignIn.tsx`, `Icon.tsx` | full |
| Components | `cards/Cards.tsx`, `modals/Modal.tsx`, `modals/CreateBotModal.tsx`, `modals/SearchModal.tsx`, `config/{AppSettings,BotSettingsModal,TasksView,ConfigLayer,ui,glyphs}.tsx`, `MessageReferences.tsx`, `Markdown.tsx`, `AttachmentPreview.tsx`, `ComputerViewer.tsx`, `ActivityLine.tsx`, `avatar/BotAvatar.tsx` | full |
| Entry | `apps/web/index.html` | full |
| Governance | `AGENTS.md`, `GATES.md`, `PLAN.md`, `HANDOFF.md`, `REDESIGN_PLAN.md`, `package.json` scripts, `apps/web/scripts/audit-product.mjs` | full |

### 0.2 What was **not** inspected / verified

- **No runtime rendering.** Every claim about visual output is derived from CSS cascade + JSX structure, not from a screenshot.
- **No contrast tool run in a browser.** Contrast ratios below were **computed programmatically** from the literal token values (alpha composited the way CSS `rgba()` composites, i.e. `fg·α + bg·(1−α)`, WCAG 2.x relative-luminance formula). They are reproducible, but a real-browser check with antialiasing/subpixel differences may shift ±0.05.
- **No accessibility tree dump.** ARIA judgements are from source only.
- **RTL behaviour not observed** — only reasoned from `direction` declarations.

### 0.3 Contrast methodology (reproducible)

Alpha tokens are stored as 8-digit hex (`#16233AAD` = `#16233A` at 67 %). For text on a surface the effective colour was composited over the actual surface (`#FFFFFF`, `#EAF3FF`, `#DCEBFF`, `#0D1524`, `#1A2740`). Where a filled surface is itself translucent (dark `--color-bg-pane: #16203294`) it was composited over the dark canvas `#0D1524` first — that is the value a user actually sees.

**Headline measurements** (all ratios, WCAG AA normal text = 4.5, large text = 3.0, UI component boundary = 3.0):

| Pair | Ratio | Verdict |
|---|---|---|
| `--color-text-primary` `#16233A` on `#FFFFFF` | **15.72** | pass |
| `--color-text-secondary` (67 %) on `#FFFFFF` | **5.46** | pass |
| `--color-text-tertiary` (56 %) on `#FFFFFF` | **3.77** | **fail** |
| `--color-text-quaternary` (40 %) on `#FFFFFF` | **2.42** | **fail** |
| `--color-text-tertiary` (56 %) on sidebar `#EAF3FF` | **3.66** | **fail** |
| `--color-text-quaternary` (40 %) on canvas `#DCEBFF` | **2.33** | **fail** |
| `--color-on-primary` `#FFFFFF` on `#2F7BF6` | **3.97** | **fail** |
| `.btn--primary` text `#DCEBFF` on `#2F7BF6` | **3.29** | **fail** |
| `.inline-reference` `#245FC5` on agent bubble | 5.97 | pass |
| `.inline-reference` in **user** bubble `#D8E9FF` on `#2F7BF6` | **3.22** | **fail** |
| white on `--color-warn` `#DA830E` (sidebar Tasks count) | **2.90** | **fail** |
| white on `--color-success` `#14C16F` | **2.36** | **fail** |
| `--color-ink` `#0B1526` on `#2F7BF6` | 4.60 | pass |
| dark `--color-bg-pane` `#16203294` over `#0D1524` vs canvas | **1.06** | **fail (surface separation)** |
| dark `--color-text-quaternary` (38 %) on `#162032` | **3.28** | **fail** |
| dark `--color-text-tertiary` (54 %) on `#1A2740` | 4.47 | borderline fail |
| dark `--color-text-secondary` (66 %) on `#1A2740` | 6.18 | pass |

Proposed replacements (see `IMPROVEMENT_ROADMAP.md` §Stage 1):

| Token | Now | Proposed | Why |
|---|---|---|---|
| `--color-primary` (filled) | `#2F7BF6` (3.97 w/ white) | `#1F63D6` (**5.51** w/ white, 4.55 vs canvas) | keeps hue family, passes AA |
| `--color-primary-hover` | `#1F63D6` | `#1652BC` (**7.08** w/ white) | hover must not reduce contrast |
| brand accent (rings, icons, chart) | — | `#2F7BF6` retained | 3.29 vs canvas is fine for non-text 3:1 |
| `--color-text-tertiary` | α .56 | **α .64** (`#6A7281`, **4.84** on white / 4.61 on sidebar) | AA for 12–13 px metadata |
| `--color-text-quaternary` | α .40 | **α .67** when used for text; α .40 only for rules/dividers | placeholders must read |

---

## 1. Executive summary

**Verdict:** the product has a *real* design system now — Cue-style canvas, one action blue, IBM Plex Sans Arabic, one motion curve — and it reads as a considered consumer app rather than a template. It is not yet *shippable at the bar it aims for*, because three foundational things are broken and they are broken in ways that a screenshot review does not catch:

1. **Its own primary button fails AA** — and it fails twice: the text colour is the *canvas* token (`3.29:1`) and even the "correct" `--color-on-primary` only reaches `3.97:1`. The action blue is a brand colour being used as a button fill.
2. **Its focus ring disappears exactly where focus matters** — the ring is `--color-border-focus` = `#2F7BF6`, and it is drawn on `#2F7BF6` primary buttons, the blue composer CTA, and the "on" toggle. 1:1 contrast = invisible. That is WCAG 2.2 SC 2.4.11 (AA).
3. **Dialogs do not hold focus.** `Modal.tsx` explicitly says "trapped loosely" and does not trap at all; `AppSettings` and `ComputerViewer` likewise. Meanwhile `AttachmentPreview` *does* trap correctly — so the codebase already knows how, and one surface is right while six are wrong.

Beyond those, the two systemic issues are **the muted-text ramp** (a 5-step ramp where steps 3–5 cannot be read on any surface) and **layout integrity between 601 px and 773 px**, where the fixed `350px` sidebar plus the fixed `min-width: 424px` chat column exceed the viewport and `.app { overflow: hidden }` silently clips the conversation instead of scrolling. The project's own responsive gate (`audit-product.mjs:181-186`) cannot see this because it measures `documentElement.scrollWidth` while `.app` is `overflow: hidden`.

**Scorecard**

| Dimension | Score /20 | Basis |
|---|---|---|
| Visual craft & identity | 15 | coherent Cue surface, real typeface, disciplined palette; loses points for 0.5 px hairlines, pill-everything, flat type scale |
| Layout & composition | 11 | strong 3-column intent, but three fixed widths fight the viewport; 440 px of dead measure at 1440 |
| Design system integrity | 10 | tokens exist and are used ~80 %; 109 hardcoded hex, no spacing scale, four button systems |
| Component quality | 13 | cards/composer/preview are genuinely good; cards inconsistent in width, reactions are decorative glyphs |
| Accessibility (WCAG 2.2 AA) | 8 | contrast fails, focus ring fails, no dialog trap, no headings, tabs without panels |
| Responsiveness | 10 | 390/1440 fine per the gate; 601–773 broken; mobile targets below the project's own 44 px rule |
| UI copy (Arabic) | 14 | human, specific, non-corporate; loses points on "سماح", generic error fallbacks, middle-dot metadata |
| Anti-AI-slop | 16 | no cream/serif/neon/gradient-text tells; residual: emoji as icon, `↗` glyph, middle-dot strings, uniform pill kit |
| **Total** | **97 / 160** | **"promising, blocked by foundations"** |

### Top 5 findings (what to fix first)

1. **P0-01** — every filled primary button fails contrast (3.29:1 / 3.97:1). One token change.
2. **P0-02** — focus indicator is invisible on blue surfaces (1:1). One token + 3 selector changes.
3. **P0-03** — dialogs leak focus to the page behind (6 surfaces). One shared hook.
4. **P1-01** — dark mode surfaces are separated by 1.06:1; the pane is functionally the same colour as the canvas.
5. **P1-03** — 601–773 px viewport band clips the chat column; the gate cannot see it.

---

## 2. Project & screen map

### 2.1 Stack facts that constrain the design work

- React 18 + Vite + Zustand; **plain CSS**, no Tailwind, no CSS-in-JS. All styling is `apps/web/src/styles/*.css` imported per component.
- RTL document (`index.html:2` `lang="ar" dir="rtl"`), but the **app shell is deliberately LTR** (`.app { direction: ltr }`, `shell.css:2`) with RTL re-applied to the columns (`shell.css:3`). This is documented as intentional in `HANDOFF.md` §2 — *do not "fix" it.*
- One self-hosted family, 4 weights, Arabic + Latin subsets split by `unicode-range` (`tokens.css:1-41`). No display/heading face.
- Theme via `:root[data-theme='dark']` (`tokens.css:129`), resolved in `configStore.ts:42`; three modes (`system/light/dark`) in `AppSettings.tsx:73-75`.
- Mobile layout is a **JS breakpoint at 600 px** (`lib/mobileLayout.ts`), not CSS-only — so layout rules under `.app.is-mobile-layout` and CSS media queries can disagree.
- `?view=mobile` forces a 390×844 phone frame on desktop (`mobilePreview`, `mobileLayout.ts:3`); several `body:has(.app.is-mobile-preview)` rules re-frame modals into that frame (`chat.css:286-290`, `config.css:319`, `content.css:80+118`, `modals.css`, `viewer.css:28`).

### 2.2 Surface inventory

| # | Surface | Entry | Component | Primary mode | Key files |
|---|---|---|---|---|---|
| S1 | Bot roster / sidebar | always | `Sidebar` | Operate | `Sidebar.tsx`, `shell.css` |
| S2 | Conversation | `selectBot` | `ChatView` → `Transcript` + `Composer` | Operate | `ChatView.tsx`, `chat.css` |
| S3 | Bot profile / details | chat pill, `⇧⌘,` | `DetailsPanel` | Operate | `DetailsPanel.tsx`, `details.css` |
| S4 | Tasks & routines | bell icon | `TasksView` | Operate | `config/TasksView.tsx`, `config.css:171-206` |
| S5 | Conversations index | account → المحادثات | `ConversationsView` | Operate/Read | `ConversationsView.tsx` |
| S6 | Account | avatar | `AccountView` | Operate | `AccountView.tsx`, `chat.css:254-271` |
| S7 | App settings | `⌘,` | `AppSettings` | Operate | `config/AppSettings.tsx`, `config.css:208-329` |
| S8 | Bot settings | pencil on avatar | `BotSettingsModal` | Operate | `config/BotSettingsModal.tsx`, `config.css:49-129` |
| S9 | Create bot | `+` | `CreateBotModal` | Operate | `modals/CreateBotModal.tsx`, `modals.css:17-42` |
| S10 | App connections | account → الإضافات | `ConnectAppsModal` | Operate | `modals.css:61-107` |
| S11 | Search (inline) | `⌘K` / icon | sidebar inline search | Operate | `Sidebar.tsx:93-97`, `chat.css:237-249` |
| S12 | Command palette | `SearchModal` (legacy path) | `modals/SearchModal.tsx` | Operate | `modals.css:44-59` |
| S13 | Attachment preview | click any file | `AttachmentPreview` | Read | `AttachmentPreview.tsx`, `content.css:34-118` |
| S14 | Computer viewer | computer card | `ComputerViewer` | Experience | `ComputerViewer.tsx`, `viewer.css` |
| S15 | Voice call | composer mic / call | `voice/*` | Experience | `voice.css` |
| S16 | Sign in | unauthenticated | `SignIn` | **Persuade** | `SignIn.tsx`, `modals.css:125-138` |
| S17 | Agent activity line | while running | `ActivityLine` | Operate | `ActivityLine.tsx`, `chat.css:116-129` |
| S18 | Structured cards | in transcript | `cards/Cards.tsx` | Operate | `cards.css` |

*(S12 is reachable only from code paths; the live search is inline S11 — worth reconciling so one of the two is deleted. See P2-07.)*

### 2.3 Transcript item taxonomy (what the design system must style)

From `Transcript.tsx:19-41`: `divider`, `group` (message run, 5-min grouping), `row`. Rows resolve to `event`, `notice`, `card` (4 types), `message`. Attachment rendering splits into `bubble` + `bubble__attachment-stack` (`Transcript.tsx:78-81`), images in `bubble__media-grid`, video/other as tiles. Reactions live **outside** the bubble (`chat.css:312`, `Transcript.tsx:82`) — a good decision, visually.

---

## 3. Proposed MODE per surface (impeccable vocabulary)

Impeccable asks one question before any craft: *what is this surface for?* Mode determines density, motion budget, copy voice, and what "done" means.

| Surface | Proposed MODE | Why | What changes if accepted |
|---|---|---|---|
| S2 Conversation | **Operate** | it is a tool used repeatedly, under latency, with a live agent | density over drama; no hero; motion only for state; copy = verbs |
| S1 Roster, S3 Details, S4 Tasks, S5 Conversations, S6 Account, S7/S8/S9/S10 settings | **Operate** | same job: scan → act | one row grammar, one control grammar |
| S13 Attachment preview | **Read** | the user is reading a document, not configuring | measure/line-height over density; chrome recedes; no pill language |
| S14 Computer viewer, S15 Voice call | **Experience** | the agent's body/screen *is* the content | motion budget is justified here; everything else should be quieter |
| S16 Sign in | **Persuade** | one decision, one action, first impression | allowed one moment of presence (the avatar); no feature grid |
| S17 Activity line | **Operate** (status) | must never steal attention | shimmer is the only sanctioned ambient motion |
| `docs/*.md`, `README`, this audit | **Read** | documents | long measure, real hierarchy, no product chrome |

**Consequence of the mapping:** ANU is ~90 % Operate. That means the *system* should be optimised for repeated, keyboard-driven, low-attention use — which is precisely why the P0 focus/contrast failures are so damaging, and why the Experience budget (avatar float, shimmer, `bob`, `pop`, `composer-send` spring) should be concentrated in S14/S15/S17 and removed everywhere else. Today `pop`, `rise`, `bob`, `message-in`, `composer-send` and four `cubic-bezier(0.34, 1.56, 0.64, 1)` overshoots are spread across menus, cards, prompts and composer attachments (`base.css:96`, `chat.css:212,322,362`, `modals.css:7`) — that is Operate surfaces borrowing Experience motion.

---

## 4. Strengths (keep these; they are the reason the redesign worked)

1. **One action colour with real semantics.** `--color-primary` is used for action, `--color-danger/warn/success` for state, `--color-computer` violet reserved for the computer (`tokens.css:58,97-99,125`). No random green bubbles, no decorative orange. This is the single biggest improvement over the pre-redesign state and it is enforced almost everywhere.
2. **Typography is actually shipped, not declared.** Self-hosted IBM Plex Sans Arabic with Arabic/Latin `unicode-range` split and `font-display: swap` (`tokens.css:1-41`) — no CDN, no FOUT flash of a Latin fallback for Arabic.
3. **Reduced motion is honoured system-wide**, not per-component: a global kill switch (`base.css:127-129`) plus targeted blocks in `avatar.css:69-77`, `chat.css:400-403`, `content.css:115-117`, `voice.css:45`. Most products have zero of these.
4. **The composer is the most accessible component in the app.** `aria-label` on the textarea, `aria-expanded` on the attach button, `role="listbox"`/`role="option"` for `/goal @`, `role="combobox"` + `aria-autocomplete` + `aria-controls` when mentions are open (`Composer.tsx:158-192`), IME-safe Enter (`!e.nativeEvent.isComposing`, `Composer.tsx:191`), `dir="auto"` on the input. This is above the industry average for chat composers.
5. **`AttachmentPreview` is the reference dialog** and should be the template for all others: `role="dialog" aria-modal="true"`, Escape, **real** Tab cycle limited to the panel (`AttachmentPreview.tsx:44-49`), focus restored on unmount (`:38-40`), explicit loading / error / unsupported states (`:89-96`).
6. **List surfaces have honest states.** `ConversationHistory` and `ConversationsView` implement loading → empty → error → retry (`ConversationHistory.tsx:45-50`, `ConversationsView.tsx:70-72`) with `aria-busy` and `role="alert"`. Many production apps ship only the happy path.
7. **Physical direction is deliberate.** `.app` LTR + columns RTL, `dir="auto"` on every user-content run (`Transcript.tsx:73,75,80`, `Cards.tsx:55`, `Composer.tsx:183`), `inset-inline-*` used for logical edges in most places. Mixed Arabic/Latin text is handled better than most RTL apps.
8. **The agent has a body.** `agentExpression.ts` maps `LiveState` → expression stage → Frostling face with a 220 ms crossfade, and the activity line names the real tool/query instead of a fake "thinking…" carousel (`ActivityLine.tsx:15-21`, `PLAN.md` §3). That is genuine product presence, not decoration.
9. **Copy is human in the important places.** "اطلب من الوكيل في المحادثة جدولة مهمة، وستظهر هنا." (`DetailsPanel.tsx:92`) explains the model instead of saying "No data". "لا توجد بوتات تطابق / جرّب اسماً آخر" (`Sidebar.tsx:115`) is a next step, not an apology.

---

## 5. Findings

Severity key — **P0** blocks a core task or fails WCAG 2.2 AA on essential content; **P1** significant quality/accessibility defect with a workaround; **P2** systemic drift or inconsistency; **P3** polish.

Each finding: description → evidence → user impact → recommendation → effort.

---

### P0-01 — Every filled primary button fails AA contrast, twice

**Description.** `--color-primary` `#2F7BF6` is a *brand/accent* colour, not a button-fill colour: white on it is **3.97:1**. On top of that, `.btn--primary` sets its text to `var(--color-bg-chrome)` (`#DCEBFF`), i.e. the page canvas, giving **3.29:1**. Both are below 4.5:1 for 14 px/500 text. Because `--color-on-primary` is correct only in dark mode (`#0B1526` on `#5B96FF` = 6.31), the bug is *light-mode exclusive* and therefore easy to miss in a dark-mode screenshot review.

**Evidence.**
- `apps/web/src/styles/base.css:43` — `.btn--primary { background: var(--color-primary); color: var(--color-bg-chrome); }`
- `apps/web/src/styles/tokens.css:58` — `--color-primary: #2F7BF6;`
- `apps/web/src/styles/tokens.css:113` — `--color-on-primary: #FFFFFF;` (3.97:1, still failing)
- `apps/web/src/styles/tokens.css:167` — dark override `--color-on-primary: #0B1526;` (passes)
- Consumers on real tasks: `cards/Cards.tsx:24` ("سماح"), `Cards.tsx:45` ("ربط"), `Cards.tsx:55` ("إرسال"), `ConversationsView.tsx:81` ("محادثة جديدة")
- Correct-by-accident counterpart: `config.css:13` `.cfg-btn--primary` uses `--color-on-primary` → 3.97:1 (better, still failing). Two systems, two different wrong answers.

**User impact.** Low-vision users cannot read the label of the most consequential buttons in the product (approve an action, send a draft, connect an account). At 14 px/500 the required ratio is 4.5:1; 3.29 is roughly *half* the required contrast. It also means the disabled state (`base.css:45`, text `--color-text-quaternary` on `--color-bg-primary-disabled`) is indistinguishable from the enabled state in low-contrast conditions, which removes the affordance that prevents double-submits.

**Recommendation.**
1. Split the token: keep `--color-primary: #2F7BF6` as *accent* (focus rings, links, icons, charts, selected states) and add `--color-action: #1F63D6` (**5.51:1** with white) for filled buttons; `--color-action-hover: #1652BC` (**7.08:1**).
2. Point `.btn--primary` at `--color-action` / `--color-on-primary` (remove `--color-bg-chrome` entirely — no text should ever be a *background* token).
3. Re-derive disabled as `background: #1F63D633; color: #16233A99` so it still reads (≥3:1) while being visibly inert.
4. Add a contrast assertion to the gate (see Roadmap S0.3) so this cannot regress.

**Effort:** ~1 h (2 token lines + 3 selectors) + gate work.

---

### P0-02 — The focus indicator is invisible on every blue surface

**Description.** There is exactly one focus treatment: `outline: 2px solid var(--color-border-focus); outline-offset: 1px` (`base.css:19`), and `--color-border-focus` equals `--color-primary` in both themes (`tokens.css:94`, `:149`). On any element whose background is the action colour — primary buttons, the composer send button, the "on" toggle, the chosen question option, the active conversation chip — the ring is drawn in the same colour as the surface beneath it: **1:1**. WCAG 2.2 SC 2.4.11 (Focus Appearance, AA) requires the indicator to have ≥3:1 against adjacent colours.

**Evidence.**
- `apps/web/src/styles/base.css:19` — single global rule.
- `apps/web/src/styles/chat.css:169-171` — `.composer__cta` background `var(--bot-action, var(--color-primary))`.
- `apps/web/src/styles/details.css:54` — `.toggle.is-on { background: var(--bot-action, var(--color-primary)) }`.
- `apps/web/src/styles/cards.css:35` — `.question-option.is-chosen .question-option__key` filled with `--bot-action`.
- `apps/web/src/styles/chat.css:274` — `.conversation-bot.is-active` filled with `--color-primary`.
- `apps/web/src/styles/modals.css:83` — `.cat-pill.is-active` filled with `--color-primary`.
- Also clipped in practice: `outline-offset: 1px` inside `overflow: clip/hidden` containers — `.card { overflow: clip }` (`cards.css:4`), `.modal { overflow: clip }` (`modals.css:5`), `.sidebar__scroll { overflow-x: hidden }` (`shell.css:16`) — so a focused child of a card can lose 1–2 px of its ring at the card edge.

**User impact.** Keyboard-only users lose the cursor on the primary action while tabbing through a card, in the composer, and in settings. This is the single most common "invisible keyboard trap" complaint, and it is invisible to mouse users and to screenshot gates.

**Recommendation.**
1. Introduce a *two-tone* focus ring that works on any background: `outline: 2px solid var(--color-focus-ring); outline-offset: 2px;` **plus** `box-shadow: 0 0 0 4px var(--color-focus-halo)` where halo is `#FFFFFF` (light) / `#0D1524` (dark). The halo guarantees separation on blue *and* on white.
2. Alternatively, on filled/action elements only, invert: `outline-color: var(--color-on-primary)` + 1 px dark inner ring.
3. Use `:focus-visible` (already global) but add a `:focus-visible` variant for `.btn--primary`, `.composer__cta`, `.toggle.is-on`, `.conversation-bot.is-active`, `.cat-pill.is-active`, `.question-option`.
4. Raise `outline-offset` to **2 px** and remove `overflow: clip` from `.modal`/`.card` in favour of `overflow: hidden` + inner radius (visual result identical, ring no longer clipped).
5. Document the ring as a *token pair*, not a colour.

**Effort:** ~2 h + a keyboard pass on 6 surfaces.

---

### P0-03 — Dialogs do not contain focus; only the attachment preview does

**Description.** `Modal.tsx` sets initial focus and restores it on close — nothing more. Its own comment admits it: *"Focus is trapped loosely (restored on close)."* There is no keydown handler for `Tab`, so tabbing past the last control moves focus into the page behind the scrim, where it is invisible. `AppSettings` (a full-screen `role="dialog"`), `BotSettingsModal` (built on `Modal`), `CreateBotModal`, `SearchModal`, `ConnectAppsModal` and `ComputerViewer` all inherit this. `AttachmentPreview` is the lone correct implementation.

**Evidence.**
- `apps/web/src/components/modals/Modal.tsx:4` — comment.
- `apps/web/src/components/modals/Modal.tsx:7-16` — handler only listens for `Escape`; focus set once via `setTimeout`.
- `apps/web/src/components/config/AppSettings.tsx:53` — `role="dialog" aria-modal="true"` on a full-screen container with no trap.
- `apps/web/src/components/ComputerViewer.tsx:22-25` — Escape only.
- `apps/web/src/components/AttachmentPreview.tsx:44-49` — **the pattern to copy**: query all focusables, wrap `Tab`/`Shift+Tab`.
- Consequence visible in the audit script itself: it closes dialogs by pressing `Escape` (`audit-product.mjs`), never by tabbing, so the gate has never exercised this.

**User impact.** A keyboard or screen-reader user who tabs three times inside "إعدادات البوت" is suddenly interacting with the roster behind the overlay. Because `aria-modal="true"` tells assistive tech the rest is inert, the experience becomes contradictory: the screen reader announces the dialog but the caret is elsewhere. This is WCAG 2.4.3 (Focus Order) and an ARIA Authoring Practices violation for `dialog`.

**Recommendation.**
1. Extract `useFocusTrap(ref, { onEscape })` from `AttachmentPreview.tsx:41-52` into `apps/web/src/lib/useFocusTrap.ts`.
2. Use it in `Modal`, `AppSettings`, `ComputerViewer`, `SearchModal`; delete the ad-hoc `setTimeout` focus logic in `Modal.tsx:11-14` (replace with `useLayoutEffect`).
3. On mount, mark siblings `inert` (or `aria-hidden`) — React 18 supports the `inert` attribute directly.
4. Add a gate step: open each dialog, press `Tab` `n+1` times, assert `document.activeElement` is still inside the dialog.

**Effort:** ~3 h + gate step.

---

### P1-01 — Dark mode has no surface separation (1.06:1)

**Description.** In dark theme the pane is `#16203294` — i.e. `#162032` at 58 % — over canvas `#0D1524`. The composited pane is `#121B2C`, which is **1.06:1** against the canvas. Cards, modals, menus, composer and bubbles therefore do not read as surfaces at all; they are separated only by a `0.5px` ring at `#EDF3FF14` (1.22:1 against the pane). The comment in `tokens.css:128` says *"Flat: no shadows"*, which is a valid choice, but flat still requires **value** separation. The light theme does this correctly (`#FFFFFF` on `#DCEBFF` = 1.28 with a real `--shadow-card`); dark does not.

**Evidence.**
- `apps/web/src/styles/tokens.css:130` — `--color-bg-chrome: #0D1524`
- `apps/web/src/styles/tokens.css:132` — `--color-bg-pane: #16203294` (translucent!)
- `apps/web/src/styles/tokens.css:157` — `--shadow-card: #EDF3FF14 0 0 0 0.5px` (a hairline, not elevation)
- `apps/web/src/styles/tokens.css:162` — `--color-bg-elevated: #1A2740` (opaque; a *different* value from the pane, used inconsistently)
- Composite result: pane `#121B2C` vs canvas `#0D1524` = 1.06:1.

**User impact.** In dark mode the user cannot tell where the composer ends and the transcript begins, or which of the three stacked surfaces (canvas / card / popover) they are looking at. Low-contrast-mode users and anyone on an OLED phone in daylight lose the boundaries entirely. It also makes the light→dark switch feel like a different product, which undercuts the "one system" gain.

**Recommendation.** Design the dark ramp as a *deliberate* 4-step value ladder rather than an alpha trick: canvas `#0A111D` → pane `#121B2C` (opaque, ~1.35:1) → raised `#18233A` → overlay `#1E2B45`, with a `#EDF3FF1F` (≈1.5:1) border and a *single* soft shadow (`0 12px 32px #00000059`) for overlays only. Remove translucency from `--color-bg-pane` (it forces every nested surface to recompute against an unknown backdrop). Keep the rule "no shadow on rows, one shadow on floating layers".

**Effort:** ~2 h tokens + visual pass on 8 screens.

---

### P1-02 — The muted-text ramp cannot reach AA at 12–13 px

**Description.** The ramp is primary → secondary (67 %) → tertiary (56 %) → quaternary (40 %). Only the first two pass. Tertiary = **3.77:1** on white and **3.66:1** on the sidebar; quaternary = **2.42:1** on white / **2.33:1** on canvas. Those two steps are then used for *information the user needs*, not decoration.

**Evidence (each is 12–13 px normal weight unless noted).**
- `base.css:65` — placeholder `--color-text-quaternary` (2.42)
- `chat.css:168` — composer placeholder `--color-text-quaternary` (2.42)
- `modals.css:50` — 22 px search placeholder `--color-text-quaternary` (2.42; large-text threshold 3.0, still fails)
- `cards.css:13` — card outcome ("سُمح مرة واحدة", "أُرسلت") `--color-text-tertiary` (3.77)
- `cards.css:21` — question hint ("اختر خياراً أو أجب بكلماتك") tertiary
- `cards.css:33` — resolved options `--color-text-quaternary` (2.42) — deliberately de-emphasised, but the *answer text* is content
- `chat.css:44-47` — message timestamp tertiary
- `chat.css:106-107` — hour dividers and system events tertiary/secondary
- `chat.css:375` — reply-banner preview tertiary
- `details.css:26,44,45` — section labels, row meta, empty panel tertiary
- `config.css:31,43,66,92,100,102,166,194` — hints, empty states, row subtitles, task meta
- `shell.css:47` — roster preview uses **secondary** on `#EAF3FF` = 4.88 (passes), good — but `.bot-list__empty` preview at `:115` is the same class, fine.
- `content.css:76` — inline reference notice tertiary
- `chat.css:119` — activity elapsed time tertiary
- `tokens.css:139` — dark quaternary (38 %) = 3.28 on pane

**User impact.** Timestamps, outcomes, hints, task metadata and placeholders are the *explanation* layer of an agent product — "did it work?", "what does this button do?", "how long ago?". Unreadable metadata turns a trustworthy agent into a vague one.

**Recommendation.** Retune the ramp to four **measurable** steps rather than four arbitrary alphas:
`--text-1 #16233A` (15.7) → `--text-2 #576171` (6.26) → `--text-3 #6A7281` (4.84 on white, 4.61 on sidebar, 4.47 on canvas) → `--text-4 #7C8491` reserved for **non-text** rules/dividers only. Then: placeholders use `--text-3` (they must read), timestamps use `--text-3`, decorative rules use `--text-4`. In dark: `#EDF3FF` → `#A1A7B4` (6.18 on pane) → `#8A93A3` (≥4.5 on pane) → rules only. Add the ramp to the contrast gate.

**Effort:** ~2 h tokens + ~40 selector swaps (mechanical, but must be done by hand to keep the hierarchy).

---

### P1-03 — The layout clips between 601 px and 773 px (and again above 1094 px with the panel open)

**Description.** Three columns are hard-coded: sidebar `350px`, chat `min-width: 424px`, details `320px`. The JS mobile layout only engages at **≤600 px** (`mobileLayout.ts`). Therefore, at any viewport in **601–773 px** the sidebar and chat together need 774 px; `.app` is `overflow: hidden` (`shell.css:2`), so instead of scrolling, the right edge of the conversation — bubble tails, the send button, the action bar — is **clipped**. With the profile panel open the requirement becomes **1094 px**, so viewports 1094–1180 px are also cramped: the transcript column is `max-width: 1080px` (`chat.css:35`) but the bubble is capped at `640px` (`chat.css:52`), so at 1440 a single short line sits in a 640 px island inside a 1080 px column with 2×220 px of dead space.

**Evidence.**
- `apps/web/src/styles/shell.css:7` — `.sidebar { width: 350px }`
- `apps/web/src/styles/chat.css:3` — `.chat { min-width: 424px }`
- `apps/web/src/styles/details.css:3` — `.details { width: 320px }`
- `apps/web/src/styles/shell.css:2` — `.app { overflow: hidden }`
- `apps/web/src/lib/mobileLayout.ts:9` — `(max-width: 600px)` only
- `apps/web/src/styles/chat.css:35` vs `:52` — 1080 column / 640 bubble
- Gate blind spot: `apps/web/scripts/audit-product.mjs:183-186` measures `document.documentElement.scrollWidth` at 320/390/768/1440 and asserts `<= viewport`. Because `.app` clips, `scrollWidth` never grows — **the gate passes on a clipped layout.** 768 px (the tablet size the gate tests) is inside the broken band.

**User impact.** On a 768 px tablet in portrait (a declared supported size, `GATES.md` G7), the chat is clipped by 6 px at minimum and much more once the sidebar is expanded or text is zoomed. On a 1024 px laptop with the profile open, the composer is partly off-screen. Users cannot scroll to the missing content because the container forbids overflow.

**Recommendation.**
1. Replace `min-width: 424px` with `min-width: 0` and let `.chat` flex (`flex: 1 1 0`) — the bubble already has `max-width: 640px`, so nothing needs a floor.
2. Move the mobile breakpoint to **880 px** (or make it CSS-driven with a container query on `.app`): 350 + 424 + gutters ≈ 800, plus the details door.
3. Make the details panel an **overlay below 1200 px** instead of a shrinking column (it already knows how: `chat.css:231` does exactly this in mobile layout).
4. Align the measure: transcript column `min(720px, 100%)`, bubble `min(640px, 100%)`, composer `min(720px, 100%)` so the eye tracks one left edge (in RTL: right edge).
5. Fix the gate: assert on the **bounding box of `.composer__cta` and the last bubble** being inside the viewport, not on `scrollWidth`.

**Effort:** ~4 h + gate rewrite.

---

### P1-04 — Latin `letter-spacing` is applied to Arabic text

**Description.** Four rules add positive tracking and one adds negative tracking. Arabic is a connected script; adding tracking separates the joins visually and destroys the calligraphic rhythm the typeface was designed for. `REDESIGN_PLAN.md` §6.3 explicitly lists "no `letter-spacing` on Arabic" as an acceptance gate, and the current implementation violates it in the two most-seen text styles in the product.

**Evidence.**
- `apps/web/src/styles/shell.css:29` — `.pinned__label { letter-spacing: 0.12px }` (bot name, Arabic)
- `apps/web/src/styles/shell.css:46` — `.bot-row__name { letter-spacing: 0.14px }` (roster name, Arabic)
- `apps/web/src/styles/shell.css:47` — `.bot-row__preview { letter-spacing: 0.195px }` (preview sentence, Arabic)
- `apps/web/src/styles/shell.css:65` — `.account__initials { letter-spacing: -0.35px }` (may be Latin initials — acceptable there, but applied unconditionally)
- `apps/web/src/styles/shell.css:67` — `.account__name { letter-spacing: 0.14px }` (Arabic)
- The only correct declaration is the reset: `base.css:15` `letter-spacing: inherit`, and `config.css:262` which explicitly zeroes it — proving someone already noticed.

**User impact.** At 13–14 px the tracking is subtle but it makes Arabic look "off" in a way users cannot name — the roster reads as looser and less confident than the rest of the app, and the 0.195 px preview line wraps earlier than it should in a 350 px column.

**Recommendation.** Delete all five declarations. If Latin initials need optical tightening, scope it with `:lang(en)` or apply it only in `initials()` output (`Sidebar.tsx:11-17`). Encode the rule in the gate: `grep -n "letter-spacing: [0-9]" styles/*.css` must return nothing except the reset.

**Effort:** 15 min.

---

### P1-05 — Four button systems, twelve control heights

**Description.** The app ships `.btn` (36 px), `.cfg-btn` (30 px), `.cfg-icon-btn` (28 px), `.icon-btn` (36 px, 24 px plain), `.link-btn`, plus `.composer__btn` (28 px circle), `.bubble__tool` (26 px circle), `.question-option`, `.menu__item` (30 px), `.conversation-bot` (34 px), `.cfg-seg button` (26 px), `.cat-pill` (28 px). Heights in use: 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 40, 42, 44, 48, 52, 56, 60, 64. Radii are equally fragmented (6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 9999). Two buttons that do the same job look different depending on which file they live in: "محادثة جديدة" is `.btn.btn--primary` (`ConversationsView.tsx:81`), while the identical action in the profile is `.btn.btn--secondary.btn--sm` (`ConversationHistory.tsx:44`) and in tasks it is `.cfg-btn--primary` (`TasksView`).

**Evidence.**
- `base.css:35-54` — `.btn` family (36 px, radius 9999)
- `config.css:7-26` — `.cfg-btn` (30 px) and `.cfg-icon-btn` (28 px)
- `base.css:23-33` — `.icon-btn` (36 px) / `--plain` (24 px)
- `chat.css:158-174` — composer buttons (28 px)
- `chat.css:328-333` — bubble tools (26 px)
- `chat.css:273` — `.conversation-bot` 34 px
- `config.css:36` — `.cfg-seg button` 26 px
- `modals.css:81` — `.cat-pill` 28 px

**User impact.** The product reads as assembled from two eras (a Cue-era `base.css` and an older `config.css`). More practically: the same action changes size, weight and fill depending on where the user meets it, so muscle memory does not transfer, and "primary" stops meaning anything.

**Recommendation.** Define a **4-size, 3-variant** control system in tokens and map every existing class onto it, without changing any visual by more than 2 px:
- sizes `sm 28` / `md 32` / `lg 36` / `xl 44` (mobile)
- variants `solid` (action) / `soft` (tertiary bg) / `ghost` (transparent)
- `.cfg-btn` becomes `btn--md btn--soft`; `.cfg-icon-btn` becomes `icon-btn--sm`; `.cfg-seg button` becomes `btn--sm btn--ghost`; `.cat-pill`/`.conversation-bot` become `chip`.
- Delete `.cfg-btn--*` variants after migration; keep the class names as aliases for one release to avoid a 40-file rename.

**Effort:** ~6 h (mechanical but wide).

---

### P1-06 — Cards disagree about their own width

**Description.** Four card types, three widths, two shadow languages. `.card` is `414px`; `.question-card` overrides to `560px` *and* swaps the shadow for a 1 px inset ring; `.draft-card` inherits 414 but has its own head/tile/content rhythm; `.connect-card`/`.approval-card` inherit. Killed by a `max-width: 100%`, which is correct, but the 146 px difference means a question card and an approval card in the same transcript have different right edges (in RTL: left edges, i.e. the ragged edge of reading).

**Evidence.**
- `apps/web/src/styles/cards.css:2-5` — `.card { width: 414px; box-shadow: var(--shadow-card) }`
- `apps/web/src/styles/cards.css:18` — `.question-card { width: 560px; box-shadow: var(--color-border-tertiary) 0 0 0 1px inset }`
- `apps/web/src/styles/cards.css:39,46` — draft card's own head/content
- `apps/web/src/components/cards/Cards.tsx:24,30,45,55` — one-line JSX per card, no shared `<Card>` shell
- Two different "resolved" treatments: `.card__outcome` (icon + text, `cards.css:13`) vs `.question-card.is-resolved` (greys the whole card, `:32-34`)

**User impact.** A transcript containing a question followed by an approval looks like two different products stacked. The 560 px question card also overflows narrower chat columns before `max-width` saves it, producing a visible reflow jump at ~600 px.

**Recommendation.** One `<Card>` component with `width: min(480px, 100%)` (question cards get `variant="wide"` → `min(560px, 100%)`), one shadow token, one resolved treatment (`card__outcome` in the footer, muted header). Move the 4 bodies into `Card` slots (`icon`, `title`, `sub`, `body`, `actions`, `outcome`). That also removes the inline styles at `Cards.tsx:32` and `:55`.

**Effort:** ~4 h.

---

### P1-07 — The empty conversation teaches nothing

**Description.** When a bot has no rows the transcript renders avatar + name + description (`Transcript.tsx:140-142`) centred in a `min-height: 100%` flex column. There is no suggestion, no example prompt, no capability hint — and because the column is `justify-content: flex-end` (`chat.css:35`), the block sits at the *bottom* of a tall empty area on desktop, above the composer, with the rest of the screen blank. The description is free text from bot creation and can be empty, in which case the fallback is a generic sentence.

**Evidence.**
- `apps/web/src/components/Transcript.tsx:140-142`
- `apps/web/src/styles/chat.css:141-143` — `.empty-chat` gap 10, padding 40/24
- `apps/web/src/styles/chat.css:35` — column `justify-content: flex-end`
- `apps/web/src/components/Composer.tsx:183` — placeholder `راسل ${name}` (the only hint the user gets)

**User impact.** A new user's first screen is the most important screen in a consumer agent product. Here it says "here is a name and a sentence" and leaves the composer as the only affordance. Nothing communicates what this particular agent can *do* (search? email? schedule? computer?), which is the product's whole differentiator.

**Recommendation.** Empty state = presence + 3 concrete starting points derived from the bot's real capabilities (routines, connected apps, computer availability), each a one-tap prompt that fills the composer. Keep it in the visual language already there (avatar at 72, one line, three ghost chips). On mobile, anchor it to the top third rather than the bottom. Do **not** add illustrations or gradients — the avatar is the illustration.

**Effort:** ~3 h.

---

### P1-08 — The profile tabs are tabs in name only

**Description.** `DetailsPanel` declares `role="tablist"` with three `role="tab"` buttons, but the content container has no `role="tabpanel"`, no `aria-controls`, no `id`, and no `aria-labelledby`. Arrow-key navigation between tabs is not implemented, and all three tabs are in the tab order (a `tablist` should be a single tab stop with arrow navigation). Visually the active tab is a 1 px outline that lifts by `translateY(-1px)` (`details.css:23`) — a hover-like signal for a persistent state.

**Evidence.**
- `apps/web/src/components/DetailsPanel.tsx:84-88` — `role="tablist"` + three `role="tab"`, no `aria-controls`.
- `apps/web/src/components/DetailsPanel.tsx:89-96` — plain `<div className="details__sections">`, no `role="tabpanel"`.
- `apps/web/src/styles/details.css:21-23` — `.details__tabs { flex-direction: row-reverse }`, active = border + `translateY(-1px)`.
- Compare the correctly-built segmented control: `config/ui.tsx:10-12` uses `role="radiogroup"` + `role="radio"` + `aria-checked`.

**User impact.** A screen reader announces "tab, selected" but never announces the panel, so the user cannot jump from the tab to its content. Keyboard users must tab through all three tabs every time instead of arrow-keying.

**Recommendation.** Either complete the pattern (ids + `aria-controls` + `role="tabpanel" tabIndex={0}` + roving tabindex + Left/Right arrows) or — simpler and better for three mutually-exclusive sections — convert to the existing `Segmented` radio pattern already used in settings. Given the visual intent (text tabs, not a segmented control), complete the ARIA tabs pattern and drop the `translateY` in favour of a 2 px underline that matches the active text colour.

**Effort:** ~2 h.

---

### P1-09 — Reactions are Unicode emoji rendered as decorative glyphs

**Description.** Agent reactions render the raw emoji character inside a `.reaction-chip` with `cursor: default`, a 24 px min-height, and an `aria-label` that repeats the emoji plus `· تفاعل الوكيل`. The chip is not interactive and has no count semantics beyond a `<span>`. Emoji-as-icon is one of the named AI-slop tells (platform-dependent rendering, inconsistent metrics, breaks the icon system). It is *content* here (the agent chose an emoji), so removing it entirely would be wrong — but presenting it as a UI chip is.

**Evidence.**
- `apps/web/src/components/Transcript.tsx:82` — `<span className="reaction-chip is-agent" aria-label={`${reaction.emoji} · تفاعل الوكيل`}>`
- `apps/web/src/styles/chat.css:312-318` — `.reaction-chip` 24 px, `cursor: default`, `--radius-full`
- `apps/web/src/styles/base.css:15` — `font: inherit` does not force an emoji font, so rendering is OS-dependent (Noto Color Emoji / Apple Color Emoji / Segoe UI Emoji)

**User impact.** A reaction looks clickable (pill + border + hover-adjacent styling) but does nothing — a small but repeated disappointment. On Windows the emoji renders at a different weight/size than on macOS, so the chip's height and baseline shift between machines. Screen readers hear the emoji name twice.

**Recommendation.** Keep the emoji as **typographic content with a text label**, not a chip: render `😄 2` as a muted inline run appended to the bubble's metadata line (`تم التفاعل 😄 ×2`), or as a small badge with the emoji at 14 px and the count in `--text-3`. If a chip is kept, it must be 28 px, `cursor: default` removed, `role="img"` with a single `aria-label` (emoji name + count, no repetition), and the emoji wrapped in a span with `font-family: 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji'` so metrics are at least declared.

**Effort:** ~1.5 h.

---

### P1-10 — A `↗` character is used as an icon

**Description.** The file attachment tile ends with a literal `↗` in a `aria-hidden` span (`Transcript.tsx:80`). The project already has an `external_link` icon in its own set (`Icon.tsx:10`) and uses it in the attachment preview header (`AttachmentPreview.tsx:83`). The arrow glyph has no font-metric guarantee, no optical alignment with the 28 px `ReferenceIcon`, and does not flip in RTL (it points up-right in both directions, which is semantically wrong in an RTL reading flow).

**Evidence.**
- `apps/web/src/components/Transcript.tsx:80` — `<span className="bubble__attachment-open" aria-hidden>↗</span>`
- `apps/web/src/components/Icon.tsx:10` — `'external_link'` exists in `IconName`
- `apps/web/src/styles/content.css:31` — `.bubble__attachment-open { font-size: 15px }`
- Correct usage for comparison: `AttachmentPreview.tsx:83`

**User impact.** Minor visually (a glyph that may render as an emoji-presentation arrow on some Android builds), but it is a systemic tell: it signals that the icon system is not trusted for small affordances.

**Recommendation.** Replace with `<Icon name="external_link" size={14} opacity={0.5} />`, and in RTL use `transform: scaleX(-1)` (the codebase already does this for the details toggle at `ChatView.tsx:48`).

**Effort:** 20 min.

---

### P1-11 — Touch targets sit below the project's own 44 px rule, and the gate only checks two buttons

**Description.** `GATES.md` G23 and `AGENTS.md` both require ≥44 px main touch targets on phone. The implementation raises `.chat__header .icon-btn`, `.sidebar__controls .icon-btn`, `.account__initials`, `.cfg-icon-btn` (in settings) and `.menu` rows — but leaves the composer's attach/send/mic at **28 px**, the bubble reply tool at **26 px**, message reaction chips at **24 px**, `.cfg-btn` at **30 px**, `.toggle` at **32×20**, `.question-option__key` at 24, and `.swatch` at 24 (raised to 44 only inside the create modal). The gate (`audit-product.mjs:171`) only enumerates `.sidebar__controls button, .account__btn` — the two control groups that were already fixed.

**Evidence.**
- `chat.css:158-161` — `.composer__btn` 28×28
- `chat.css:169-172` — `.composer__cta` 28×28
- `chat.css:328-331` — `.bubble__tool` 26×26
- `chat.css:313-317` — `.reaction-chip` min-height 24
- `config.css:7-11` — `.cfg-btn` height 30
- `details.css:48-52` — `.toggle` 32×20 (also the only strict **WCAG 2.5.8** failure: 20 px < 24 px minimum)
- `apps/web/scripts/audit-product.mjs:170-175` — selector list is only `.sidebar__controls button, .account__btn`
- `chat.css:225` — only `.chat__header .icon-btn` is raised to 44 on mobile

**User impact.** On a phone the send button is a 28 px circle with no surrounding hit area — a thumb target that is ~40 % of the recommended area, in the most-used gesture of the product. The bubble reply tool (26 px) appears only on hover/focus, so it is effectively unreachable on touch (`chat.css:319-325` makes it `opacity: 0` until `:hover`/`:focus-within`; touch devices get no hover).

**Recommendation.**
1. Keep the visual size, expand the *hit* area: wrap composer/bubble controls in a 44 px `padding` or use `::before { inset: -8px }` with `position: absolute`. This preserves density on desktop (the `AGENTS.md` constraint) while meeting the target.
2. On coarse pointers (`@media (pointer: coarse)`), make `.bubble__tools` and `.bubble__time` always visible, and raise `.toggle` to 44×26.
3. Extend the gate to *every* interactive element inside the chat and composer, and to `@media (pointer: coarse)` behaviour, not just two selectors.

**Effort:** ~3 h.

---

### P1-12 — 85 hairline borders, 109 hardcoded colours, and an empty stylesheet

**Description.** The design system's own rules are contradicted by its consumers. `0.5px` borders appear **85** times across 13 files; 109 colour literals exist outside `tokens.css`; four separate shadow recipes are hand-written; and `interactions.css` is a **1-byte file** that is still imported (dead weight that signals an unfinished migration).

**Evidence.**
- `grep -c "0\.5px" styles/*.css` → 85 across `base.css`, `shell.css`, `chat.css`, `cards.css`, `details.css`, `modals.css`, `config.css`, `content.css`, `voice.css`
- Hardcoded hex outside `tokens.css` (109), worst offenders: `content.css:2-11` (`#245FC5`, `#174998`, `#D8E9FF`), `chat.css:56-57` (`#FFFFFF29`, `#FFFFFF0F`), `chat.css:335-336` (`#FFFFFF`, `#16233A` forced in **dark** too), `cards.css:49` (`#2F3336`), `config.css:221,228` (`#0D1524`, `#EDF3FF24`, `#162032` overrides *inside* the dark block), `config.css:274-287` (theme tiles), `voice.css:6,36,48-52` (`#111214`, `#C82532`), `modals.css:74` (`#1E86FC22` — a *fourth* blue), `base.css:66,87` (`#2F7BF622`, `#1C1C1C14`)
- `apps/web/src/styles/interactions.css` — 1 byte (newline)
- Shadow recipes outside tokens: `chat.css:286` `0 24px 80px #00000055`; `viewer.css:12` `0 22px 70px 4px #00000059`; `details.css:53` `#1C1C1C1F 0 1px 3px`

**User impact.** Every hardcoded colour is a place where dark mode can break silently (`#16233A` forced onto a white user-bubble attachment at `chat.css:335-336` is exactly that: it is white-on-white in light mode and, by luck, correct in dark). Every `0.5px` hairline is a rounding artefact that renders as a 1 px grey smear on 1× displays and disappears on others. And the fourth blue (`#1E86FC` in `modals.css:74`) means the app has two different focus glows.

**Recommendation.** Treat this as a *migration*, not a purge: (a) add the missing semantic tokens (`--color-link`, `--color-link-hover`, `--color-on-media`, `--color-overlay-scrim`, `--shadow-overlay`, `--focus-glow`); (b) replace literals file-by-file, keeping a `grep` budget in the gate that ratchets down (start at 109, fail above); (c) normalise hairlines to `1px` at `--color-border-tertiary` (visually equivalent at 1×, correct at 2×); (d) delete `interactions.css` or populate it — never ship a 1-byte stylesheet.

**Effort:** ~8 h, spread over two sessions.

---

### P2-01 — No spacing scale; half-pixel padding

**Description.** Spacing is entirely ad hoc: 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 40, 44, 48, 52, 56, 60, 64, 68, 72, 80 px. Two declarations use **half pixels** — `padding: 7.5px 13.5px 7.5px 7.5px` (`chat.css:18`) and `padding: 0 1px` (`content.css:2`) — which is the signature of matching a screenshot pixel-by-pixel instead of composing on a grid.

**Evidence:** `chat.css:18` (7.5/13.5), `modals.css:13` (`top: 10px`, `inset-inline-end: 10px` for a 32 px button — off-grid), `config.css:259` (`padding: 6px`), `details.css:70` (`right: -14px`). No `--space-*` tokens exist in `tokens.css`.

**Impact:** vertical rhythm is inconsistent between cards (`16/16/4`, `14/16/4`, `16/16/0`), which is why the transcript feels assembled rather than composed.

**Recommendation:** `--space-1..12` = 4/8/12/16/20/24/32/40/48/64; snap every padding/gap in `chat.css`, `cards.css`, `details.css`. Allow `1px`, `2px` only for optical corrections, documented.

**Effort:** ~5 h.

---

### P2-02 — The type scale leaks at both ends

**Description.** The scale is 12/13/14/15/17. In practice there are **190** `font-size` declarations, including 10 px (`chat.css:196`), 11 px (`chat.css:185,206,318`), 16 px (`chat.css:230` mobile input — correct, prevents iOS zoom), 19 px (`viewer.css:17`), 20 px (`chat.css:260`), 22 px (`config.css:213,250`, `modals.css:49-50,130`) — and no step above 22 except the viewer's 19. There is **no display/heading role**, so every "title" (settings h1, sign-in title, tasks title, conversation title) is 17 px or 22 px chosen ad hoc.

**Evidence:** `tokens.css:71-75` (5 tokens) vs the literals above; `config.css:213` h1 22/600; `modals.css:130` sign-in title 22/600; `chat.css:256` account title 17/600; `tasks-view__title` 17/600 (`config.css:174`).

**Impact:** hierarchy is carried almost entirely by weight and colour, not size — acceptable in dense Operate surfaces, but it makes the *Persuade* surface (sign-in) and the *Read* surface (attachment preview) feel flat.

**Recommendation:** add `--text-xl: 22`, `--text-2xl: 28` and use them only in Persuade/Read contexts (sign-in title, empty-state title, preview filename); keep 12–17 for Operate. Replace all literals with tokens and fail the gate on raw `font-size: Npx` outside `tokens.css`.

**Effort:** ~3 h.

---

### P2-03 — `text-align: left` inside RTL containers

**Description.** Several components hardcode `left` instead of `start`. Inside a `dir="rtl"` subtree this pins the text to the *physical* left, i.e. the end of the line, so wrapped text aligns against the reading direction.

**Evidence:** `cards.css:23` (`.question-option`), `details.css:30` (`.panel-row`), `config.css:122` (`.routine-bots__opt`), `config.css:138` (`.lib-row__main`), `config.css:151` (`.task-row`), `config.css:177` (`.task-row__main`), `config.css:216` (`.app-settings__simple-item`), `modals.css:115` (`.conversation-row`).

**Impact:** mostly invisible while content is one line (flex handles it), but the moment a task title or a question option wraps, the second line starts at the wrong edge — visible in exactly the long Arabic content this product is built for.

**Recommendation:** `text-align: start` everywhere; add a gate regex for `text-align: left|right` outside `direction: ltr` contexts (the intentional shell rules in `shell.css:2`, `chat.css:38`, `content.css:24`).

**Effort:** ~1 h.

---

### P2-04 — Fixed row heights will clip under user text-spacing settings (1.4.12)

**Description.** Many rows have a fixed `height` rather than `min-height`: `.bot-row` 54, `.bot-rail-item` 54, `.search-row` 56, `.app-row` 64, `.menu__item` 30, `.panel-row--link` 36, `.panel-row--computer` 52, `.cfg-btn` 30, `.conversation-bot` 34. WCAG 1.4.12 requires no loss of content when a user increases line-height to 1.5×, paragraph spacing to 2×, letter spacing to 0.12em and word spacing to 0.16em. A 30 px row with 13 px/18 px text has no slack: at 1.5× line-height the text is 27 px and the 30 px box leaves 1.5 px per side — descenders will clip on Arabic, which has deep descenders (ج, ح, خ, ع, غ, م, ه, ي).

**Evidence:** the height list above; Arabic text in `.menu__item` (`base.css:109`, 13/18), `.panel-row--link` (`details.css:33`, 13/18), `.bot-row` 54 for a 14/20 name + 13/18 preview (38 px of text + 16 px padding = 54 — zero slack).

**Impact:** Arabic clipped at the baseline in the roster and menus for users who need larger spacing (a common low-vision setting), and for anyone using a fallback font with taller metrics.

**Recommendation:** convert every fixed `height` on a text row to `min-height` + vertical padding; keep `height` only for icon-only controls. Add a text-spacing override test (inject `* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }`) and screenshot the roster, menu and task list.

**Effort:** ~2 h.

---

### P2-05 — Three icon systems plus emoji

**Description.** `Icon.tsx` (25 names, mixed inline SVG paths and a font glyph fallback), `config/glyphs.tsx` (13 hand-optimised paths, with a special-cased outline gear), `ReferenceIcon` (material-icon-theme manifest, ~1000 icons), and Unicode emoji for reactions/arrows. Stroke widths differ: `Icon` uses filled paths at 1.0 weight, `Glyph` uses `fill` for 12 icons but `stroke-width: 1.9` for the gear, `ReferenceIcon` uses Material's own 2.0-ish weight.

**Evidence:** `Icon.tsx:3-10` (name union), `:12-55` (path table); `glyphs.tsx:3-17` (path table), `:22-29` (gear special case, `strokeWidth={1.9}`); `Transcript.tsx:80` (arrow), `:82` (emoji); `ReferenceIcon` used at `Transcript.tsx:80`, `MessageReferences.tsx:13,48`, `AttachmentPreview.tsx:79,93,96`.

**Impact:** adjacent icons in the same toolbar have visibly different optical weight and corner radius (compare the gear in the details header with the bell in the sidebar). At 14–16 px the difference reads as sloppiness.

**Recommendation:** pick one set (Material Symbols via the manifest already vendored, or the custom `Glyph` paths) and normalise to a single 24 px grid, 1.75 stroke, rounded caps. Document the rule: "filled only for presence indicators, stroked for actions".

**Effort:** ~4 h.

---

### P2-06 — Middle-dot metadata strings

**Description.** Five places join metadata with `·`. This is the exact "middle-dot meta string" pattern that reads as machine-generated, and in Arabic the interpunct is not a native separator (Arabic uses `،` or a line break). It also wraps badly because there is no `nowrap`/`text-wrap` control.

**Evidence:** `Transcript.tsx:80` (`مستند · 12 ك.ب`), `Transcript.tsx:92` (`مهمة مجدولة · ${from.name}`), `Transcript.tsx:82` (aria-label `${emoji} · تفاعل الوكيل`), `DetailsPanel.tsx:30` (`${description} · ${timing}`), `ConversationsView.tsx:76` (`${displayName(owner)} · آخر نشاط …`), `AttachmentPreview.tsx:73` (`details.join(' · ')`).

**Impact:** minor but cumulative — it is one of the few remaining signals that the UI was assembled by an LLM rather than written by a person, and it is the one that appears most often (every file, every scheduled task, every conversation row).

**Recommendation:** use a real separator per context: a new line for task timing, an en dash for file size, a `،` or a label for conversation ownership. Where two facts must sit on one line, use `display: flex; gap: 6px` with a muted `•` at 8 px — visually lighter and structurally separate.

**Effort:** ~1 h.

---

### P2-07 — Three settings shells for one job

**Description.** Settings exist as: (a) a full-page `role="dialog"` overlay (`AppSettings`) with a left nav + content column at 680 px; (b) a centred 760×680 modal (`BotSettingsModal`) with its own 176 px nav; (c) an inline list inside `AccountView` that navigates into (a) via `useConfigUI`. The three have different header heights (64/—/60), different close affordances (a `←` on the right, an `×` top-left, an `→` back arrow), and different section-label styles — `cfg-section__label` is uppercase at 12 px (`config.css:68`) but `AppSettings` explicitly overrides it to 13 px, no uppercase (`config.css:262`).

**Evidence:** `config.css:208-237` (simple page), `:240-250` (main settings), `:49-62` (bot modal + nav), `chat.css:254-271` (account view); `AppSettings.tsx:12-16` (3 sections), `AccountsView.tsx:21-25` (two groups); `DetailsPanel.tsx:83` (pencil opens the *modal*, not the page).

**Impact:** "where am I?" is a legitimate user question after three clicks: the back affordance moves from right to left, the header changes height, and the same conceptual object (a settings section) is titled differently. It also means two different implementations of "a row with a title and a subtitle" (`cfg-row` vs `app-settings__simple-item` vs `account-view__items button`).

**Recommendation:** one settings shell (`SettingsPage`) with a nullable `leftNav`, used by both the app and bot settings; delete the modal variant or make it a `sheet` variant of the same component. Then one `SettingRow` primitive for all three row styles.

**Effort:** ~6 h.

---

### P2-08 — A toast style with no toast, and no global feedback channel

**Description.** `.toast` is fully styled (`base.css:118-122`) but no component renders it. Feedback is instead delivered by: inline errors in cards (`card__error`), a composer error bar (`chat.css:175-178`), `notice` rows inside the transcript (`chat.css:108-114`), `cfg-error` blocks, `cfg-savebar__note`, and `aria-live` only on the activity line. Successful actions (copy, approve, connect) produce either a 1.2 s icon swap (`Cards.tsx:53`) or nothing.

**Evidence:** `base.css:118` (unused), `grep -rn "toast" apps/web/src` → only the CSS; `Cards.tsx:52-53` (copied state), `DetailsPanel.tsx:70` (`api.ensureComputer().catch(() => {})` — silently swallows failure).

**Impact:** the user cannot tell whether "إيقاظ الحاسوب" worked until a screenshot arrives 4 s later, and a failed wake produces nothing at all. Because there is no shared channel, every new action invents its own (or forgets).

**Recommendation:** implement one `useAnnounce()` hook that renders a polite live region + the existing `.toast` visual (3 s, dismissible), and route all mutation successes/failures through it. Keep inline errors for *form* validation (where the error belongs next to the field) and use the toast for *actions*.

**Effort:** ~3 h + wiring ~15 call sites.

---

### P2-09 — The chat surface has no heading and no landmarks beyond `main`/`aside`

**Description.** `ChatView` renders `<main className="chat">` containing a transcript, a composer and a `<header>` with a pill button. There is no `<h1>`/`<h2>`, and the bot name lives in a button label (`aria-label={`بروفايل ${displayName(bot)}`}`). Screen-reader users navigating by heading (the most common navigation mode) find nothing; the page title is always `ANU` (`index.html:7`).

**Evidence:** `ChatView.tsx:36-51`, `index.html:7`, `Transcript.tsx:127-138` (no headings inside either). The only `<h1>` in the app is the settings simple header (`config.css:213`).

**Impact:** orientation failure for assistive tech: "which conversation am I in?" can only be answered by reading the button label.

**Recommendation:** `<h1 class="visually-hidden">{displayName(bot)}</h1>` at the top of `main`, and update `document.title` to `${bot.name} — ANU` on selection. Same for Tasks ("المهام") and Conversations ("المحادثات"). Add a `.sr-only` utility (none exists today).

**Effort:** ~1.5 h.

---

### P2-10 — Streaming assistant text is never announced

**Description.** The only live region is the activity line (`ActivityLine.tsx:20`, `role="status" aria-live="polite"`). When the agent streams a reply into a bubble, the DOM mutates inside `.bubble` with no live region, so a screen reader says nothing until the user navigates back to the transcript. When the activity line *disappears* (reply finished), the status region is removed — a removal does not announce.

**Evidence:** `ActivityLine.tsx:20`; `Transcript.tsx:70-77` (bubble, no `aria-live`); `chat.css:66-69` (streaming caret is a CSS pseudo-element, invisible to AT).

**Impact:** the core interaction of the product is silent for screen-reader users.

**Recommendation:** on the last streaming assistant bubble, add `aria-live="polite" aria-atomic="false"` scoped to a wrapper that receives *final* text only (announce on `streaming: false` to avoid per-token chatter), or a dedicated `role="status"` that mirrors the completed message's first ~120 chars. Announce "تم الرد" on completion.

**Effort:** ~2 h.

---

### P2-11 — `aria-current` is used to mean "selected bot"

**Description.** `BotRow` sets `aria-current={selected || undefined}` (`Sidebar.tsx:27`), and the collapsed rail uses `is-selected` with no ARIA at all (`Sidebar.tsx:110`). `aria-current` is for "the current item within a set of *navigation* links" — defensible for a roster, but the roster is a list of toggle-like controls with no `role="listbox"`/`aria-selected`, so the semantics are half-applied. The pinned tile has no ARIA state at all.

**Evidence:** `Sidebar.tsx:25-38` (BotRow), `:102-106` (pinned tile), `:109-111` (rail).

**Impact:** a screen reader hears "current" on one item but cannot discover the set, and the collapsed rail announces nothing.

**Recommendation:** either embrace `aria-current="true"` consistently (pinned tile, rail, roster) or convert the roster to `role="listbox"` + `aria-selected` (better for a selectable list). Whichever — apply it to all three presentations.

**Effort:** ~1 h.

---

### P2-12 — Question card letters imply shortcuts that do not exist

**Description.** Question options are prefixed with `A`/`B`/`C` in a 24 px keycap (`Cards.tsx:29-32`, styled `cards.css:25-29`). Nothing binds those keys; there is no `onKeyDown` for letters. The keycap is a visual promise.

**Evidence:** `Cards.tsx:29` (`const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'`), `:32` (`{letters[i] ?? i + 1}`), `cards.css:25-29`; no key handler in the file.

**Impact:** a user who presses `A` expects to answer and gets a letter typed nowhere (or, worse, a global shortcut). It also wastes horizontal space in a 560 px card with long Arabic options.

**Recommendation:** either implement the shortcut (focus the card → `A`/`B`/`C` selects; document with `aria-keyshortcuts`) or replace the keycap with a neutral radio indicator, which is the honest affordance for a single-choice question.

**Effort:** ~1.5 h (or 20 min for the radio).

---

### P2-13 — The approval card offers three answers with two of them nearly identical

**Description.** The approval card's actions are `عدم السماح` / `السماح دائماً` / `سماح` (`Cards.tsx:24`). "سماح" (permission) is not idiomatic for a one-time grant; the natural pair is `السماح مرة واحدة` / `السماح دائماً`. The order is also inverted relative to the outcome vocabulary in `APPROVAL_OUTCOME` ("سُمح مرة واحدة", "مسموح دائماً", "غير مسموح"), so the label a user clicks does not match the label they later read back.

**Evidence:** `Cards.tsx:18` (`APPROVAL_OUTCOME`), `:24` (three buttons, DOM order deny → always → allow; in RTL this renders right-to-left as allow … deny, putting the destructive option at the far left, which is the strongest position in RTL).

**Impact:** the most consequential decision in the product (granting an agent permission to act) is phrased ambiguously, and the button order puts the primary action at the reading *end*.

**Recommendation:** `عدم السماح` (ghost) · `السماح مرة واحدة` (solid) · `السماح دائماً` (soft) — two grants grouped, deny separated; and reuse the exact strings from `APPROVAL_OUTCOME` so the card reads back what was chosen.

**Effort:** 30 min + copy review.

---

### P2-14 — `9999px` is the default radius

**Description.** `--radius-full: 9999px` is used **34** times, including on containers that are not pills (`.sidebar-island`, `.cfg-picker` children, `.task-chip`, `.cat-pill`, `.conversation-bot`, `.chat__pill`, `.search` field). Combined with `border-radius` literals (6/8/10/12/14/16/18/20/24/28), the shape language is "everything is a capsule or a 12 px card", with no intermediate radius for medium surfaces.

**Evidence:** `tokens.css:84`; usage count 34; e.g. `config.css:9` (30 px tall button with 9999 radius = a true capsule), `details.css:18` (segmented buttons), `chat.css:135` (32 px jump button).

**Impact:** the capsule-everywhere look is the second-most-common AI-generated tell after the uniform card grid. It also fights the Cue language, which uses capsules sparingly (send button, chips) and 12–20 px for surfaces.

**Recommendation:** keep `--radius-full` for **chips and icon buttons only**; introduce `--radius-control: 10px` and use it for buttons, inputs, segmented controls and list rows; reserve `24px` for cards and the composer. A single rule — "capsule = one unit of content, rectangle = a region" — resolves 34 cases.

**Effort:** ~3 h.

---

### P3-01 — Dead rules and dead files

- `.share-btn` is fully styled (`chat.css:25-30`) with no consumer (no `share-btn` in any TSX).
- `.cfg-spinner` (`config.css:4`) is used only via `.task-row__check.is-working`, where the ring is the spinner — the class itself may be unreferenced; verify before deleting.
- `interactions.css` = 1 byte, imported nowhere visible; delete.
- `.toast` (see P2-08).
- `.app-settings.is-simple .app-settings__head { padding-inline-end: 52px }` is declared twice (`config.css:220` and `:232`).

**Recommendation:** run a CSS-coverage pass (Chrome DevTools "Coverage" or `purgecss --dry`) and delete unreferenced rules; keep the result in the gate budget.

---

### P3-02 — Duplicate declarations that silently override

- `.toggle.is-on .toggle__knob { background: … }` is declared at `details.css:55` (only `transform`) and again at `config.css:329` (`background: var(--bot-on-action, #FFFFFF)`). Order-dependent; `config.css` wins because it imports later. A future import reorder flips the knob colour.
- `.card__outcome` gets `padding` from CSS (`cards.css:13`) and again inline (`Cards.tsx:55` `style={{ padding: '0 16px 16px' }}`), and `.card__error` likewise (`Cards.tsx:55`).
- `--color-bg-pane` is `#FFFFFF` in light but `#16203294` in dark — any consumer that assumed opacity 1 (e.g. `.bubble.is-agent` layering a gradient over it) composites differently between themes.

**Recommendation:** one owner per declaration; move card-variant padding into the card variant class (`card--draft .card__outcome`), delete the inline styles (`Cards.tsx:32,55`).

---

### P3-03 — Message entry animation replays on every mount

**Description.** `.bubble { animation: message-in 240ms … both }` (`chat.css:292`) is unconditional, so opening an existing conversation animates *every* historical bubble at once, and re-renders triggered by grouping changes re-run it. The intended effect (animate only the newly sent message) is already tracked via `isNew`/`sentSeq` (`Transcript.tsx:69`, `ChatView.tsx:32`) but the CSS ignores it.

**Evidence:** `chat.css:292`, `:296-299`; `Transcript.tsx:69` (`isNew` class applied, unused in CSS), `ChatView.tsx:32` (`setSentSeq` cleared after 220 ms).

**Impact:** a 40-message conversation visibly "falls in" on open — cheap-looking and slightly nauseating; also duplicates `fade 140ms` page transition.

**Recommendation:** animate `.bubble.is-new` only; delete the unconditional rule. Keep `message-in` for the sent message and nothing else.

---

### P3-04 — Numeric alignment is inconsistent

Timestamps and counts use `font-variant-numeric: tabular-nums` in only two places (`chat.css:318` reaction count, `voice.css:12` call timer) while `clock()` timestamps (`chat.css:44`), task meta (`config.css:166`), and file sizes are proportional — so a column of times jitters. **Recommendation:** set `font-variant-numeric: tabular-nums` on `body` (IBM Plex supports it) and remove the local overrides.

---

### P3-05 — Success/closed states have no colour semantics

`.card__outcome` renders a check or cross at `opacity: 0.7` in `--color-text-tertiary` for *all* statuses (`cards.css:13`, `Cards.tsx:24,45,55`), so "تم ربط Slack" and "تم التخطي" look identical at a glance; only the word differs. **Recommendation:** map to `--color-success-text` / `--color-text-3` / `--color-danger-text` and keep the icon, not just the label.

---

### P3-06 — Escape closes search but an outside click does not

The inline search closes on `Escape` and on the explicit `×` (`Sidebar.tsx:95`, `:64-67`) but clicking elsewhere leaves it open with a lingering query. **Recommendation:** close on blur/outside pointerdown when the query is empty; keep it open when there is a query (so the user does not lose the filter).

---

### P3-07 — `aria-invalid` has exactly one producer

`config.css:34` styles `.text-input[aria-invalid='true']`, and the only element that sets it is the bot-name field (`BotSettingsModal.tsx:63`). Every other validating input (sign-in email `SignIn.tsx:15`, routine fields, skill fields) does not set it, so invalid state is carried by an unrelated error block. **Recommendation:** extend `Field` to accept `error` and set `aria-invalid` + `aria-describedby` automatically.

---

## 6. Cards & components — inventory and verdicts

| Component | Where | Verdict | Issue(s) |
|---|---|---|---|
| **Approval card** | `cards/Cards.tsx:19-25` | **Revise** | 3-button copy/order (P2-13), primary contrast (P0-01), outcome colour (P3-05) |
| **Question card** | `Cards.tsx:26-34` | **Revise** | width 560 (P1-06), fake keycaps (P2-12), resolved greying kills the answer (P1-02) |
| **Connect card** | `Cards.tsx:35-46` | **Revise** | "بانتظار تسجيل الدخول…" replaces the label in-place, so the button changes width mid-task; no busy spinner; no toast on success (P2-08) |
| **Draft card** | `Cards.tsx:48-56` | **Revise** | inline padding (P3-02), hardcoded avatar `#2F3336` (`cards.css:49`) fails as a "brand" colour, copy action has no confirm beyond an icon swap |
| **Message bubble** | `chat.css:51-65` | **Keep** | tail-corner system is good; needs measure fix (P1-03) and `is-new` scoping (P3-03) |
| **Composer** | `Composer.tsx`, `chat.css:146-198` | **Keep** | best a11y in the app; needs 44 px hit areas (P1-11) and 16 px font on mobile already handled |
| **Attachment tile / media grid** | `content.css:18-32`, `chat.css:334-355` | **Keep** | `↗` glyph (P1-10); 1 px border for user bubbles hardcoded white (`chat.css:335`) |
| **Reaction chip** | `chat.css:312-318` | **Replace** | P1-09 |
| **Bot row** | `Sidebar.tsx:25-38`, `shell.css:35-47` | **Revise** | letter-spacing (P1-04), fixed 54 px (P2-04), `aria-current` (P2-11) |
| **Pinned bot tile** | `shell.css:19-32` | **Keep** | 95 px tile is the one place the product has real presence |
| **Task row + chip** | `config.css:148-169` | **Revise** | 4 nested flex wrappers, chip hidden on mobile (`config.css:157`), `text-align: left` (P2-03) |
| **Settings row (cfg-row)** | `config.css:87-93` | **Keep** | good title/sub hierarchy; needs `min-height` (P2-04) |
| **Theme tiles** | `config.css:270-289` | **Revise** | hand-drawn mini-UIs with 6 hardcoded colours that do **not** match the real tokens (`#161616` vs `#0D1524`) — the preview lies about the theme |
| **Modal shell** | `Modal.tsx`, `modals.css:2-15` | **Revise** | focus trap (P0-03), `overflow: clip` clips focus ring (P0-02) |
| **Sign-in card** | `modals.css:125-138` | **Revise** | 360 px card, 22 px title, bobbing avatar; `--color-text-quaternary` footer (2.42); should be the one Persuade moment |
| **Empty chat** | `Transcript.tsx:140-142` | **Replace** | P1-07 |
| **Activity line** | `ActivityLine.tsx`, `chat.css:116-129` | **Keep** | shimmer is the right ambient motion budget; ensure `prefers-reduced-motion` keeps a static text (it does) |

### 6.1 Token audit

| Token group | State | Verdict |
|---|---|---|
| Colour — surfaces | 6 semantic names, mostly used | **good**, except dark pane translucency (P1-01) |
| Colour — text | 4 steps, 2 unusable | **fail** (P1-02) |
| Colour — action | 1 value doing 3 jobs (accent, fill, focus) | **fail** (P0-01/02) |
| Colour — semantic | danger/warn/success each with bg+text | **good**; icon-on-white uses fail 3:1 (2.36/2.90) |
| Type — family | 1 family, 4 weights, AR+Latin split | **excellent** |
| Type — scale | 5 steps, no display role, 190 literals | **weak** (P2-02) |
| Spacing | none | **missing** (P2-01) |
| Radius | 6 tokens + 11 literals, 34 capsules | **drifting** (P2-14) |
| Shadows | 6 tokens + 3 literals | **ok** — document when each is legal |
| Motion | 1 curve + 8 ad-hoc easings, 1.4 s–2.4 s ambient loops | **drifting** — see §8 |
| Focus | 1 global rule, 1 colour | **fail** (P0-02) |
| Z-index | 4,5,8,20,50,90,100,120,180,200,230 | **ad-hoc** — needs a scale (`--z-nav 10 / overlay 100 / toast 200 / viewer 300`) |

---

## 7. Accessibility — WCAG 2.2 AA conformance

Legend: ✅ pass · ⚠️ partial / at risk · ❌ fail · — not verifiable statically

| SC | Name | Status | Evidence / note |
|---|---|---|---|
| 1.1.1 | Non-text content | ✅ | All images have `alt`; decorative SVG `aria-hidden` (`Icon.tsx:25,32`); attachment images use filename as alt (`Transcript.tsx:79`) |
| 1.3.1 | Info & relationships | ⚠️ | `main`/`aside`/`header` present; **no headings in chat** (P2-09); tabs without panels (P1-08) |
| 1.3.2 | Meaningful sequence | ✅ | DOM order matches reading order inside RTL columns |
| 1.3.4 | Orientation | ✅ | No orientation lock; reflow at 320 handled by mobile layout |
| 1.4.1 | Use of colour | ⚠️ | Status dots carry `aria-label` (`Sidebar.tsx:30`), but card outcomes rely on wording only (P3-05) |
| 1.4.3 | Contrast (minimum) | ❌ | P0-01, P1-02, plus `#D8E9FF` links in user bubbles (3.22) |
| 1.4.4 | Resize text | ⚠️ | Rem-based? **No** — the app is px-based throughout (`base.css:5` `font-size: 14px`), so browser text-size settings do not scale it; only page zoom does |
| 1.4.10 | Reflow | ⚠️ | Passes at 320 (mobile layout) but clips at 601–773 (P1-03) |
| 1.4.11 | Non-text contrast | ❌ | Focus ring 1:1 on action surfaces (P0-02); `--color-success` icon on white 2.36 |
| 1.4.12 | Text spacing | ❌ | Fixed row heights (P2-04) |
| 1.4.13 | Content on hover/focus | ⚠️ | `.bubble__time` and `.bubble__tools` appear on hover only; content is duplicated in accessible names, but the reply action is unreachable on touch (P1-11) |
| 2.1.1 | Keyboard | ✅ | All actions are `<button>`; the one `div role="button"` has Enter/Space (`DetailsPanel.tsx:66`) |
| 2.1.2 | No keyboard trap | ✅ | No trap *by design* — which is the P0-03 problem, not this SC |
| 2.2.2 | Pause/stop/hide | ⚠️ | Shimmer/bob loops have no pause control, but are <5 s cycles and are removed under `prefers-reduced-motion` (`chat.css:400`) — acceptable |
| 2.4.1 | Bypass blocks | ❌ | No skip link; three-column shell means ~10 tab stops before the conversation |
| 2.4.3 | Focus order | ❌ | Dialog focus escapes (P0-03) |
| 2.4.4 | Link purpose | ✅ | Inline references use visible text + `title` (`MessageReferences.tsx:20,48`) |
| 2.4.6 | Headings & labels | ⚠️ | Labels are good ("راسل ANU", "إضافة مرفق"); headings absent |
| 2.4.7 | Focus visible | ✅ | Global `:focus-visible` exists (`base.css:19`) |
| 2.4.11 | Focus appearance (2.2) | ❌ | P0-02 |
| 2.4.13 | Focus not obscured (2.2) | ⚠️ | Sticky `cfg-savebar` and the absolute chat header can cover a focused element (`config.css:83`, `chat.css:9`) |
| 2.5.1 | Pointer gestures | ✅ | Dictation supports press-and-hold **and** click (`Composer.tsx:197` title documents both) |
| 2.5.3 | Label in name | ✅ | Visible "إرسال" ↔ accessible "إرسال" |
| 2.5.4 | Motion actuation | ✅ | No device-motion features |
| 2.5.7 | Dragging movements | ✅ | No drag-only interactions |
| 2.5.8 | Target size min 24×24 | ❌ | `.toggle` is 32×20 (`details.css:49`); everything else ≥24 |
| 3.1.1/3.1.2 | Language of page/parts | ✅ | `lang="ar" dir="rtl"`; Latin runs get `dir="ltr"`/`dir="auto"` (`MessageReferences.tsx:20`, `Transcript.tsx:73`) |
| 3.2.1/3.2.2 | On focus / on input | ✅ | No focus-triggered navigation; search filters live (acceptable, not a context change) |
| 3.3.1 | Error identification | ⚠️ | Text errors exist, but only one input sets `aria-invalid` (P3-07) |
| 3.3.2 | Labels or instructions | ✅ | `Field` + `label htmlFor` (`config/ui.tsx:8`), `aria-label` on icon-only buttons |
| 3.3.3 | Error suggestion | ⚠️ | Some ("أدخل عنوان بريد إلكتروني"), some generic ("حدث خطأ ما", `Cards.tsx:12`) |
| 3.3.7 | Redundant entry (2.2) | ✅ | No repeated data entry detected |
| 3.3.8 | Accessible authentication (2.2) | ✅ | Email login + Google; no cognitive test |
| 4.1.2 | Name, role, value | ⚠️ | Tabs (P1-08), `aria-current` (P2-11), incomplete combobox on `/goal @` is actually **good** (`Composer.tsx:192`) |
| 4.1.3 | Status messages | ⚠️ | Only the activity line (P2-10); mutations are silent (P2-08) |

**Summary:** 2 hard fails on colour, 3 on focus/keyboard mechanics, 1 on target size, 1 on text spacing, 1 on bypass blocks. Fixing P0-01/02/03 + P1-02/11 + P2-04 moves ~8 SCs from ❌ to ✅ in one stage.

### 7.1 Note on px-only typography

`base.css:5` sets `font-size: 14px` and every component uses `px`. Consequently the browser's "minimum font size" and "default font size" preferences do nothing; only page zoom helps. This is not a WCAG failure (zoom satisfies 1.4.4) but it is why the app feels unaffected by OS-level text scaling inside a desktop browser, and it is the root cause of the fixed-height clipping in P2-04. A move to `rem` for the four text tokens alone would fix both without changing a single rendered pixel at 100 %.

---

## 8. Responsiveness — 375 px and 1440 px

### 8.1 375 px (the primary phone width; the gate tests 390)

| Aspect | Result | Evidence |
|---|---|---|
| Layout mode | mobile (`≤600`) → roster-only, chat as a second "screen" | `mobileLayout.ts:9`, `chat.css:216-235` |
| Horizontal overflow | **none** — `.app` clips, `.chat` resets `min-width: 0` | `chat.css:222` |
| Composer | full width, 16 px input (prevents iOS zoom), 44 px header buttons | `chat.css:225,230` |
| Roster row | 62 px with 40 px avatar | `shell.css:78-79` |
| Details panel | full-screen overlay, not a column | `chat.css:231` |
| Modal | full-bleed (`padding: 12px`, `height: 100%`) for bot settings | `config.css:313-314` |
| **Touch targets** | **chat controls stay 28/26/24 px** | P1-11 |
| **Bubble reply tool** | hover-only → unreachable | `chat.css:319-325` |
| **Safe areas** | handled only in the voice call (`voice.css:5` `env(safe-area-inset-*)`); the composer and headers do not inset for a notch/home bar | `chat.css:146` |
| Attachment grid | 2 × 124 px max, `aspect-ratio: 1` | `chat.css:351`, `content.css:24` |
| Long Arabic words | `overflow-wrap: anywhere` on bubble and card body | `chat.css:54`, `cards.css:10` |

**Verdict at 375:** structurally sound, tactilely weak. The two things to fix are hit areas and the hover-only reply action. Safe-area insets on the composer would prevent the input sitting under the iOS home indicator in standalone/PWA mode.

### 8.2 1440 px (desktop reference)

| Aspect | Result | Evidence |
|---|---|---|
| Columns | 350 + fluid chat + 320 (panel open) = 670 fixed, 770 fluid | `shell.css:7`, `details.css:3` |
| Transcript column | 1080 max, but bubbles cap at 640 | `chat.css:35` vs `:52` |
| **Measure** | a short message occupies 640 of 1080 → **440 px of dead space**, and because the column is `align-items: flex-start` in an RTL column the bubble hugs the right and the dead space is on the left | `chat.css:35-36` |
| Composer | 1080 max, wider than the bubble it feeds | `chat.css:149` |
| Empty chat | avatar + name at the **bottom** of the column (flex-end) | `chat.css:35` |
| Details panel | 320 px, its own scroll, `animation: fade 140ms` | `details.css:2-7` |
| Density | sidebar rows 54 px, message line-height 22 px, 15 px message text — comfortable, not crowded | `shell.css:36`, `chat.css:53` |
| Card width | 414 px floating in the 1080 column | `cards.css:2` |

**Verdict at 1440:** the composition is under-used. The fix is one decision: **make the transcript column and the composer share a 720 px measure** and centre them; let the bubble fill that measure (`width: fit-content; max-width: 100%`). That single change removes the dead island, aligns the composer with the conversation, and makes cards (480) and bubbles agree.

### 8.3 The gap nobody tested (601–1180)

| Viewport | Sidebar | Chat | Details | Result |
|---|---|---|---|---|
| 601–773 | 350 | ≥424 | closed | **clipped** (needs 774) |
| 774–1093 | 350 | 424 | closed | fits, but chat is pinned to its 424 floor and looks cramped |
| 1094–1180 | 350 | 424 | 320 | exactly at the floor, zero slack; any scrollbar clips |
| 1181+ | 350 | fluid | 320 | fine |

No CSS media query exists between 600 and 760 except `config.css:291` (a grid collapse) and `modals.css:151` (an app-row reflow at 360). The `/mobile` preview frame is 390, so `?view=mobile` never exercises this band either.

---

## 9. UI copy audit (Arabic)

Voice target: **Operate** — verbs, second person, no exclamation, no apology, no machine voice. The existing copy is already close; the issues are specific.

| Location | Current | Issue | Proposal |
|---|---|---|---|
| `Cards.tsx:24` | `سماح` | noun, ambiguous next to `السماح دائماً` | `السماح مرة واحدة` |
| `Cards.tsx:24` | `عدم السماح` | negative framing first | keep (it is clear) but move to the far end |
| `Cards.tsx:24` | `السماح دائماً` | matches outcome label ✔ | keep |
| `Cards.tsx:18` | `سُمح مرة واحدة` | passive, but correct | keep |
| `Cards.tsx:30` | `اختر خياراً أو أجب بكلماتك` | good — explains both paths | keep |
| `Cards.tsx:30` | `تم التخطي` | abrupt | `تخطيت هذا السؤال` |
| `Cards.tsx:45` | `بانتظار تسجيل الدخول…` | replaces the action label, so the button changes width | keep label, add an inline spinner + a separate status line |
| `Cards.tsx:45` | `تم التخطي` | same as above | `تم تخطي الربط` |
| `Cards.tsx:12` | `حدث خطأ ما` | generic; no next step | `تعذر تنفيذ الطلب. أعد المحاولة.` + the raw message in a `<details>` |
| `Transcript.tsx:142` | `مساعدك الشخصي. امنحه مهمة وسيتابعها حتى إنجازها.` | good, but generic across all 10 bots | derive from bot role, fall back to this |
| `Transcript.tsx:80` | `مستند · 12 ك.ب` | middle dot (P2-06) | `مستند، 12 ك.ب` or two lines |
| `Transcript.tsx:92` | `مهمة مجدولة · اسم` | middle dot | `مهمة مجدولة: اسم` |
| `DetailsPanel.tsx:92` | `اطلب من الوكيل في المحادثة جدولة مهمة، وستظهر هنا.` | **excellent** — explains the model | keep as the pattern for all empty states |
| `DetailsPanel.tsx:27` | `بانتظار تحديد الموعد التالي` | passive, vague | `لم يُحدد موعدها القادم بعد` |
| `DetailsPanel.tsx:19` | `غير مهيأ` | terse, technical | `لم يُهيَّأ حاسوب لهذا البوت` |
| `Sidebar.tsx:22` | `لا توجد رسائل بعد` | fine | keep |
| `Sidebar.tsx:115` | `لا توجد بوتات تطابق` / `جرّب اسماً آخر` | **excellent** — next step included | keep |
| `Sidebar.tsx:115` | `حدد وظيفته، مثل البحث أو تنظيم البريد` | **excellent** — teaches by example | keep |
| `ChatView.tsx:34` | `لم يتم اختيار بوت.` | machine passive | `اختر بوتاً من القائمة لتبدأ.` |
| `ConversationsView.tsx:72` | `لا توجد محادثات بعد.` | full stop after a fragment | drop the period (Arabic UI convention) |
| `ConversationHistory.tsx:47` | `جارٍ تحميل المحادثات…` | good progressive form | keep |
| `SignIn.tsx:12` | `لم يكتمل تسجيل الدخول. حاول مرة أخرى.` | good | keep |
| `SignIn.tsx:15` | `أدخل عنوان بريد إلكتروني` | imperative, actionable | keep |
| `AppSettings.tsx:13-15` | `الواجهة` / `التطبيقات المرتبطة` / `الحساب` | clean nouns | keep |
| `ConfigLayer`/`TasksView` | `جارٍ العمل` / `بانتظارك` / `مكتملة` | excellent state vocabulary | keep, and reuse it on cards |
| `account-view` (`chat.css:264`) | `عام` | generic section label | `المزيد` or drop the label |
| `AttachmentPreview.tsx:96` | `لا تتوفر معاينة مدمجة لهذا النوع` / `نزّل الملف لفتحه بالتطبيق المناسب.` | **excellent** | keep |
| `viewer.css:17-18` | `الحاسوب السحابي غير مهيأ` / `لا يوجد حاسوب متصل بهذا الخادم حالياً.` | honest, specific | keep |

**Patterns to formalise (all already present somewhere — codify, don't invent):**
1. Empty state = what it is + why it is empty + the one action that fills it (`DetailsPanel.tsx:92`, `Sidebar.tsx:115`).
2. Errors = what failed + what to do; raw technical detail behind a disclosure (`Cards.tsx:12` is the counter-example).
3. Progress = `جارٍ …` (masdar), never `…` alone (`SignIn`, `ConversationsView` already comply).
4. No exclamation marks, no "عذراً", no "يبدو أن".
5. Second person singular masculine is the current default and is consistent; keep it (do not mix with plural).

---

## 10. Anti-AI-slop check

The named tells from `frontend-design`, scored against this codebase:

| Tell | Present? | Evidence |
|---|---|---|
| Cream + serif + terracotta | **No** | cool blue canvas, single sans |
| Near-black + neon accent | **No** | `#16233A` ink, one blue |
| Identical rounded card kit everywhere | **Partly** | `.cfg-card`, `.panel-card`, `.cfg-item`, `.task-row`, `.card` all ≈12–24 px radius + 0.5 px border + same padding; the *shape* is uniform even though the content differs |
| ALL-CAPS eyebrow labels | **No** (was) | `config.css:68` declares `text-transform: uppercase`, but `config.css:262` overrides it to `none` in the only surface that shows section labels — a rule that exists and is immediately cancelled. Delete it so it cannot come back. |
| Middle-dot meta strings | **Yes** | 6 instances (§P2-06) |
| Gradient text | **No** | the only gradients are functional (bubble sheen `chat.css:56-57`, sidebar fade `shell.css:57`, scroll edge) |
| Emoji as icon | **Yes** | reactions (`Transcript.tsx:82`), `↗` (`:80`) |
| Inter as default | **No** | IBM Plex Sans Arabic, self-hosted, subset |
| Generic "Welcome to X" hero on a tool | **No** | the app opens on the roster, not a marketing page |
| Fake screenshots / mock dashboards | **No** | theme tiles are the only mock UI, and they are honest miniatures (though the colours are wrong — P3) |
| Uniform `border-radius: 9999px` on everything | **Yes** | 34 uses (§P2-14) |
| Centred everything | **No** | messages alternate right/left, RTL aware |
| Placeholder-as-label | **No** | real `<label>`s (`config/ui.tsx:8`) |
| "Lorem" / invented metrics | **No** | all numbers come from state |

**Remaining slop surface:** three things — the capsule-everywhere radius, the middle-dot strings, and emoji-not-icons. All three are cheap to remove and all three are the ones a designer notices in the first 10 seconds. The card kit is *not* slop here because the cards carry genuinely different information architecture (approval / question / connect / draft); the fix is width and one shared shell (P1-06), not a redesign.

**One more tell worth naming:** every surface is at the same *volume*. The roster, the transcript, the settings page, the task list and the sign-in card all sit in the same tonal band (pale blue / white / 12–17 px). In a five-surface product that is fine; in an eighteen-surface product it means nothing has emphasis. The MODE split in §3 is the remedy: give Sign-in the only 28 px title, give the computer viewer the only full-bleed dark surface, keep everything else quiet.

---

## 11. What this audit deliberately did not do

- It did not propose a new visual language. `REDESIGN_PLAN.md` already fixed canvas `#DCEBFF`, action `#2F7BF6`, IBM Plex Sans Arabic and the five decisions — this audit *judges the implementation against that intent* and only proposes deltas (one darker action step, a retuned text ramp, a spacing scale).
- It did not touch `AGENTS.md`'s rule that no visual change happens without an explicit user request. Every item above is a proposal awaiting that request; `IMPROVEMENT_ROADMAP.md` is sequenced so each stage can be approved independently.
- It did not run the gates. `GATES.md` records G1–G26 green as of the previous handoff; this audit found that **G7/G23 cannot detect two of the failures it reports** (clipping at 601–773, undersized chat targets), which is itself a finding.
- It did not evaluate the server, the agent engine, or the DSH path.

## 12. Ambiguities and open questions

1. **`minimum target 44 px` vs `do not change desktop density`.** `AGENTS.md` requires ≥44 px main phone targets and forbids raising desktop density. This audit resolves it with invisible hit-area expansion (§P1-11) — confirm that is acceptable before implementing.
2. **`#2F7BF6` is a fixed decision in `REDESIGN_PLAN.md` §8.4.** P0-01 proposes keeping it as accent but introducing `--color-action: #1F63D6` for fills. If the blue must remain literally identical on buttons, the alternative is to make primary buttons *dark ink* fills (`#0B1526` on white = 15.7) and reserve blue for accents — a bigger visual change, but it keeps `#2F7BF6` untouched.
3. **Dark mode is currently "flat by intent".** There is no written rule for elevation in dark mode. P1-01 proposes a value ladder + one shadow for floating layers; that is a design decision, not a bug fix.
4. **Three settings shells** — is the full-page settings (S7) the intended final state, with the bot modal (S8) to be migrated, or are they two intentionally different things? The code suggests the former (the comment at `config.css:208` says "Three-entry settings as a full page, not a floating dialog"), but the bot settings remain a modal.
5. **`REDESIGN_PLAN.md` is uncommitted user work** (`HANDOFF.md` §8 lists `PLAN.md` etc. as untracked). This audit treats it as the design authority and does not modify it.
6. **Nothing here was verified in a browser.** Before any implementation begins, Stage 0 of the roadmap re-measures all of the above in Chromium at 375/768/1440 in both themes.

---

*Companion documents: `IMPROVEMENT_ROADMAP.md` (sequenced plan with acceptance criteria), `COMPONENT_FIXES.md` (per-component before/after with snippets and all five states), `SKILL_WORKFLOW_NOTES.md` (how the impeccable + frontend-design methodology was applied, and the commands to run next).*
