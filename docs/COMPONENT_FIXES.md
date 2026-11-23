# ANU — Component Fixes

**Companion to:** `docs/DESIGN_AUDIT.md`, `docs/IMPROVEMENT_ROADMAP.md`
**Repository:** `/home/ai/t3project/anu-ai` @ `6fa473d`
**Date:** 2026-11-23

> **Status: proposals only.** Nothing in this file has been applied. ANU's `AGENTS.md` forbids visual change without an explicit, scoped request, and `apps/web/src/styles` additionally carries a SHA-256 fingerprint in `scripts/verify-frontend-scope.mjs` that must be updated in the same commit as any CSS edit (`HANDOFF.md` §4).

---

## 0. How each entry is written

Every component below gets the same five blocks:

1. **Current state** — what the code does today, with `path:line`.
2. **Proposed alternative** — the change, in one paragraph, plus *why*.
3. **Snippets** — indicative TSX and/or CSS. Not final code; meant to be adapted to the existing conventions (one-line components are replaced by readable ones, no new dependencies, no CSS-in-JS).
4. **States** — the five required states, **default · loading · empty · error · success**, each with the visual and the accessible contract. Interactive components additionally get hover / focus-visible / active / disabled, per impeccable's craft floor.
5. **Acceptance** — how to prove it, tied to a gate that already exists where possible.

**Token names used below** come from the Stage 1 proposal in `IMPROVEMENT_ROADMAP.md`:

```css
/* additions, both themes */
--color-action: #1F63D6;        /* filled buttons; 5.51:1 with white */
--color-action-hover: #1652BC;  /* 7.08:1 */
--color-on-action: #FFFFFF;
--color-accent: #2F7BF6;        /* rings, links, icons, selection (unchanged brand blue) */
--text-1: #16233A;              /* 15.7:1 */
--text-2: #576171;              /* 6.26:1 */
--text-3: #6A7281;              /* 4.84:1 white / 4.61:1 sidebar / 4.47:1 canvas */
--text-4: #A2A7B0;              /* NON-TEXT ONLY: rules, dividers, hairlines */
--space-1..12: 4/8/12/16/20/24/32/40/48/64/80/96;
--radius-control: 10px;
--focus-ring: #2F7BF6;  --focus-halo: #FFFFFF;   /* dark: #8CB4FF / #0D1524 */
```

Existing names (`--color-primary`, `--color-text-tertiary`, …) stay valid as deprecated aliases for one release so no file has to change twice.

---

## 1. `Card` — the missing shared shell

### Current state

Four cards, each written as a **single 400–900 character JSX line**, each repeating the same head/body/actions skeleton, each with its own width and its own resolved treatment:

- `apps/web/src/components/cards/Cards.tsx:24` — `ApprovalCard`, one line, 1 086 characters
- `apps/web/src/components/cards/Cards.tsx:30-33` — `QuestionCard`, split but still dense
- `apps/web/src/components/cards/Cards.tsx:45` — `ConnectCard`, one line, 1 013 characters
- `apps/web/src/components/cards/Cards.tsx:55` — `DraftCard`, one line, 1 421 characters

Widths: `.card { width: 414px }` (`cards.css:2`) vs `.question-card { width: 560px }` (`cards.css:18`). Shadows: `--shadow-card` vs a 1 px inset ring. Resolved treatment: `.card__outcome` (icon + text) vs `.question-card.is-resolved` (greys every option, `cards.css:32-34`). Two inline `style={{}}` escape hatches survive inside the card body (`Cards.tsx:32`, `:55`).

### Proposed alternative

One `Card` component with slots, `width: min(480px, 100%)`, one shadow, one resolved treatment. The four bodies become **content**, not layout. This is the single change that makes the transcript look composed rather than assembled, and it deletes the last inline styles in the component directory.

### Snippets

```tsx
// apps/web/src/components/cards/Card.tsx  (new)
import type { ReactNode } from 'react';

export function Card({
  wide, resolved, head, children, actions, outcome, error, className = '',
}: {
  wide?: boolean;
  resolved?: boolean;
  head: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  outcome?: ReactNode;
  error?: ReactNode;
  className?: string;
}) {
  return (
    <article className={`card${wide ? ' card--wide' : ''}${resolved ? ' is-resolved' : ''} ${className}`}>
      <header className="card__head">{head}</header>
      {children && <div className="card__body">{children}</div>}
      {actions && <div className="card__actions">{actions}</div>}
      {outcome && <div className="card__outcome">{outcome}</div>}
      {error && <p className="card__error" role="alert">{error}</p>}
    </article>
  );
}

export function CardTitles({ title, sub }: { title: ReactNode; sub?: ReactNode }) {
  return (
    <div className="card__titles">
      <h3 className="card__title">{title}</h3>
      {sub && <div className="card__sub">{sub}</div>}
    </div>
  );
}
```

```css
/* cards.css — replaces the .card and .question-card width/box-shadow rules */
.card {
  width: min(480px, 100%);
  background: var(--color-bg-pane);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
  display: flex; flex-direction: column;
  overflow: hidden;                 /* was `clip`: it clipped the focus ring, P0-02 */
}
.card--wide { width: min(560px, 100%); }
.card__title { font: 600 15px/22px var(--font-sans); color: var(--text-1); margin: 0; }
.card__sub   { font: 400 13px/18px var(--font-sans); color: var(--text-2); }
.card__outcome { display: flex; align-items: center; gap: 6px; padding: 12px 16px 16px;
                 font: 400 13px/18px var(--font-sans); color: var(--text-3); }
.card__outcome.is-success { color: var(--color-success-text); }
.card__outcome.is-danger  { color: var(--color-danger-text); }
```

### States

| State | Visual | Accessible / behavioural contract |
|---|---|---|
| **Default** | Pane surface, 480 wide, 16 px inner padding, title 15/600 + sub 13/400 | `<article>` with a real `<h3>`; the card is a landmark-free region (no `role` needed) |
| **Loading** | Keep the card frame; actions disabled; the pressed action shows an 14 px spinner + `جارٍ…`; no width shift | `aria-busy="true"` on the actions row; the spinner is `aria-hidden`; the label change is inside the button so its accessible name stays stable via `aria-label` |
| **Empty** | A card whose `body` is absent renders head + actions only — no empty `<div>` reserved | No extra DOM; the layout gap is not reserved |
| **Error** | `.card__error` below the actions, `--color-danger-text`, 13/18, with the raw message behind a `<details>` | `role="alert"`; actions re-enable; focus does **not** move |
| **Success** | Actions replaced by `card__outcome` in `--color-success-text` with a check icon | Outcome text is the *same string* the user clicked (see §2) |

**Interactive extras:** cards are not focusable themselves, so hover/active live on their controls. The card must not swallow `:focus-visible` — hence `overflow: hidden` over `clip`.

### Acceptance

`grep -n "style={{" apps/web/src/components/cards/Cards.tsx` → 0. All four cards render through `Card`; `audit-product.mjs` shows cards at 480 (approval/connect/draft) and 560 (question) at 1440, 100 % at 390.

---

## 2. `ApprovalCard` — the highest-stakes control in the product

### Current state

