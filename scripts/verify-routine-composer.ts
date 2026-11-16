import assert from 'node:assert/strict';
import Module, { createRequire } from 'node:module';
import React, { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Bot } from '../apps/web/src/shared/types';
import type { RoutineFormState } from '../apps/web/src/components/config/RoutineComposer';

// These components import their CSS the way Vite does; stub it for a plain Node render.
(Module as unknown as { _extensions: Record<string, () => void> })._extensions['.css'] = () => {};
// Minimal browser globals read at module load by the web store.
Object.assign(globalThis, {
  location: { search: '' },
  document: { documentElement: { dataset: {}, style: {} }, body: {}, querySelector: () => null, addEventListener: () => {} },
  window: { addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => {} },
  React,
});
const require = createRequire(`${process.cwd()}/scripts/verify-routine-composer.ts`);

void (async () => {
  const { RoutineComposer, RoutineFields } = require('../apps/web/src/components/config/RoutineComposer');
  const { TasksView } = require('../apps/web/src/components/config/TasksView');

  const bot = (id: string, name: string): Bot => ({
    id, name, label: '', description: '', instructions: '', avatarShape: 'hexa', avatarColor: 'blue',
    mode: 'personal', isPrimary: false, kind: 'agent', pinned: false, effort: 'medium', voice: '',
    voiceSpeed: 1, voiceLanguage: 'auto', generation: 1, unread: 0, lastPreview: null,
    lastActivityAt: 0, createdAt: 0,
  });
  const bots = [bot('b1', 'هيكسا'), bot('b2', 'لمياء')];
  const state = (patch: Partial<RoutineFormState> = {}): RoutineFormState => ({ selectedBot: 'b1', prompt: 'لخّص الأخبار', schedule: 'daily', time: '09:00', weekday: 1, ...patch });
  const renderFields = (patch: Partial<RoutineFormState> = {}, botId?: string) => renderToStaticMarkup(createElement(RoutineFields, {
    bots, botId, state: state(patch), onChange: () => {}, onCancel: () => {}, onSubmit: () => {},
  }));

  // The collapsed trigger is unchanged so the profile panel keeps working.
  const collapsed = renderToStaticMarkup(createElement(RoutineComposer, { botId: 'b1' }));
  assert.ok(collapsed.includes('routine-composer__open') && collapsed.includes('مهمة مجدولة'), 'Collapsed composer renders its existing button');
  assert.ok(!collapsed.includes('role="dialog"'), 'Collapsed composer opens no dialog');

  // From the Tasks page the bot picker shows every bot's avatar AND name.
  const picked = renderFields();
  assert.ok(picked.includes('role="radiogroup"') && picked.includes('aria-label="الوكيل"'), 'Visual bot picker is a labelled radiogroup');
  for (const b of bots) {
    assert.ok(picked.includes(b.name), `${b.name} is shown by name`);
    assert.ok(new RegExp(`title="${b.name}"`).test(picked), `${b.name} option carries its avatar`);
  }
  assert.ok(picked.includes('class="bot-avatar'), 'Bot avatars render inside the picker');
  assert.equal((picked.match(/<textarea/g) ?? []).length, 1, 'Exactly one task field');
  assert.ok(picked.includes('aria-label="نص المهمة المجدولة"'), 'Task field is labelled');
  assert.ok(picked.includes('aria-label="تكرار المهمة"'), 'Simple schedule choices are present');
  for (const label of ['بعد ساعة', 'كل ساعة', 'يومياً', 'أسبوعياً']) assert.ok(picked.includes(label), `Schedule ${label} is offered`);
  assert.ok(picked.includes('type="time"'), 'Daily shows a time control');
  assert.ok(!picked.includes('aria-label="يوم المهمة"'), 'Daily hides the weekday control');
  assert.ok(picked.includes('type="submit"') && !/type="submit"[^>]*disabled/.test(picked), 'Valid form can be submitted');

  // Only the controls the chosen schedule needs are shown.
  assert.ok(!renderFields({ schedule: 'hourly' }).includes('type="time"'), 'Hourly needs no time control');
  assert.ok(!renderFields({ schedule: 'once' }).includes('type="time"'), 'Once needs no time control');
  assert.ok(renderFields({ schedule: 'weekly' }).includes('aria-label="يوم المهمة"'), 'Weekly shows the weekday control');
  assert.ok(renderFields({ schedule: 'weekly' }).includes('type="time"'), 'Weekly shows the time control');
  assert.ok(/type="submit"[^>]*disabled/.test(renderFields({ prompt: '' })), 'Empty task cannot be scheduled');

  // From a bot profile the target is fixed, so no picker is rendered.
  const fixed = renderFields({}, 'b1');
  assert.ok(!fixed.includes('aria-label="الوكيل"'), 'Profile dialog has no bot picker');
  assert.ok(!fixed.includes('لمياء'), 'Other bots are not listed in a profile dialog');

  // Tasks page keeps both lists under distinct, consistently styled headings.
  const tasksView = renderToStaticMarkup(createElement(TasksView));
  assert.ok(tasksView.includes('المهام المجدولة'), 'Scheduled routines have their own heading');
  assert.ok(tasksView.includes('مهام المحادثة'), 'Conversation tasks have their own heading');
  assert.ok(tasksView.includes('class="tasks-view__inner"') && tasksView.includes('class="routine-manager"') && tasksView.includes('class="tasks-activity"'), 'Both sections are rendered in order');
  assert.ok(tasksView.indexOf('المهام المجدولة') < tasksView.indexOf('مهام المحادثة'), 'Scheduled routines come first');

  console.log('ANU_ROUTINE_COMPOSER_VERIFIED');
})().catch((error) => { console.error(error); process.exitCode = 1; });
