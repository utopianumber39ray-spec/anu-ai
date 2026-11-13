---
name: anu-visual-system
description: ANU's shared Arabic visual language, tokens, typography, spacing, and component restraint. Read before creating or restyling any ANU screen.
---

# ANU visual system

## Product character
ANU is a calm personal agent, not a dashboard, admin panel, landing page, or generic SaaS product. The user delegates a result and receives useful work. Use a quiet light surface, readable Arabic, familiar shapes, and one obvious action per region. The character avatars are the expressive layer; the rest of the interface stays restrained.

## Reference lessons
- Cue App Store and Google Play screenshots: large clear white space, soft pale response bubbles, colorful identity shapes, strong readable message text, and an always-available message composer.
- Grok Bot official mobile screenshots: a scan-friendly roster, plain search, black primary actions, neutral response groups, result/file groups inside the conversation, and compact profile screens.
- Grok Bot design article: a Bot is a persistent identity, not a disposable session. The interface should reduce concepts instead of exposing runtime, tools, memories, and execution as separate dashboards.
- Use these as behavioral and visual references only. Do not copy logos, proprietary illustrations, marketing headlines, or unsupported features.
- Official sources: https://play.google.com/store/apps/details?id=ai.manus.agents and https://play.google.com/store/apps/details?id=ai.x.grok.bot and https://x.ai/news/designing-grok-bot.

## Tokens are mandatory
Use `apps/mobile/src/theme.ts`; do not introduce local interface color systems, decorative gradients, glass, neon, glow, or arbitrary font stacks. Agent SVG bodies may use restrained radial color shading to reproduce the soft geometric reference style; this exception does not apply to screen backgrounds or cards.
- Light: background `#FFFFFF`, surface `#F6F6F4`, ink `#20211F`, muted `#73756F`, border `#E8E8E3`, primary black, user bubble `#EDF2E9`.
- Dark: background `#191A18`, surface `#242522`, ink `#F3F3EE`, border `#363832`, primary near-white, user bubble `#30392B`.
- Use success green only for genuine completion/presence. Use warm amber only for actual activity. Use danger red for actual errors or stopping, not decoration.
- Spacing uses the 4/8/12/16/24/32/48 scale. Content gaps are normally 24; related labels and controls use 8–12.
- Radius roles: 8 for small controls/rows, 14 for buttons/fields/cards, 22 for message bubbles and major avatar previews. Pills are only for tiny status labels or filter controls.
- No default shadows. Separate content with space and thin borders, not floating cards everywhere.

## Arabic typography
- Bundle and load IBM Plex Sans Arabic Regular, Medium, and SemiBold through Expo Font. The family is `Anu Arabic`.
- Body text is 16px or larger, line-height 25–28. Supporting text may be 13px, line-height 20–22.
- Screen titles are 28px/42px, weight 500. Section headings are 19px, weight 500. Avoid heavy bold, oversized greetings, and landing-page hero typography.
- Brand is uppercase ANU with modest tracking. Numbers and Latin model names must remain legible inside RTL text.
- Arabic text is right aligned and uses `writingDirection: 'rtl'`; URLs and code may be left aligned with `writingDirection: 'ltr'`.
- Do not rely on system font fallbacks to produce Arabic. Do not mix unrelated Arabic fonts.

## Component discipline
- The screen owns its hierarchy; cards are not a default container. Prefer open sections with borders.
- A full-width solid black button is the primary action only. Secondary actions use surface/transparent backgrounds.
- All icons come from Ionicons. Do not use emoji as interface icons. Give every icon-only control an Arabic accessibility label.
- Interactive targets are at least 44×44px; normal primary actions are 48px high.
- Keep the central conversation reading measure near 760–840px. Other pages may expand to 1080px but must not stretch lines of text across the desktop.
- Empty space is intentional. Never fill it with feature cards, marketing copy, usage graphs, or fake activity.

## Acceptance
- Light and dark use the same component hierarchy and all roles come from tokens.
- There is one recognizable primary action per region, no decorative gradients, and no more than three radius roles in the view.
- Arabic is rendered with the bundled font at every weight in use.
- 320px, 390px, 768px, and 1440px have no unintended horizontal overflow or clipped text.
- The final screenshot looks like a personal agent app, not an admin dashboard or promotional site.