```tsx
// Cards.tsx:24 (abridged for readability; the real file is one line)
<div className="card__actions">
  <button className="btn btn--secondary" …>عدم السماح</button>
  <button className="btn btn--secondary" …>السماح دائماً</button>
  <button className="btn btn--primary"    …>سماح</button>
</div>
```

Three problems at once:

1. **Copy mismatch.** The outcome vocabulary is `سُمح مرة واحدة / مسموح دائماً / غير مسموح` (`Cards.tsx:18`), but the buttons say `سماح / السماح دائماً / عدم السماح`. The word the user clicks is not the word they read back.
2. **`سماح` is a bare noun** — it reads as "permission", not "allow this once". Next to `السماح دائماً` the distinction is invisible.
3. **Order.** DOM order is deny → always → allow; in an RTL flex row that renders right-to-left as *allow, always, deny*, so the destructive option sits at the far **left**, i.e. the point where the eye stops. The primary action is at the reading *start*.

Also: `--color-primary` background with `--color-bg-chrome` text = 3.29:1 (P0-01), and `السماح دائماً` has no confirmation step even though it is permanent.

### Proposed alternative

Two grants grouped, denial separated, strings reused verbatim from the outcome map. `السماح دائماً` becomes a two-step confirm (reusing the existing `ConfirmButton` pattern from `config/ui.tsx:13-19`) because it is irreversible.

### Snippets

```tsx
const APPROVAL_LABEL = {
  allow:  'السماح مرة واحدة',
  always: 'السماح دائماً',
  deny:   'عدم السماح',
} as const;

// outcome strings stay exactly as they are — the card now reads back what was chosen
const APPROVAL_OUTCOME = { allowed: APPROVAL_LABEL.allow, always: APPROVAL_LABEL.always,
                           denied: APPROVAL_LABEL.deny, expired: 'انتهت الصلاحية' };

<Card
  head={<><ToolkitLogo … /><CardTitles title={body.title} sub={name} /></>}
  actions={
    <div className="card__actions card__actions--split">
      <button className="btn btn--ghost" disabled={!!busy} onClick={() => decide('deny')}>
        {APPROVAL_LABEL.deny}
      </button>
      <div className="card__actions-group">
        <button className="btn btn--secondary" disabled={!!busy} onClick={() => confirmAlways()}>
          {APPROVAL_LABEL.always}
        </button>
        <button className="btn btn--primary" disabled={!!busy} onClick={() => decide('allow')}>
          {APPROVAL_LABEL.allow}
        </button>
      </div>
    </div>
  }
  error={error}
>
  {body.detail}
</Card>
```

```css
.card__actions--split { justify-content: space-between; }
.card__actions-group { display: flex; gap: 8px; }
.card__actions-group .btn { flex: 0 0 auto; }   /* grants size to their label, not to 1/3 */
```

RTL result, left → right: **السماح مرة واحدة · السماح دائماً …………… عدم السماح**. The two positive options are adjacent (they are variants of one decision), the refusal is alone at the edge — which is the correct grouping boundary, not the correct "safe zone".

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Pane card, toolkit logo 44, title 15/600, sub 13/400 in `--text-2`, detail 14/20, three buttons | Each button is a real `<button type="button">`; the grants are in a labelled group (`role="group" aria-label="مستوى السماح"`) |
| **Loading** | Pressed button disabled + label `جارٍ…`; other two disabled at 40 %; card keeps height | `aria-busy="true"` on the actions row; `aria-live="polite"` announces the outcome on arrival |
| **Empty** | Not applicable (a card always carries a title) — but a card with no `detail` renders head + actions with no reserved gap | — |
| **Error** | Inline `card__error` with `role="alert"`, actions re-enabled, no navigation | Error copy: `تعذر تنفيذ الطلب. أعد المحاولة.` + raw message behind `<details>` |
| **Success** | Actions replaced by `card__outcome.is-success` = a check + `سُمح مرة واحدة` | Same string as the button; announced once (not per token) |

**Hover:** `--color-bg-hover` on ghost/secondary. **Focus-visible:** two-tone ring (§16). **Active:** 1 px translate. **Disabled:** `--color-action` at 33 % + `--text-3` label; `cursor: not-allowed`; `aria-disabled` is *not* used in place of the attribute.

### Acceptance

Clicking a grant produces the identical string in `card__outcome`. Contrast harness: all three buttons ≥4.5:1 in both themes. `السماح دائماً` requires two clicks, and the confirm state auto-reverts after 4 s (matching `ConfirmButton`, `ui.tsx:16`).

---

## 3. `QuestionCard` — a card that promises keyboard shortcuts it does not have

### Current state

- Keycaps `A`/`B`/`C` (`Cards.tsx:29-32`, `cards.css:25-29`) with **no key handler anywhere in the file** — the visual promises a shortcut that does not exist.
- `.question-card { width: 560px }` (`cards.css:18`) vs 414 for every other card.
- Resolved state greys the options with `--color-text-quaternary` = 2.33–2.42:1 (`cards.css:33`), so the *answer the user gave* becomes unreadable — the one piece of history worth keeping.
- A check icon is pushed with `style={{ marginLeft: 'auto', marginTop: 6 }}` (`Cards.tsx:32`) — a physical `marginLeft` inside an RTL card, plus an inline style.
- `.question-option { text-align: left }` (`cards.css:23`) pins wrapped Arabic to the physical left.

### Proposed alternative

Implement the shortcut it already advertises (`A`/`B`/`C` scoped to the focused card, declared with `aria-keyshortcuts`), and keep the chosen answer at full contrast after resolution while muting the ones the user did not pick. Shortcut scoping matters: a global letter handler would fire while the user types in the composer.

### Snippets

```tsx
const ref = useRef<HTMLDivElement>(null);
const [active, setActive] = useState(0);

const onKeyDown = (e: React.KeyboardEvent) => {
  if (!pending || busy) return;
  const i = e.key.toUpperCase().charCodeAt(0) - 65;
  if (i >= 0 && i < body.options.length) { e.preventDefault(); answer(i); }
};

<div className="question-card" ref={ref} onKeyDown={onKeyDown} tabIndex={-1}
     aria-keyshortcuts={body.options.map((_, i) => String.fromCharCode(65 + i)).join(' ')}>
  …
  <button
    className={`question-option${chosen ? ' is-chosen' : ''}`}
    role="radio" aria-checked={chosen}
    onKeyDown={/* arrow keys move `active` */} …
  >
    <span className="question-option__key" aria-hidden>{letters[i]}</span>
    <span className="question-option__label">{opt}</span>
    {chosen && <Icon name="check" size={14} className="question-option__check" />}
  </button>
</div>
```

```css
.question-option { text-align: start; }        /* was `left` */
.question-option__check { margin-inline-start: auto; align-self: center; flex: 0 0 auto; }

/* resolved: keep the chosen answer legible, mute the rest */
.question-card.is-resolved .question-option:not(.is-chosen) .question-option__label { color: var(--text-3); }
.question-card.is-resolved .question-option.is-chosen .question-option__label { color: var(--text-1); font-weight: 500; }
.question-card.is-resolved .question-option__key { color: var(--text-3); }
.question-card.is-resolved .question-option.is-chosen .question-option__key {
  background: var(--bot-action, var(--color-action)); color: var(--color-on-action);
}
```

