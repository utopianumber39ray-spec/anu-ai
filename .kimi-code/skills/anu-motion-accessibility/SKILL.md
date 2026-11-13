---
name: anu-motion-accessibility
description: Purposeful ANU animation, reduced motion, keyboard/focus, RTL, touch targets, screen-reader semantics, and responsive accessibility. Read before adding motion or interactive components.
---

# ANU motion and accessibility

## Motion has meaning
- Use motion to show a new message, a route change, or genuine agent activity. Never animate cards merely to make a dashboard feel busy.
- Enter transitions are 120–180ms with opacity and at most 6px translation. Press feedback is immediate and small; hover changes surface, not layout.
- Agent working animation can gently raise/lower the real body or blink its eyes at a calm interval. State comes from active tasks, not a looping decoration.
- Progress width reflects API data. No fake timers that simulate completion.
- Respect OS and in-app reduced motion: remove decorative entry, bobbing, blinking, and slide navigation; keep immediate state changes and real progress.

## Keyboard and focus
- Every button, tab, radio, checkbox, row action, and icon control is keyboard reachable with a visible 2px focus ring and adequate offset.
- Focus order follows visual order. No focus traps or hidden duplicate controls reachable offscreen.
- Enter sends the composer, Shift+Enter creates a newline, and no duplicate submission occurs.
- Escape is only needed for a true dismissible overlay. A route page uses an explicit back action.
- Browser zoom at 200% retains content and actions; do not disable user scaling.

## Semantics
- Arabic document `lang=ar` and `dir=rtl` on web. Keep numeric expressions and URLs legible.
- Headings use accessibilityRole=header. Tabs expose selected; shapes/colors expose radio checked; tools expose checkbox checked.
- Icon-only controls have specific Arabic names such as “تعديل الوكيل” or “إيقاف المهمة”.
- Error text uses accessibilityRole=alert. Loading regions have labels. Images/avatars that duplicate the name are not noisy separate links.
- Dynamic progress/status is understandable without relying on color alone.

## Touch and layout
- Minimum target is 44×44px; color swatches may have a small visual center but the hit area remains 44px.
- Safe areas apply to top headers and bottom navigation/composer.
- At 320px, toolbars wrap without pushing content horizontally; long Arabic agent names truncate only when full text is available in the profile.
- The transcript scrolls independently while composer and navigation remain reachable. Keyboard opening must not hide the input on native.

## Verification matrix
- Keyboard-only: create agent, choose shape/color, send, attach a file, stop, open result, download, change theme.
- Screen reader semantics: all controls named, selected state announced, errors meaningful.
- Reduced motion: matchMedia/AccessibilityInfo plus app setting.
- 320/390/768/1440, 200% zoom, dark mode, long text, empty/loading/error/partial/success.
- Do not claim native assistive-technology testing from a Chromium run; record the actual verification environment.
