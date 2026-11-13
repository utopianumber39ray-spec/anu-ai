---
name: anu-agent-builder
description: Agent identity creator/editor, shape and color system, tools, instructions, memory, and organization. Read before changing agent profiles or creation.
---

# ANU agent builder

## Mental model
Creation should feel like meeting a small personal helper, not configuring infrastructure. The reference pattern is name → shape/color → chat, with detailed role and tools available without obscuring the main flow. The avatar is expressive and recognizable at sidebar size.

## Layout
- Focused page with back, short title, and primary save/create action. On phone keep all controls naturally scrollable and safe-area aware.
- Preview is open and calm, not a giant decorative card: 88–112px avatar, editable-name preview, and short role.
- Identity fields come next: الاسم، الدور، الشخصية، تعليمات العمل. Required name/role errors appear beside the action and never silently disable without explanation.
- Use two columns only when there is enough width; collapse to a single clear flow on phones.
- Existing agents expose memory and organization below identity. New agents save first, then memory is available in edit mode.

## Avatar system
- Six shapes: orb, pebble, arch, bloom, cube, spark. Render them as clean SVG silhouettes with subtle volumetric color, two simple white eyes, and no surrounding tinted square. Match the simple soft geometry of the Grok/Cue references rather than flat clipart.
- Six to eight muted colors are allowed. Each color has a readable dark/light face treatment rather than white eyes disappearing on pale colors.
- Shape selectors show the actual shape, expose radio state, and meet 44px targets. Color selectors expose the exact hex value and a visible selected ring/check.
- No emoji, stock-photo portraits, generated profile placeholders, or copied Cue/Grok artwork.
- Optional working animation may gently move the real avatar only when its agent has active work. It must respect reduced motion and must not rotate the containing row.

## Fields and built-in capabilities
- Name is short and personal; role is a plain phrase such as “ينظم يومي ويكتب خططي”.
- Personality defaults to “هادئ ودقيق”. Instructions state the expected output and working style, not fake integrations.
- Creation contains identity, shape/color, and optional personality details only. Never expose tool checkboxes or infrastructure configuration in this flow.
- Notes, planning, calculator, files, and web are built-in defaults for new agents. Editing preserves the tools already stored on the agent.
- Web search requires explicit server configuration; no success is claimed without it.

## Memory and organization
- Memory is explicit user-provided durable context, loaded with `api.memories`, added with `api.addMemory`, and removed with `api.deleteMemory`.
- Empty memory explains that nothing is saved automatically. Addition has its own loading/error behavior and does not clear the input on failure.
- Pin, duplicate, choose primary, and archive use real endpoints. Archive warns and preserves old tasks; do not imply deletion.
- Save returns the created agent so the UI can navigate directly to its chat.

## Acceptance
- Create with a chosen shape/color; inspect the API object and confirm those choices and the built-in tools persisted without exposing tool checkboxes.
- Land in the new agent's chat after creation.
- Add a memory, send a task, and verify the real result includes or uses that memory when the local engine supports it.
- Change primary and pin, duplicate, archive, and confirm library/routing remain consistent.
- Test keyboard, 320px width, error preservation, long fields, and reduced motion.