If the shortcut is rejected: replace the keycap with a neutral radio dot and drop `role="radio"` — but do not keep a keycap that lies.

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Wide card 560, question 15/600, hint 14/20 `--text-3`, options as a `radiogroup` with 24 px keycaps | `role="radiogroup"` + `role="radio"` + `aria-checked`; single tab stop with roving tabindex |
| **Loading** | All options disabled; the pressed option shows a check-spinner; hint becomes `جارٍ إرسال إجابتك…` | `aria-busy` on the group; the hint is `aria-live="polite"` |
| **Empty** | A question with zero options should never render — guard in `QuestionCard` and fall back to a plain notice row | No empty card frame |
| **Error** | `card__error` under the options, options re-enabled, chosen state cleared | `role="alert"`; the answer is not lost from the composer-side state |
| **Success** | Hint `تمت الإجابة`, chosen option at `--text-1` with a filled keycap, others at `--text-3`, skip link removed | Announced once: `تمت الإجابة` |

**Hover:** row background `--color-bg-hover`, keycap fills with `--color-accent` (non-text use, 3:1 is enough). **Focus-visible:** ring **inside** the option (`outline-offset: -2px`) so it is not clipped by the card. **Active:** background stays hover value. **Disabled (resolved):** `opacity: 1` — resolved is *not* disabled-looking, it is *answered*-looking.

### Acceptance

Pressing `A` on a focused card answers; pressing `A` while focus is in the composer types `a`. Resolved card: chosen label contrast ≥4.5:1 (currently 2.42). No `text-align: left` in `cards.css`.

---

## 4. `ConnectCard` — a button that changes width mid-task

### Current state

```tsx
// Cards.tsx:45
<button className="btn btn--primary" …>{waiting ? 'بانتظار تسجيل الدخول…' : 'ربط'}</button>
```

The primary button **becomes** a status line. Two consequences: the button resizes (because `.card__actions .btn { flex: 1 1 0 }` at `cards.css:12` keeps the width but the label wraps to two lines at 480 px), and the actual state ("a popup is open, finish there") is compressed into a button label with an ellipsis. On success there is no announcement at all — the card just swaps to `تم ربط Slack`, which a screen reader will not notice. `api.connect` failures land in `card__error` but the popup is closed before the throw, so the user loses the OAuth tab *and* gets a terse message.

### Proposed alternative

Keep the button label stable (`ربط`), add a spinner inside it, and put the waiting message **beside** the card as a status line. Announce both transitions. Do not close the popup on a *network* failure before the URL is known — close it only when the popup was opened but never navigated.

### Snippets

```tsx
<Card
  head={<><ToolkitLogo name={body.toolkitName} logo={body.logo} size={44} />
        <CardTitles title={`ربط ${body.toolkitName}`} sub={body.reason} /></>}
  actions={pending && (
    <>
      <button className="btn btn--secondary" disabled={busy} onClick={skip}>تخطي</button>
      <button className="btn btn--primary" disabled={busy} aria-busy={waiting} onClick={connect}>
        {busy ? <><Spinner /> جارٍ الفتح…</> : waiting ? <><Spinner /> بانتظار الموافقة</> : 'ربط'}
      </button>
    </>
  )}
  outcome={!pending && (
    <span className={body.status === 'connected' ? 'is-success' : 'is-danger'}>
      <Icon name={body.status === 'connected' ? 'check' : 'close'} size={14} />
      {body.status === 'connected' ? `تم ربط ${body.toolkitName}` : 'تم تخطي الربط'}
    </span>
  )}
  error={error}
/>
{waiting && (
  <p className="card__status" role="status">
    أكمل تسجيل الدخول في النافذة الجديدة. ستُحدَّث البطاقة تلقائياً.
  </p>
)}
```

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Logo 44, `ربط {name}`, reason 13/400, two buttons equal width | Button label is exactly `ربط`; the toolkit name is in the heading, not the button |
| **Loading** | Spinner + `جارٍ الفتح…` inside the button (label width held by `min-width: 128px`), status line appears under the card | `aria-busy` on the button; status line `role="status"`; no layout shift beyond the added line |
| **Empty** | A connect card with no `reason` omits the sub-line entirely | No blank 20 px row |
| **Error** | `card__error` + a retry that re-invokes `connect`; status line removed | `role="alert"`; popup closed only if it was never navigated |
| **Success** | `تم ربط Slack` in `--color-success-text` with a check; actions gone | One polite announcement; `connectionsVersion` refresh already triggers it (`Cards.tsx:40`) |

**Hover / focus / active / disabled:** as §16. The `waiting` state must keep the button *enabled enough* to read — do not grey the label to 3:1 while it says the only thing the user needs.

### Acceptance

The primary button's bounding box does not change width between `ربط` and `جارٍ الفتح…` (±2 px). A failed connect leaves the popup closed and shows an actionable message. Success is announced.

---

## 5. `DraftCard` — the best card, with three leaks

### Current state

The draft card is genuinely the strongest card: real email layout (from / to / subject / body), a copy affordance, and a two-action footer. Leaks:

- Inline padding twice: `style={{ padding: '0 16px 16px' }}` (`Cards.tsx:55`) and `style={{ padding: '0 16px 12px' }}` (`:55`), duplicating `cards.css:13-14`.
- `.draft-card__to-avatar { background: #2F3336 }` (`cards.css:49`) — a near-black circle in a blue app, the only hardcoded avatar colour in the card family.
- Copy success is a 1.2 s icon swap with **no announcement** (`Cards.tsx:53`), and a clipboard failure is swallowed by `catch { /* ignore */ }`.
- `.draft-card__copy { width: 20px; height: 44px }` (`cards.css:44`) — a 20 px-wide hit target, below the product's own 44 px rule (P1-11).

### Proposed alternative

Move the paddings into variant classes, replace the hardcoded avatar with the bot/user colour variable, announce copy success and failure, and give the copy button a 44 × 44 hit area while keeping the 20 px visual.

### Snippets

```tsx
const copy = async () => {
  try {
    await navigator.clipboard.writeText(body.text);
    announce('تم نسخ المسودة');
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  } catch {
    announce('تعذر النسخ. حدد النص وانسخه يدوياً.');
  }
};
```

```css
.draft-card .card__outcome { padding: 0 16px 16px; }     /* was inline */
.draft-card .card__error   { padding: 0 16px 12px; }      /* was inline */
.draft-card__to-avatar { background: var(--bot-action, var(--color-accent)); color: var(--color-on-action); }
.draft-card__copy { width: 20px; height: 44px; position: relative; }
.draft-card__copy::before { content: ''; position: absolute; inset: 0 -12px; }  /* 44px hit area */
```

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | 44 px channel tile in `--color-action`, channel 14/500, handle 14/400 `--text-2`, to/subject/body hierarchy, two equal buttons | `<h3>` channel; `dir="auto"` on `body.text` (already present) |
| **Loading** | `إرسال` swaps to `جارٍ الإرسال…`; `تجاهل` disabled | `aria-busy`; focus stays on the send button |
| **Empty** | A draft with no subject omits the subject row (already correct); a draft with empty body renders `لا يوجد نص في هذه المسودة` in `--text-3` instead of a zero-height block | Readable fallback, not an empty box |
| **Error** | `card__error` under the actions; both buttons re-enabled; copy of the failure names what to do | `role="alert"` |
| **Success** | `أُرسلت` in `--color-success-text` + check; or `تم تجاهلها` in `--text-3` | Outcome uses `is-success` / `is-neutral` classes rather than one grey for both (P3-05) |

