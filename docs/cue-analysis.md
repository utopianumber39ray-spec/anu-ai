# Cue: direct package analysis

Source artifact: `https://files.catbox.moe/ezz5wc.xapk`.

Official product sources:

- `https://play.google.com/store/apps/details?id=ai.manus.agents`
- `https://www.cue.im/`
- `https://manus.im/blog/introducing-manus-2-0`

Package facts read from the supplied XAPK:

- XAPK manifest: package `ai.manus.agents`, display name `Cue`, version code `441`, version name `26.18.14`.
- Android manifest: `minSdkVersion=26`, `targetSdkVersion=36`, application package `tech.butterfly.app.MainActivity`.
- Split files: `ai.manus.agents.apk`, `config.arm64_v8a.apk`, `config.mdpi.apk`.
- The base build is a Flutter app: `assets/flutter_assets`, `lib/arm64-v8a/libapp.so`, `FontManifest.json`, and Lottie assets are present.
- The native UI behavior is compiled Dart AOT. This means exact Dart widget geometry cannot be proven from the package unless the AOT object is specially analyzed; no such inferred geometry is written below.

## Method and evidence level

The XAPK was unpacked locally and its assets, font manifest, Android resource XML, and Dart string table were read. The application was not installed or executed. No credentials or personal data were extracted.

Three evidence levels are used:

1. **Package-verified**: read directly from an asset, resource, manifest, or font metadata.
2. **Product-level**: consistent with official screenshots and product copy, but not a widget measurement.
3. **Out of scope**: behavior the package exposes through RPC names or strings but that cannot be proven locally without running the remote backend.

## Typography and assets

`assets/flutter_assets/FontManifest.json` contains:

- `MaterialIcons-Regular.otf`.
- `packages/forui/Inter`: Thin, Extra Light, Light, Regular, Medium, SemiBold, Bold, ExtraBold, Black.
- `packages/lucide` and `packages/forui_assets/lucide` icon fonts.
- KaTeX fonts for math rendering.

The package bundles no dedicated Arabic UI font. Therefore this analysis does **not** claim Inter is used for Arabic Cue labels. Arabic rendering depends on the platform fallback used by Flutter/Android, and that fallback is not identified by FontManifest alone.

Direct UI assets include:

- `keyboard_send_light.svg` and `keyboard_send_dark.svg`: 32×32 send artwork.
- `keyboard_send_disable_light.svg` and `keyboard_send_disable_dark.svg`: 32×32 send artwork with a translucent low-affordance fill.
- `keyboard_send_arrow.svg`: matching up-arrow send mark.
- `plus.svg`: 22×22 plus mark.
- `agent_card_plus.svg`: 20×20 plus mark inside an agent card action.
- `typing_loading_light.json`: 150×60, 60fps three-dot typing animation.
- `planner_running.json`: 100×100, 30fps rotating rounded-square activity animation.
- Agent avatar assets: silhouette shapes and separate facial expressions, including `agent_avatar_shape_triangle.svg`, `agent_avatar_shape_star.svg`, `agent_avatar_shape_heart.svg`, and multiple face variants.

The assets verify concrete sizes but not the pixel sizes used by every screen. `32px` is the strongest supported send-control reference, so ANU uses a 32px visual send while preserving its 44px accessible target.

## Core product model

Package strings and typed request/response names expose a durable agent model:

- Agents are listed, read, created, updated, deleted, pinned, and resolved from a session.
- Agent creation uses `CreateAgentV2Request`/`CreateAgentV2Response`; legacy/manus initialization exists through `InitManusAgent`.
- Agent identity includes a shape (`AgentAvatarShape`), face (`AgentAvatarFace`), motion (`AgentAvatarMotion`), and voice list (`ListAgentVoices`).
- Agent groups exist through `AgentGroupsService` create, update, list, delete, pin, add, and remove operations.
- Conversations are durable through `AgentConversations` and `ListAgentConversations`.
- Direct and group messaging exist through `AgentDirectMessages`.
- Session/project organization exists through `SessionService`, `ProjectService`, favorite/pin APIs, file search, scheduled tasks, and task queue APIs.

This confirms the product shape: identities and conversations persist, work is organized into sessions/projects, and messages/files/tasks are separate persisted objects. It does **not** prove exact privacy, sync, quota, or billing semantics.

## Task workflow

Known Cue workflow from official product material and package structure:

1. The user starts a roster or agent context rather than a blank chat.
2. The user picks an existing durable agent or creates one.
3. The user sends a cue, attaches files, or selects skills/example prompts.
4. The agent executes the work in its environment and can browse, write files, run computer use, use connected apps, create artifacts, and produce deliverables.
5. Progress and files remain attached to the session and can be reopened.
6. A finished task leaves output files, messages, and task information that stay available later.

Package-verified task infrastructure:

- Task files and outputs are modeled through session file APIs: `getSessionFilesV2`, `ListSessionFilesByGroup`, `SyncSessionFilej`, `FavoriteFile`, `UnfavoriteFile`, `SearchSessionFiles`.
- File uploads use `getPresignedUploadUrl` and `uploadComplete`, not direct chat base64 payloads.
- Task scheduling exists through `ListScheduledTasks`, `GetTaskQueueInfo`, `UpdateScheduledTask`, `GetScheduledTaskStatus`, and `MarkScheduleTaskSessionLogRead`.
- Sandbox/computer usage exists through `agent_toolbar_computer`, `agent_sandbox_desktop`, `agent_reply_computer`, `/api/desktop/screen-capture`, `/api/desktop/execution-policy`, `/api/chat/resetUserLongSandbox`, and `/api/chat/hardRestartUserLongSandbox`.
- Memory-related strings include memory state, memory updates, `Updating memory...`, `Memory updated`, and `Memory improves automatically from your conversations`.

This is more infrastructure than ANU intentionally adopts. ANU is personal-agent focused and does not claim Cue's cloud computer, collaboration, phone automation, connected shopping, payments, or signature approvals.

## Chat anatomy

Official Cue store screenshots show:

- Character-first identity at the top of a conversation.
- White/neutral bubbles with generous spacing.
- Blue outgoing messages and gray incoming messages.
- A persistent composer near the phone bottom.
- A plus affordance integrated into the low composer row rather than a heavy dashboard panel.
- Outputs appear as natural chat content and file cards, not as raw execution logs.

Package assets support this direction:

- The active send artwork is 32px and disabled artwork is translucent/lower-contrast.
- The plus mark is a simple 22px icon.
- The typing animation is a calm three-dot motion.
- Agent identity art is soft geometric SVG, not photographic branding.

ANU implements the mobile workable interpretation: Arabic iMessage sides, one integrated plus and send row, real attachments, one honest activity notice, and final natural replies. ANU deliberately omits Cue's execution dashboard behavior from chat.

## Creation and configuration model

Official Cue creation guidance and package types indicate:

- Creation begins with identity/directive clarity, including an agent name and role-like instructions.
- Avatars combine a geometric shape and a facial expression.
- Example prompts help the user start real work instead of editing infrastructure.
- Agent capabilities, memories, computers, and connected services are post-creation concepts.
- Agent update and configuration are separate from first-run creation.

Package strings explicitly include:

- `Agent name`.
- `Create Agent`, `Create new Agent`, `Create through chat`.
- Memory update and memory state strings.
- Example prompt endpoint `ListAgentExamplePrompts`.
- Agent computer, phone, email, and file capability surfaces.

ANU uses the low-friction part of this pattern: name, role, personality, shape, and color at creation. Tool permissions and internal runtime choices are hidden from first creation; capabilities are assigned as safe built-ins.

## Concrete ANU takeaways

Adopted from Cue:

- Personal agents are durable identities and conversations.
- Creation should not expose infrastructure.
- Real tasks end in natural messages and real files.
- Work activity is calm, short, and secondary to final output.
- Composer marks should be small and unobtrusive: send visual 32px inside a 44px target.
- Agent identity remains soft geometric and character-first.

Not adopted:

- Shared VM/computer features.
- Multi-agent messaging and phone automation.
- Payment, purchase, cloud storage, and complex cloud integrations.
- Raw task planning panels, progress timelines, and step traces in chat.
- Claims that Inter is an Arabic font.

## Verified limits

This document does not assert:

- Exact Flutter layout constants for Cue's chat screen.
- Exact text sizes for every Cue screen from the XAPK.
- Cue's remote execution implementation details.
- Cue's privacy, security, account, or backend authorization behavior.
- That the supplied XAPK is more current than an official store build.

The XAPK analysis is evidence about assets, package structure, model names, and concrete product capabilities; it is not a substitute for official widget documentation.