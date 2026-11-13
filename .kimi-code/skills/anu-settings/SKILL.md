---
name: anu-settings
description: Complete ANU settings experience including appearance, motion, haptics, runtime disclosure, server connection, and account feedback. Read before editing settings/profile.
---

# ANU settings

## Purpose and structure
Settings are part of the product, not an afterthought or dense system dashboard. Use open sections with thin separators, clear Arabic labels, concise explanations, and immediate honest feedback. Maximum reading width is 840px; avoid card nesting.

Order:
1. Account summary: current personal-space name and a simple avatar/initial.
2. Appearance: النظام، فاتح، داكن using a compact segmented control with selected state.
3. Preferences: حركة أقل and اهتزاز اللمس with native switches and clear descriptions.
4. Runtime: actual sandbox mode and actual model mode, explained in plain Arabic.
5. Server connection: new-space display name and normalized HTTP/HTTPS server URL, with a real connect action.
6. Data/security note limited to what the code actually guarantees.

## Appearance and preferences
- Theme updates call `api.updateSettings`, apply immediately, and persist after reload.
- System follows `useColorScheme`; dark is not an inverted light theme. Use the defined dark roles.
- Reduced motion combines the OS accessibility preference and app setting. It disables decorative entry/avatar animation and route motion.
- Haptics only affect supported native interactions. Do not claim vibration on web.

## Runtime disclosure
- `bubblewrap` is described as “مساحة معزولة”; restricted Node is “عملية مقيدة”. Do not claim all sandbox modes are equally strong.
- Local engine is “المحرك المحلي”; it handles calculations and file receipt/preview without claiming general language understanding, cloud AI, or web research. Open language tasks require a configured model.
- A configured model displays its actual name. Explain that model keys remain on the host and are not injected into the task sandbox.
- If external web search is not configured, do not offer a toggle implying that it works.

## Server connection
- Explain that switching servers creates a new personal workspace and that `127.0.0.1` is wrong from a physical phone.
- Validate URL with the existing `normalizeApiUrl`; accept only HTTP/HTTPS without embedded credentials.
- Preserve typed name/URL on failure and show a nearby Arabic alert. Clear only stale success notices on a new attempt.
- Connect is pending-disabled, calls the real endpoint, stores the new session securely, refreshes bootstrap, and leaves the interface in a valid selected-agent state.
- Never display stored session tokens or ask for model API keys in the mobile UI.

## Account and errors
- Initial loading uses section-shaped skeletons. Failure retains previous settings and offers retry where appropriate.
- Every setting has an accessible label, state, and 44px minimum target.
- No nonfunctional sign-out, deletion, language selector, notification control, integrations, or billing UI. Add only when implemented and requested.

## Acceptance
- Switch light/dark/system, reload, and verify persistence and contrast.
- Enable reduced motion and confirm no decorative motion remains.
- Attempt an invalid URL and an unreachable server; confirm input/draft preservation and useful errors.
- Connect to an isolated test server and confirm a new workspace loads without leaking previous agents or messages.
- Verify the entire settings page at 320/390/768/1440 and with keyboard-only navigation.