**Copy control states:** idle (`copy` icon at 40 %), hover (`--color-bg-hover`, icon 70 %), focus-visible (ring), success (`check` + live announcement), error (announcement, icon unchanged), disabled (never — copy is always safe).

### Acceptance

No inline `style` in the draft card. Copy button hit area ≥44 px, visual 20 px unchanged. Copy success announced exactly once.

---

## 6. Composer — keep it, harden the edges

### Current state

The composer is the most accessible component in the app: `role="combobox"`, `aria-autocomplete`, `aria-controls`, `aria-expanded`, `role="listbox"`/`role="option"` for `/goal @`, IME-safe Enter (`!e.nativeEvent.isComposing`, `Composer.tsx:191`), `dir="auto"`, 16 px input on mobile to prevent iOS zoom (`chat.css:230`). Do not rebuild it.

Issues are at the edges:

- `28 × 28` attach / send / mic buttons (`chat.css:158-172`) — the project's own 44 px phone rule (G23) is violated exactly where the thumb lands.
- The send button uses `var(--bot-action, var(--color-primary))`, so on a per-bot accent its contrast with white is whatever the bot colour happens to give (orange `#FD690F` = 2.92:1).
- Placeholder is `--color-text-quaternary` = 2.42:1 (`chat.css:168`).
- No `padding-bottom: env(safe-area-inset-bottom)` (`chat.css:146`) although `voice.css:5` already uses the env var — inconsistent support for the same device class.
- Error bar `chat.css:175-178` has no `role="alert"`, so a send failure is silent to AT (`Composer.tsx:123`).

### Snippets

```css
.composer__area { padding-bottom: max(16px, env(safe-area-inset-bottom)); }
.composer__btn, .composer__cta { position: relative; }
.composer__btn::before, .composer__cta::before { content: ''; position: absolute; inset: -8px; }  /* 44px hit */
.composer__cta { background: var(--color-action); color: var(--color-on-action); }
.composer__cta:hover { background: var(--color-action-hover); }
.composer__input::placeholder { color: var(--text-3); }
```

```tsx
{error && <div className="composer__error" role="alert">{error}</div>}
```

Per-bot branding should colour the *avatar and rings*, never the primary button — a user-supplied accent cannot be trusted to carry a 4.5:1 label.

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | 24 px radius field, placeholder `راسل {name}` in `--text-3`, send button visible-and-disabled when empty | `aria-label` on the textarea; send `aria-disabled` mirrors the visual |
| **Loading** | Send becomes stop (interrupt) while the agent runs; field stays editable; a subtle progress hairline at the top of the field | `aria-label` changes to `إيقاف`; `aria-busy` on the send button only |
| **Empty** | Placeholder + `+` attach + mic; no fake text | Placeholder is not a label substitute — the field has an accessible name |
| **Error** | Bar above the field, `role="alert"`, `--color-danger-text`, dismissible; text is preserved | Focus returns to the field, the message is not cleared |
| **Success** | After send: field clears, attachments clear, focus returns (`Composer.tsx:124` does this) | Confirmation is the appearance of the message, not a toast — no double signal |

**Hover:** `--color-bg-hover` on the icon buttons only. **Focus-visible:** two-tone ring with `outline-offset: -2px` so the ring stays inside the 24 px radius. **Active:** scale 0.96 for 90 ms (the existing `composer-send` spring is acceptable here — it is the only place the bounce is earned). **Disabled:** send at 40 % with `--text-3` icon.

### Acceptance

Every composer control has a ≥44 px hit area on a coarse pointer at 390 wide. Send-button contrast ≥4.5:1 for *every* bot accent, or the accent is no longer used there. `composer__error` is `role="alert"`.

---

## 7. Message bubble + attachment tile

### Current state

Good bones: two tail corners, `white-space: pre-wrap`, `overflow-wrap: anywhere` for long Arabic words, `max-width: 640px`, images in a grid, user text as plain `InlineText`, agent text as `Markdown` (`Transcript.tsx:73-81`).

Leaks:

- `max-width: 640` inside a `1080` column → 440 px of dead measure at 1440 (`chat.css:35` vs `:52`).
- Attachment tile ends with a literal `↗` glyph (`Transcript.tsx:80`).
- `.bubble__attachment` is defined **twice** with different radius and padding: `chat.css:334` (radius 10, `min-width: 250px`) and `content.css:18` (radius 16, `width: 310px`). The later import silently wins — a CSS-integrity bug, not a style choice.
- User attachments force `background: #FFFFFF` and `color: #16233A` in **both** themes (`chat.css:335-336`), so a dark-mode user bubble contains a bright white tile.
- `.bubble { animation: message-in 240ms both }` is unconditional (`chat.css:292`), so opening a 40-message conversation animates all 40.
- `.bubble__tools` and `.bubble__time` appear only on hover/focus-within (`chat.css:319-325`), making reply unreachable on touch.

### Snippets

```css
/* transcript measure: one column, one width */
.transcript__col { max-width: 720px; margin-inline: auto; align-items: stretch; }
.bubble { width: fit-content; max-width: min(640px, 100%); }
.bubble.is-new { animation: message-in 240ms var(--ease-out) both; }  /* only the sent one */

/* delete content.css:18 — one owner for the tile */
.bubble__attachment {
  border-radius: var(--radius-control);
  min-width: min(250px, 100%);
  background: var(--color-bg-pane);
  border: 1px solid var(--color-border-tertiary);
}
.bubble.is-user .bubble__attachment {
  background: #FFFFFF14;                       /* tint over the action fill, both themes */
  border-color: #FFFFFF38;
  color: inherit;
}
@media (pointer: coarse) {
  .bubble__tools, .bubble__time { opacity: 1; }
  .bubble__tool { width: 32px; height: 32px; }
}
```

```tsx
<span className="bubble__attachment-open" aria-hidden>
  <Icon name="external_link" size={14} />
</span>
```

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Agent: pane bg, 20 px bubble radius, tail at inline-start; user: `--color-action`, white text, tail at inline-end | `dir="auto"` per run (already); `lang` inherited |
| **Loading** | Streaming caret as a 2 px block after the last character; no spinner in the bubble | `aria-live="polite"` on a wrapper that receives **final** text only (P2-10) |
| **Empty** | An empty agent reply renders nothing, not a zero-width bubble | Guard in `Transcript` |
| **Error** | A failed run renders a `notice` row (already exists, `chat.css:108`) with a retry affordance, not an error-coloured bubble | Notice has `role="status"`; the retry is a real button |
| **Success** | Final text, timestamp on hover (always visible on coarse pointers), tools revealed | Completion announced once: `تم الرد` |

### Acceptance

At 1440, bubble right edge (RTL start) aligns with the composer's start edge within 1 px. Opening an existing conversation animates 0 bubbles; sending one animates exactly 1. Reply is reachable by touch.

