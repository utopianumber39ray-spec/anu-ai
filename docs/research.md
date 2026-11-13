# Cue, Grok Bot, and Messages references

## Cue from Manus

Primary sources: [Introducing Manus 2.0](https://manus.im/blog/introducing-manus-2-0), [Cue](https://www.cue.im/), and the [Cue Google Play listing](https://play.google.com/store/apps/details?id=ai.manus.agents).

Observed principles:
- Give a cue and the agent gets to work; the product centers on action rather than answers.
- Each personal agent has a durable identity and its own working environment.
- Multiple agents can share a goal and hand work to one another.
- The same infrastructure supports phone and desktop experiences.
- Skills are reusable execution playbooks, not decorative prompt presets.
- Store imagery favors clear open space, strong readable messages, restrained controls, and colorful geometric agent identities.

## Grok Bot

Primary sources: [Create and manage Bots](https://docs.x.ai/grok-bot/bots), [Grok Bot 101](https://x.ai/bot/guides/grok-bot-101), [Designing Grok Bot](https://x.ai/news/designing-grok-bot), and the [Grok Bot Google Play listing](https://play.google.com/store/apps/details?id=ai.x.grok.bot).

Observed principles:
- Creation starts with a name, a geometric avatar, and a color.
- A bot has a durable role, its own conversation, memory, and working context.
- The primary bot coordinates specialists and is the main point of contact.
- Bots can be pinned, hidden, duplicated, shared as templates, and organized by project.
- Routines and triggers let agents work beyond a single message.
- Execution happens in a cloud computer with files, apps, browser, and terminal.
- Official mobile screenshots use a scan-friendly roster, plain search, compact profile surfaces, neutral response groups, and a persistent message field. A task reply does not need to expose a chain of thought or a technical event stream.

## Apple Messages: concrete conversation references

Primary sources:
- [Apple Support: Send and reply to messages on iPhone](https://support.apple.com/guide/iphone/send-and-reply-to-messages-iph82fb73ba3/ios), including its official conversation images.
- [Apple Human Interface Guidelines: Typography](https://developer.apple.com/design/human-interface-guidelines/typography).
- [Chat Bubble implementation notes](https://www.wesleykamau.com/imessage-ui/components/chat-bubble), used only as an additional structural reference for bubble grouping, tails, and avatar gutters.

Observed details from Apple's official conversation images and documentation:
- The current user's outgoing messages sit at the right in blue; incoming messages sit at the left in gray. These semantic sides are not reversed by the Arabic text inside the message.
- Bubbles have generous corner radii, a small lower-corner tail, compact horizontal padding, and text that determines their width instead of full-width response cards.
- The conversation header is centered around the contact/agent identity.
- The composer starts as a small one-line capsule. Its add control is separate, and its send action sits at the far right of the field.
- Apple's Body text style is 17px with a default 22px line height at the default Dynamic Type setting. Apple documents SF Arabic as a system font; proprietary Apple system fonts are not redistributed in ANU.

ANU's implementation decisions:
- Use Apple's native system font on Apple devices and supporting web platforms, with the licensed, bundled Noto Sans Arabic as `Anu Arabic` elsewhere. Do not copy or redistribute SF Arabic.
- Preserve Apple's 17px message size and use 24px line height to prevent Arabic glyph and diacritic crowding. General application body text remains 16–19px according to role.
- Use light outgoing `#007AFF` / incoming `#E9E9EB`, and dark outgoing `#0A84FF` / incoming `#2C2C2E`. Keep Arabic prose right-aligned inside the bubbles while their physical positions remain outgoing right / incoming left.
- Implement a shared bubble with an 18px radius on every corner and no tail, an incoming avatar gutter, a 52px one-line composer capsule, a separate left `+`, and a far-right circular send action.
- Collect short conversations above the composer; let longer transcripts scroll. Avoid a tall empty message rectangle or an artificial gap after the latest reply.
- Keep task progress, tool calls, and execution history out of the conversation. Only natural messages, an honest working notice, and real files appear there.

## ANU product decisions

ANU uses Cue's low-friction personal-agent model and Grok's approachable bot creation, with familiar Messages conversation mechanics. It does not copy their logos, proprietary illustrations, or brand assets. ANU focuses only on a personal agent that helps and completes tasks. The main loop is goal → agent work → visible result. Agents have durable profiles, lightweight memory, built-in capabilities, and customizable geometric characters. Creation exposes identity, role, personality, shape, and color—not infrastructure checkboxes. Execution is isolated from user data and other tasks, with direct stop controls rather than an approval-centric workflow.

The implemented personal-agent product does not claim Cue/Grok collaboration routines, integrations, or cloud account features that have no ANU backend. Attachments have real MD/CSV/JSON/text/image/PDF preview paths; unsupported binary formats offer download or native sharing instead of a fake preview.
