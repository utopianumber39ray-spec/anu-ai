---
name: anu-visual-system
description: ANU's shared Arabic visual language, iMessage conversation tokens, typography, spacing, and component restraint. Read before creating or restyling any ANU screen.
---

# ANU visual system

## Product character
ANU is a calm personal agent, not a dashboard, admin panel, landing page, or generic SaaS product. The user delegates a result and receives useful work. Use a quiet light surface, readable Arabic, familiar shapes, and one obvious action per region. The character avatars are the expressive layer; the rest of the interface stays restrained.

## Reference lessons
- Cue App Store and Google Play screenshots: large clear white space, soft pale response bubbles, colorful identity shapes, strong readable message text, and an always-available message composer.
- Grok Bot official mobile screenshots: a scan-friendly roster, plain search, black primary actions, neutral response groups, result/file groups inside the conversation, and compact profile screens.
- Grok Bot design article: a Bot is a persistent identity, not a disposable session. The interface should reduce concepts instead of exposing runtime, tools, memories, and execution as separate dashboards.
- Apple Messages: outgoing blue at the right and incoming gray at the left, compact tailed bubbles, centered conversation identity, a one-line capsule, a separate `+`, and a send control at the capsule's far right. These are interaction patterns, not permission to copy Apple artwork or proprietary fonts.
- Use these as behavioral and visual references only. Do not copy logos, proprietary illustrations, marketing headlines, or unsupported features.
- Official sources: https://play.google.com/store/apps/details?id=ai.manus.agents and https://play.google.com/store/apps/details?id=ai.x.grok.bot and https://x.ai/news/designing-grok-bot. Apple references are recorded in `docs/research.md`.

## Tokens are mandatory
Use `apps/mobile/src/theme.ts`; do not introduce local interface color systems, decorative gradients, glass, neon, glow, or arbitrary font stacks. Agent SVG bodies may use restrained radial color shading to reproduce the soft geometric reference style; this exception does not apply to screen backgrounds or cards.
- Light surfaces: background `#FCFCFA`, surface `#F2F3F0`, ink `#1D211E`, muted `#6B706A`, border `#E3E6DF`, primary black.
- Dark surfaces: background `#171A18`, surface `#232723`, ink `#F4F5F0`, border `#363C35`, primary near-white.
- Conversation roles are deliberately distinct from general surfaces: outgoing `#007AFF` light / `#0A84FF` dark with white text; incoming `#E9E9EB` light / `#2C2C2E` dark with the theme's ink.
- Use success green only for genuine completion/presence. Use warm amber only for actual activity. Use danger red for actual errors or stopping, not decoration.
- Spacing uses the 4/8/12/16/24/32/48 scale. Content gaps are normally 24; related labels and controls use 8–12.
- Radius roles: 8 for small controls/rows, 14 for buttons/fields/cards, 18 for message bubbles, 22 for major avatar previews, and 26 for the one-line message capsule. Pills are only for tiny status labels or filter controls.
- No default shadows. Separate content with space and thin borders, not floating cards everywhere.

## Arabic typography
- Bundle and load the variable Noto Sans Arabic font through Expo Font. The family is `Anu Arabic`; keep its OFL license beside the font. In message text, prefer Apple's native system font on Apple devices and supporting web platforms through `messageFont`, with `Anu Arabic` as the explicit fallback elsewhere. Never bundle or copy SF Arabic.
- General body text is 16px or larger, line-height 25–28. Supporting text may be 13px, line-height 20–22.
- Message text is 17px/24px at weight 400 in both bubbles, for the user's text, Markdown responses, the composer, and empty-state prompts. This follows Apple's message scale while keeping Arabic ascenders, descenders, and diacritics legible.
- Screen titles are 28px/42px, weight 500. Section headings are 19px, weight 500. Avoid heavy bold, oversized greetings, and landing-page hero typography.
- Brand is uppercase ANU with modest tracking. Numbers and Latin model names must remain legible inside RTL text.
- Arabic text is right aligned and uses `writingDirection: 'rtl'`; URLs and code may be left aligned with `writingDirection: 'ltr'`.
- Bubble position is not text direction: user bubbles always sit at the right and agent bubbles at the left, in Arabic and English alike. Never mirror those semantic sides when changing locale.
- Use `messageFont` for message-related text rather than introducing another Arabic font or relying on an unlisted generic fallback.

## Component discipline
- The screen owns its hierarchy; cards are not a default container. Prefer open sections with borders.
- A full-width solid black button is the primary action only. Secondary actions use surface/transparent backgrounds.
- All icons come from Ionicons. Do not use emoji as interface icons. Give every icon-only control an Arabic accessibility label.
- Interactive targets are at least 44×44px; normal primary actions are 48px high.
- Keep the central conversation column near 760–960px. Other pages may expand to 1080px but must not stretch lines of text across the desktop. Constrain incoming message width once at its row; do not shrink it again with nested percentage widths and an additional fixed maximum.
- Empty space is intentional. Never fill it with feature cards, marketing copy, usage graphs, or fake activity. Conversely, a short conversation belongs above its composer rather than separated from it by an artificial full-height gap.
- Use `MessageBubble` for transcript content and `AttachmentCard` for real files. Do not reintroduce task-completion panels or tool traces into chat.
- The roster uses account at the far right, ANU centered, and search/+ at the far left. No persistent bottom navigation or desktop admin sidebar.

## Acceptance
- Light and dark use the same component hierarchy and all roles come from tokens.
- There is one recognizable primary action per region, no decorative gradients, and a restrained radius scale.
- Message text uses Apple's system font where available and the bundled Noto Sans Arabic fallback. Chat bubbles are 17px/24px, tail-free, and on the fixed semantic sides.
- The one-line composer is short and wide, with separate left `+` and far-right send.
- 320px, 390px, 768px, and 1440px have no unintended horizontal overflow or clipped text.
- The final screenshot looks like a personal agent app, not an admin dashboard or promotional site.