---

## 8. Reaction chip — content pretending to be a control

### Current state

`Transcript.tsx:82` renders the raw emoji inside `.reaction-chip` (`chat.css:312-318`): 24 px min-height, `cursor: default`, border, radius-full, and an `aria-label` that repeats the emoji name plus `· تفاعل الوكيل`. It looks tappable and does nothing. Emoji metrics differ per OS, so the chip's height shifts between machines. The middle dot is the slop tell.

Reactions are agent-only by product decision (`PLAN.md` §6) — so no picker should be added; the fix is presentation, not interaction.

### Proposed alternative

Render the reaction as **metadata**, not a chip: a muted inline run appended to the bubble's meta line, emoji at 14 px with a declared emoji font stack, count in `--text-3` with tabular numerals. One accessible name, no repetition.

### Snippets

```tsx
{reaction && (
  <span className="bubble__reaction">
    <span className="bubble__reaction-emoji" aria-hidden>{reaction.emoji}</span>
    <span className="bubble__reaction-count">{reaction.count > 1 ? `×${reaction.count}` : ''}</span>
    <span className="sr-only">{`تفاعل الوكيل: ${reaction.emoji}`}</span>
  </span>
)}
```

```css
.bubble__reaction { display: inline-flex; align-items: center; gap: 4px;
                    font: 400 12px/16px var(--font-sans); color: var(--text-3);
                    font-variant-numeric: tabular-nums; }
.bubble__reaction-emoji { font-size: 14px; line-height: 1;
  font-family: 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif; }
```

If a chip is non-negotiable: 28 px tall, `role="img"`, `aria-label="تفاعل الوكيل: 😄"` (once), no `cursor: default`, no hover background.

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Small inline `😄 ×2` after the timestamp, `--text-3` | One accessible name |
| **Loading** | N/A — reactions are final agent output | — |
| **Empty** | No reaction → no node, no reserved space | — |
| **Error** | N/A | — |
| **Success** | Same as default (a reaction is already a success signal) | Announced with the message, not separately |

### Acceptance

`grep -rn "reaction-chip"` → 0. No non-interactive element with `cursor: default` + pill styling remains. Screen reader reads the emoji name once.

---

## 9. Bot row — the roster's most-repeated element

### Current state

`.bot-row` is 54 px tall with a 14/20 name, a 13/18 preview, a 40 px avatar and a status dot. Three defects:

- Four `letter-spacing` declarations on Arabic text (`shell.css:29,46,47,67`), violating `REDESIGN_PLAN.md` §6.3.
- `height: 54px` with 38 px of text inside 16 px of padding = **zero slack**; at 1.5× line-height the Arabic descenders clip (WCAG 1.4.12).
- `aria-current={selected || undefined}` (`Sidebar.tsx:27`) is applied to the roster but not to the pinned tile or the collapsed rail, so the selected state is invisible to AT in two of three presentations.

### Snippets

```css
.bot-row {
  min-height: 54px;                /* was height */
  padding: 8px 10px;
  letter-spacing: normal;          /* explicit reset documents the rule */
  text-align: start;
}
.bot-row__name { font: 500 14px/20px var(--font-sans); color: var(--text-1); }
.bot-row__preview { font: 400 13px/18px var(--font-sans); color: var(--text-2); }
```

```tsx
<button className="bot-row" aria-current={selected ? 'true' : undefined} …>
```

Apply `aria-current` identically in `BotRow`, the pinned tile (`Sidebar.tsx:102-106`) and the rail (`:109-111`) — or convert all three to `role="listbox"` + `aria-selected`, which is the better fit for a selectable set. Pick one; do not stay half-applied.

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | 40 px avatar, name 14/500, preview 13/400 truncated to one line, status dot 8 px with a 2 px ring | One button per bot; `aria-current="true"` when selected |
| **Loading** | Roster skeleton: 6 rows at 60 % opacity, no shimmer | `aria-busy="true"` on the list; skeleton nodes are `aria-hidden` |
| **Empty** | The search empty state, already excellent (`Sidebar.tsx:115`): `لا توجد بوتات تطابق` + `جرّب اسماً آخر` + the create action | The create action is separate from the "no results" message (today they are conflated in one block) |
| **Error** | List-level error with retry, not a silent empty list | `role="alert"` + a retry button |
| **Success** | Selected row: `--color-bg-hover` or a 2 px `--color-accent` inline-start bar (not both) | Selected state announced by `aria-current` |

**Hover:** `--color-bg-hover`. **Focus-visible:** ring inside the row. **Active:** 0.5 px translate. **Disabled:** N/A.

### Acceptance

`grep -c "letter-spacing: [0-9]" styles/*.css` → 1 (only the reset). Row survives a 1.5× line-height injection without clipping. Selected state exposed in all three presentations.

---

## 10. Details panel tabs — a tablist without panels

### Current state

`DetailsPanel.tsx:84-88` declares `role="tablist"` and three `role="tab"` buttons. The content container (`:89-96`) is a plain `<div>`: no `role="tabpanel"`, no `id`, no `aria-controls`, no `aria-labelledby`. All three tabs are tab stops (a tablist should be one). The active tab is signalled by a 1 px border plus `translateY(-1px)` (`details.css:23`) — a hover signal for a persistent state.

### Snippets

```tsx
const tabs = [
  { id: 'about',  label: 'نبذة' },
  { id: 'tasks',  label: 'المهام' },
  { id: 'runs',   label: 'التشغيلات' },
] as const;

<div role="tablist" aria-label="أقسام البوت" className="details__tabs"
     onKeyDown={onArrowKeys}>
  {tabs.map((t) => (
    <button key={t.id} role="tab" id={`tab-${t.id}`}
      aria-selected={tab === t.id}
      aria-controls={`panel-${t.id}`}
      tabIndex={tab === t.id ? 0 : -1}
      onClick={() => setTab(t.id)}>{t.label}</button>
  ))}
</div>
<div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0}>
  …
</div>
```

```css
.details__tabs [role='tab'] { border-bottom: 2px solid transparent; }
.details__tabs [role='tab'][aria-selected='true'] {
  border-bottom-color: var(--color-accent);
  color: var(--text-1);
  transform: none;                /* remove the hover-like lift */
}
```

`onArrowKeys` moves selection with `←`/`→` and respects RTL (ArrowRight goes to the previous tab when `dir=rtl`).

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Three text tabs, active underlined 2 px in `--color-accent`, content below | Roving tabindex; `aria-selected`; panel labelled by its tab |
| **Loading** | Panel shows a 3-line skeleton (not a spinner) for the runs list | `aria-busy` on the panel |
| **Empty** | `DetailsPanel.tsx:92` copy is the model: `اطلب من الوكيل في المحادثة جدولة مهمة، وستظهر هنا.` — reuse this pattern in every tab | Empty text explains the model, not the absence |
| **Error** | Panel-level retry row | `role="alert"` |
| **Success** | N/A for a static panel; a saved bot setting shows a transient `تم الحفظ` in the panel footer | Announced politely |

### Acceptance

Keyboard: `Tab` reaches the tablist once, arrows move selection, the panel is announced with the tab name. `audit-keyboard.mjs` passes.

---

## 11. Task row — four wrappers for one line of text

### Current state

`.task-row` nests `.task-row__main` inside another flex layer, hides the state chip on mobile (`config.css:157`), and hardcodes `text-align: left` in two places (`config.css:151,177`). The chip is the fastest way to read a task's state on a phone — and it is the thing removed on a phone.

### Snippets

```css
.task-row { display: grid; grid-template-columns: 1fr auto; align-items: center;
            gap: 12px; min-height: 56px; padding: 12px 16px; text-align: start; }
.task-row__title { font: 500 14px/20px var(--font-sans); color: var(--text-1); }
.task-row__meta  { font: 400 13px/18px var(--font-sans); color: var(--text-3); }

@media (max-width: 600px) {
  .task-row { grid-template-columns: 1fr; gap: 6px; }
  .task-chip { display: inline-flex; }      /* was hidden — restore it */
}
```

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Title 14/500, meta 13/400 (`التالي غداً 9:00`), state chip (`بانتظارك` / `جارٍ العمل` / `مكتملة`) | Chip text is the state, colour is secondary information only |
| **Loading** | `جارٍ العمل` chip + a 2 px indeterminate bar under the row | Announced by the activity line, not per row |
| **Empty** | `لا توجد مهام مجدولة بعد` + the model explanation from `DetailsPanel.tsx:92` | One action: `جدولة مهمة` (opens the composer with a prefilled `/goal`) |
| **Error** | `تعذر التحديث` + retry inline | `role="alert"` |
| **Success** | `مكتملة` in `--color-success-text`, timestamp of the last run | Read back with the run time, not alone |

### Acceptance

One flex/grid layer instead of four. Chip visible at 390. No `text-align: left`.

---

## 12. Settings row + `Field` — one primitive for three shapes

### Current state

Three row implementations (`cfg-row` `config.css:87-93`, `app-settings__simple-item` `config.css:216`, `account-view__items button` `chat.css:264`), two section-label styles (uppercase at `config.css:68`, neutralised at `config.css:262`), and a `Field` (`config/ui.tsx:7-9`) that renders a `label` + hint but has no error slot and never sets `aria-invalid`/`aria-describedby` except in one hand-written case (`BotSettingsModal.tsx:63`).

### Snippets

```tsx
export function SettingRow({ title, sub, control, onClick }: { … }) {
  const content = (
    <>
      <span className="setting-row__text">
        <span className="setting-row__title">{title}</span>
        {sub && <span className="setting-row__sub">{sub}</span>}
      </span>
      {control}
    </>
  );
  return onClick
    ? <button type="button" className="setting-row" onClick={onClick}>{content}</button>
    : <div className="setting-row">{content}</div>;
}

export function Field({ label, hint, error, htmlFor, children }: …) {
  const hintId = htmlFor ? `${htmlFor}-hint` : undefined;
  const errorId = htmlFor && error ? `${htmlFor}-error` : undefined;
  return (
    <div className="cfg-field">
      <label className="cfg-field__label" htmlFor={htmlFor}>{label}</label>
      {cloneElement(children as ReactElement, {
        'aria-invalid': error ? true : undefined,
        'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
      })}
      {hint && <div className="cfg-field__hint" id={hintId}>{hint}</div>}
      {error && <div className="cfg-field__error" id={errorId} role="alert">{error}</div>}
    </div>
  );
}
```

```css
.setting-row { display: grid; grid-template-columns: 1fr auto; align-items: center;
               gap: 12px; min-height: 56px; padding: 12px 16px; text-align: start;
               border-radius: var(--radius-control); }
.setting-row__title { font: 500 14px/20px var(--font-sans); color: var(--text-1); }
.setting-row__sub { font: 400 13px/18px var(--font-sans); color: var(--text-2); }
.cfg-section__label { text-transform: none; letter-spacing: normal; }  /* delete the uppercase */
```

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Title + sub left, control right (in RTL: start/end), 56 min-height, hover background when clickable | Clickable rows are `<button>`; static rows are not focusable |
| **Loading** | Control in place, disabled, with a 40 % skeleton for async values | `aria-busy` on the row |
| **Empty** | A section with no rows is not rendered at all (no empty header) | — |
| **Error** | Field error under the input, `--color-danger-text`, input border `--color-danger` | `aria-invalid` + `aria-describedby` pointing at the error id |
| **Success** | Saved value reflected in the label; transient `تم الحفظ` in the save bar | Save bar is `role="status"` |

### Acceptance

`grep -c "cfg-section__label" styles/config.css` shows no `uppercase`. Every validating input sets `aria-invalid` when invalid. One row primitive across settings, account and bot settings.

---

## 13. Modal shell — the focus leak

### Current state

`modals/Modal.tsx`:

```tsx
// :4   comment: "Focus is trapped loosely (restored on close)."
// :7-16 keydown listener handles Escape only; initial focus set with setTimeout
```

There is no `Tab` handling, so tabbing past the last control lands in the page behind the scrim. `AppSettings`, `ComputerViewer`, `BotSettingsModal`, `CreateBotModal`, `SearchModal` and `ConnectAppsModal` all inherit this. `AttachmentPreview.tsx:44-49` already implements the correct cycle.

### Proposed alternative

Extract the existing cycle into a hook and delete the ad-hoc version. One hook, six adopters, no behavioural surprises.

### Snippets

```tsx
// apps/web/src/lib/useFocusTrap.ts  (new)
export function useFocusTrap<T extends HTMLElement>(onEscape?: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const previous = document.activeElement as HTMLElement | null;
    const sel = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';
    const focusables = () => Array.from(root.querySelectorAll<HTMLElement>(sel)).filter((el) => el.offsetParent !== null);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onEscape?.(); return; }
      if (e.key !== 'Tab') return;
      const list = focusables();
      if (!list.length) return;
      const first = list[0], last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };

    document.addEventListener('keydown', onKey, true);
    (focusables()[0] ?? root).focus();
    return () => {
      document.removeEventListener('keydown', onKey, true);
      previous?.focus();
    };
  }, [onEscape]);
  return ref;
}
```

```tsx
// Modal.tsx
const ref = useFocusTrap<HTMLDivElement>(close);
return createPortal(
  <div className="modal__scrim">
    <div ref={ref} role="dialog" aria-modal="true" aria-label={label} className={`modal ${className ?? ''}`}>
      {children}
    </div>
  </div>, document.body);
```

Also set `inert` on `.app` while the dialog is mounted (React 18 supports the attribute), so even a programmatic focus cannot escape.

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Scrim `--color-overlay-scrim`, panel radius 24, shadow overlay, 16 px padding | `role="dialog" aria-modal="true"` + `aria-label`; focus moves in on mount |
| **Loading** | Content area skeleton; close button disabled only if closing is unsafe (rare) | `aria-busy` |
| **Empty** | Not applicable | — |
| **Error** | Error inside the panel, close still works, values preserved | `role="alert"` |
| **Success** | Panel closes; focus returns to the opener | Return-focus asserted by `audit-keyboard.mjs` |

**Focus:** ring two-tone, never clipped (`.modal { overflow: hidden }` + inner radius). **Backdrop click:** closes only when there is no unsaved input (or asks). **Escape:** always. **`aria-modal` without a trap is worse than no `aria-modal`** — ship them together.

### Acceptance

`audit-keyboard.mjs`: for each of the 6 dialogs, `Tab` × (n+1) keeps focus inside; `Escape` restores focus to the opener. Attachment preview continues to pass.

---

## 14. Toast / `useAnnounce` — a channel that already exists visually

### Current state

`.toast` is fully styled (`base.css:118-122`) and **never rendered**. Successes are a 1.2 s icon swap or nothing; `api.ensureComputer().catch(() => {})` (`DetailsPanel.tsx:70`) swallows a failure entirely; the composer error bar has no `role`.

### Snippets

```tsx
// apps/web/src/lib/announce.tsx  (new)
let push: ((msg: string) => void) | null = null;
export const announce = (msg: string) => push?.(msg);

export function Announcer() {
  const [items, setItems] = useState<{ id: number; msg: string }[]>([]);
  useEffect(() => {
    push = (msg) => {
      const id = Date.now() + Math.random();
      setItems((xs) => [...xs.slice(-2), { id, msg }]);
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3000);
    };
    return () => { push = null; };
  }, []);
  return (
    <>
      <div className="sr-only" role="status" aria-live="polite">
        {items[items.length - 1]?.msg}
      </div>
      <div className="toast-stack" aria-hidden>
        {items.map((i) => <div key={i.id} className="toast">{i.msg}</div>)}
      </div>
    </>
  );
}
```

Mount `<Announcer/>` once in `App.tsx`. Route: copy → `تم النسخ`, connect → `تم ربط Slack`, wake → `جارٍ إيقاظ الحاسوب…` then `الحاسوب جاهز`, failure → `تعذر إيقاظ الحاسوب. أعد المحاولة.`

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Bottom-centre (RTL-aware) pill, pane bg, 1 px border, 13/18, 3 s | Visible stack is `aria-hidden`; the live region carries the text |
| **Loading** | A progress toast that is replaced by its outcome (same slot, no stack growth) | `role="status"` (polite), not `alert` |
| **Empty** | No toast → the stack renders nothing, no reserved space | — |
| **Error** | Danger text + 1 px danger border, 6 s, dismissible | `role="alert"` for failures only |
| **Success** | Neutral text + check icon, 3 s | Polite |

**Rules:** one toast at a time per action; never use a toast for a *field* error; always dismissible by `Escape` and by keyboard reach (the stack must not be `pointer-events: none` while visible).

### Acceptance

Every mutation in `Cards.tsx`, `DetailsPanel.tsx`, `ConversationHistory.tsx`, `ConversationsView.tsx` announces exactly once. No duplicated announcement when an inline error is also shown.

---

## 15. Empty conversation — the first screen of the product

### Current state

`Transcript.tsx:140-142` renders avatar + name + a generic description (`مساعدك الشخصي. امنحه مهمة وسيتابعها حتى إنجازها.`), centred in a column with `justify-content: flex-end` (`chat.css:35`) — so on desktop it sits at the **bottom** of a tall empty area. No examples, no capability hint, and the only affordance is the composer placeholder.

### Proposed alternative

Presence + three concrete starting points derived from the bot's real state (routines, connected apps, computer availability). Each chip fills the composer without sending, so the user can edit. No illustrations, no gradients — the avatar is the illustration.

### Snippets

```tsx
const starters = useMemo(() => buildStarters(bot, { routines, connections, computer }), […]);

<div className="empty-chat">
  <BotAvatarFor bot={bot} size={72} expression="idle" />
  <h1 className="empty-chat__name">{displayName(bot)}</h1>
  <p className="empty-chat__line">{bot.description || 'مساعدك الشخصي. امنحه مهمة وسيتابعها حتى إنجازها.'}</p>
  <ul className="empty-chat__starters">
    {starters.map((s) => (
      <li key={s.label}>
        <button className="chip" onClick={() => composer.fill(s.prompt)}>{s.label}</button>
      </li>
    ))}
  </ul>
</div>
```

```css
.transcript__col--empty { justify-content: flex-start; padding-top: 12vh; }
@media (max-width: 600px) { .transcript__col--empty { padding-top: 24px; } }
.empty-chat { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 40px 24px; text-align: center; }
.empty-chat__starters { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 8px; }
```

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Avatar 72, name 20/600, one line 14/20 `--text-2`, 3 chips | `<h1>` provides the page's heading (P2-09); chips are buttons that fill, not send |
| **Loading** | Roster/transcript still loading → the empty state is **not** shown (it would lie) | `aria-busy` on the transcript |
| **Empty** | This *is* the empty state | Each chip's prompt is valid and inserts into the composer |
| **Error** | Load failure → retry row instead of the empty state | `role="alert"` |
| **Success** | First message sent → empty state unmounts with no transition | No animation on removal |

### Acceptance

At 1440 the empty block sits in the upper third; at 390 it sits just above the composer. Three starters exist for a bot with any capability; a bot with none gets the single honest line (`راسل {name} لتبدأ`).

---

## 16. Buttons — the control system

### Current state

Four families and twelve heights: `.btn` 36, `.cfg-btn` 30, `.cfg-icon-btn` 28, `.icon-btn` 36/24, `.composer__btn` 28, `.bubble__tool` 26, `.menu__item` 30, `.conversation-bot` 34, `.cfg-seg button` 26, `.cat-pill` 28. Primary fill is `--color-primary` with `--color-bg-chrome` text (3.29:1) in `base.css:43`, while `.cfg-btn--primary` uses `--color-on-primary` (3.97:1) — two different wrong answers.

### Proposed alternative

One system, four sizes, three variants, expressed as tokens. `.cfg-btn*` becomes an alias so the migration does not have to rename 40 call sites in one commit.

```css
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px;
       border-radius: var(--radius-control); font: 500 14px/20px var(--font-sans);
       padding: 0 var(--space-4); height: 36px; transition: background 120ms var(--ease-out); }
.btn--sm { height: 28px; padding: 0 var(--space-3); font-size: 13px; }
.btn--md { height: 32px; }
.btn--lg { height: 36px; }
.btn--xl { height: 44px; }              /* coarse pointers only */

.btn--primary   { background: var(--color-action); color: var(--color-on-action); }
.btn--primary:hover:not(:disabled) { background: var(--color-action-hover); }
.btn--secondary { background: var(--color-bg-secondary); color: var(--text-1); }
.btn--ghost     { background: transparent; color: var(--text-2); }
.btn--ghost:hover:not(:disabled) { background: var(--color-bg-hover); color: var(--text-1); }

.btn:disabled { background: #1F63D633; color: #16233A99; cursor: not-allowed; }
.btn--ghost:disabled { background: transparent; color: var(--text-4); }

.btn:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px;
                     box-shadow: 0 0 0 4px var(--focus-halo); }
.btn--primary:focus-visible { outline-color: var(--focus-halo); box-shadow: 0 0 0 2px var(--color-action), 0 0 0 6px var(--focus-halo); }
```

**The two-tone ring is the point:** on a blue button the outer halo is white (light) / canvas (dark), so the indicator has ≥3:1 against the button *and* the page. On a white button the ring is blue and the halo is redundant.

### States (all buttons)

| State | Visual | Contract |
|---|---|---|
| **Default** | 36 px, radius 10, 500/14 | `<button>`; icon-only variants have `aria-label` |
| **Loading** | Label replaced by `جارٍ…` + 14 px spinner; width held with `min-width`; still focusable | `aria-busy="true"`; the accessible name is preserved via `aria-label` |
| **Empty** | N/A (buttons always have a label) | — |
| **Error** | The button returns to default; the error appears next to it, never inside it | `role="alert"` on the neighbouring message |
| **Success** | Optional 1.6 s inline check, then revert | Announced by the toast, not by the icon |
| **Hover** | Primary darker (`#1652BC`), secondary `--color-bg-hover`, ghost tint | — |
| **Focus-visible** | Two-tone ring, offset 2 | ≥3:1 both sides |
| **Active** | `translateY(0.5px)` + no shadow change | — |
| **Disabled** | 33 % action fill, `#16233A99` label, `not-allowed` | Real `disabled` attribute; `aria-disabled` only for "disabled but explainable" |

### Acceptance

Contrast harness: primary ≥4.5 in both themes, disabled ≥3.0. `grep -c "height: 3[0-9]px"` in `config.css` drops as `.cfg-btn` becomes an alias. Same action = same size in settings, tasks and conversations.

---

## 17. Sign-in card — the only Persuade surface

### Current state

360 px card, 22 px title (`modals.css:130`), avatar with a `bob` loop, footer in `--color-text-quaternary` = 2.42:1, and two auth paths (Google + email) presented with the same weight.

### Proposed alternative

This is the **one** screen allowed a display size and a moment of presence — and the one screen that should be *still*. Keep the avatar, stop the loop, raise the title to 28/600, and make the two paths visibly different in weight (Google = secondary, email = primary on submit).

### Snippets

```css
.signin { width: min(400px, 100%); padding: var(--space-8) var(--space-6); }
.signin__title { font: 600 28px/34px var(--font-sans); letter-spacing: normal; color: var(--text-1); }
.signin__note { font: 400 13px/18px var(--font-sans); color: var(--text-3); }  /* was quaternary */
.signin .bob { animation: none; }        /* no infinite motion on the decision screen */
```

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Avatar 72 (static), title 28/600, one line of context, Google button, divider, email field + submit | One `<h1>`; the email input has a real `<label>` |
| **Loading** | Submit shows `جارٍ تسجيل الدخول…`; Google button disabled with a spinner | `aria-busy`; the form does not clear |
| **Empty** | The email field's placeholder `name@example.com` in `--text-3` (not quaternary) | Placeholder is not the label |
| **Error** | Error above the field, `role="alert"`, `aria-invalid` on the input | `لم يكتمل تسجيل الدخول. حاول مرة أخرى.` (current copy is good) |
| **Success** | Redirect to the roster; no flash of the sign-in card | Focus lands on the roster's first row after the transition |

### Acceptance

Title is the only 28 px text in the product. No infinite animation on this screen. Footer contrast ≥4.5:1.

---

## 18. Theme tiles — a preview that lies

### Current state

`config.css:270-289` draws three miniature UIs with six hand-picked hex values (`#F5F5F5`, `#1C1C1C`, `#0E0E0E`, …) that do not match the real surfaces (`#DCEBFF`, `#0D1524`). The light tile is grey; the actual light theme is blue. The user chooses a theme from a picture of a different theme.

### Snippets

```css
.theme-tile { background: var(--color-bg-chrome); border: 1px solid var(--color-border-tertiary); }
.theme-tile__sidebar { background: var(--color-bg-sidebar); }
.theme-tile__pane    { background: var(--color-bg-pane); }
.theme-tile__dot     { background: var(--color-action); }
/* per-tile override only for the sampled theme */
.theme-tile[data-preview='dark'] { --color-bg-chrome: #0D1524; --color-bg-sidebar: #121B2C; --color-bg-pane: #1A2740; }
```

### States

| State | Visual | Contract |
|---|---|---|
| **Default** | Three tiles rendered from the real tokens | `role="radio"` + `aria-checked` (already correct at `AppSettings.tsx:73-75`) |
| **Loading** | N/A | — |
| **Empty** | N/A | — |
| **Error** | N/A | — |
| **Success** | Selected tile gets a 2 px `--color-accent` ring and a check badge | `aria-checked="true"` + visible check |

---

## 19. Attachment preview — the reference implementation

Listed for completeness because it is the **template** the other dialogs should follow. No change proposed beyond two small things.

- Keeps: `role="dialog" aria-modal="true"`, real Tab cycle (`:44-49`), focus restore (`:38-40`), explicit loading/error/unsupported states (`:89-96`), `Icon name="external_link"` (the correct use of the icon set).
- Change 1: `details.join(' · ')` (`:73`) → two lines or an en dash (P2-06).
- Change 2: `.artifact-preview` is a **Read** surface — its filename should use `--text-xl` and the body measure should be ≤ 72 ch, not the default 14/20 density. Confirms the MODE mapping rather than contradicting it.

| State | Visual | Contract |
|---|---|---|
| **Default** | Centred panel, filename 20/600, body at readable measure | Dialog semantics + trap (already) |
| **Loading** | Spinner + `جارٍ التحميل…` (already) | `aria-busy` |
| **Empty** | A zero-byte text file → `الملف فارغ` not a blank pane | Explicit copy |
| **Error** | `تعذر تحميل المعاينة` + `نزّل الملف` (already good) | `role="alert"` |
| **Success** | Content rendered (image/video/audio/pdf/text) | Alt text = filename |

---

## 20. Cross-component checklist

Use this before calling any component done. It is the craft floor from `impeccable` applied to this codebase.

| # | Check | How to see it |
|---|---|---|
| 1 | All five states exist (default / loading / empty / error / success) | open the component with each state forced |
| 2 | Contrast ≥4.5 for text, ≥3.0 for UI boundaries, in **both** themes | `npm run test:contrast` |
| 3 | Focus ring visible on **any** background, not clipped | keyboard walk at 200 % zoom |
| 4 | Target ≥44 px on coarse pointers, ≥24 px absolute | `audit-product.mjs` sweep |
| 5 | Survives 1.5× line-height / 0.12em letter-spacing without clipping | DevTools style injection |
| 6 | No `letter-spacing` on Arabic; `text-align: start`; logical properties for edges | `grep` |
| 7 | No hardcoded hex outside `tokens.css` | `grep -c "#[0-9A-Fa-f]\{3,8\}"` budget |
| 8 | No inline `style={{}}` for layout | `grep -rn "style={{"` |
| 9 | Every mutation announces or shows inline feedback | manual |
| 10 | Reduced motion: the component still communicates state | emulate `prefers-reduced-motion: reduce` |
| 11 | Copy says what failed *and* what to do | read it aloud |
| 12 | Nothing on the screen is a lie (no fake keycap, no dead toast, no preview of a different theme) | read the affordance |

---

*Companion documents: `DESIGN_AUDIT.md` (findings with evidence and severity), `IMPROVEMENT_ROADMAP.md` (the staged plan that delivers these fixes, with acceptance criteria per stage), `SKILL_WORKFLOW_NOTES.md` (the method and the impeccable commands to run next).*
