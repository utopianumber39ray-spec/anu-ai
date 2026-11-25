import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { createApp } from '../../server/dist/index.js';

const root = resolve('apps/server/data/ui-tests', randomUUID());
const shots = resolve('apps/web/test-results');
const png = readFileSync(resolve('apps/web/fixtures/preview.png'));
const video = readFileSync(resolve('apps/web/fixtures/preview.mp4'));
mkdirSync(shots, { recursive: true });
const { app, store } = await createApp({ dbPath: resolve(root, 'db.sqlite'), workspaceRoot: resolve(root, 'work'), webRoot: resolve('apps/web/dist'), sandboxMode: 'process', env: { CHROME_BIN: process.env.CHROME_BIN } });
let browser;
const errors = [];
async function layout(page, name) {
  await page.waitForTimeout(250);
  const size = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth }));
  assert.ok(size.page <= size.viewport + 1, `${name} has horizontal overflow: ${size.page} > ${size.viewport}`);
  // documentElement.scrollWidth cannot see content clipped by .app's
  // overflow:hidden. Measure the element that actually clips.
  const clipped = await page.evaluate(() => {
    const bad = [];
    const clips = value => ['hidden', 'clip', 'scroll', 'auto'].includes(value);
    for (const element of document.querySelectorAll('.app, .sidebar, .chat, .transcript, .details, .composer')) {
      const style = getComputedStyle(element);
      if (!clips(style.overflowX)) continue;
      const over = element.scrollWidth - element.clientWidth;
      if (over > 1) bad.push({ className: element.className, over });
    }
    return bad;
  });
  assert.deepEqual(clipped, [], `${name} has clipped content inside overflow:hidden: ${JSON.stringify(clipped)}`);
  const composer = page.getByRole('textbox', { name: /^راسل / });
  assert.ok(await composer.isVisible(), `${name} composer is not visible`);
  const box = await composer.boundingBox();
  await page.screenshot({ path: resolve(shots, `${name}.png`), fullPage: true, animations: 'disabled' });
  assert.ok(box && box.x >= 0 && box.x + box.width <= size.viewport + 1, `${name} composer is outside the viewport`);
}
async function openSettings(page, section = false) {
  await page.getByRole('button', { name: 'الحساب', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'الإعدادات', exact: true });
  await settings.waitFor({ state: 'visible' });
  if (section) {
    await settings.locator('.app-settings__simple-item').filter({ hasText: 'الواجهة' }).click();
    await settings.locator('.app-settings__main').waitFor({ state: 'visible' });
  }
  return settings;
}
// Native dynamic import plus the offline resolver loader replaces `tsx`.
// Run from the repo root with:
//   node --import ./scripts/register-ts-loader.mjs apps/web/scripts/verify-ui.mjs
const { FROSTLING_AVATARS, FROSTLING_SHAPES } = await import('../src/avatar/frostlings.gen.ts');
const { DEFAULT_AVATAR_EXPRESSIONS } = await import('../src/avatar/avatarVariants.ts');
try {
  await app.listen({ host: '127.0.0.1', port: 0 });
  const base = `http://127.0.0.1:${app.server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN ?? '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
  const page = await context.newPage();
  page.on('console', message => {
    if (message.type() === 'error') errors.push(`console: ${message.text()} (${message.location().url})`);
  });
  page.on('pageerror', error => errors.push(`page: ${error.message}`));
  await page.addInitScript(() => {
    const mock = { recognition: null, spoken: [], cancelled: 0 };
    window.__voiceMock = mock;
    class MockRecognition {
      constructor() { mock.recognition = this; }
      start() { setTimeout(() => this.onstart?.(), 0); }
      stop() { setTimeout(() => this.onend?.(), 0); }
      abort() {}
      emit(text) {
        this.onresult?.({ resultIndex: 0, results: [{ 0: { transcript: text }, isFinal: true, length: 1 }], length: 1 });
        this.onend?.();
      }
    }
    class MockUtterance {
      constructor(text) { this.text = text; this.rate = 1; this.lang = ''; }
    }
    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: MockRecognition });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: MockUtterance });
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => [],
      cancel: () => { mock.cancelled += 1; },
      speak: utterance => {
        mock.spoken.push(utterance.text);
        utterance.onstart?.({});
        setTimeout(() => utterance.onend?.({}), 40);
      },
    } });
  });
  const favicon = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
  await page.route('https://example.com/favicon.ico', route => route.fulfill({ status: 200, contentType: 'image/png', body: favicon }));
  await page.route('https://www.google.com/s2/favicons?*', route => route.fulfill({ status: 200, contentType: 'image/png', body: favicon }));
  await page.goto(base, { waitUntil: 'networkidle' });
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'ar');
  await page.getByRole('textbox', { name: 'البريد الإلكتروني', exact: true }).fill('ui@example.com');
  await page.getByRole('textbox', { name: 'الاسم', exact: true }).fill('مستخدم الواجهة');
  await page.getByRole('button', { name: 'المتابعة بالبريد الإلكتروني' }).click();
  const composer = page.getByRole('textbox', { name: 'راسل ANU', exact: true });
  await composer.waitFor({ state: 'visible', timeout: 15000 });
  await composer.fill('احسب (8 + 4) * 2');
  await composer.press('Enter');
  await page.getByText('الناتج', { exact: false }).waitFor({ state: 'visible', timeout: 20000 });
  assert.ok(await page.getByText('24', { exact: false }).count());

  // Real reply: hover a bubble, set composer context, send, and see the quote on the outgoing message.
  const assistantBubble = page.locator('.bubble-wrap.is-left').last();
  await assistantBubble.hover();
  await assistantBubble.getByRole('button', { name: 'رد على الرسالة' }).click();
  const replyBanner = page.locator('.composer__reply');
  await replyBanner.waitFor({ state: 'visible' });
  assert.ok((await replyBanner.textContent()).includes('ANU'));
  await composer.fill('رد من الواجهة');
  await composer.press('Enter');
  const quote = page.locator('.bubble__reply').filter({ hasText: 'الناتج' }).last();
  await quote.waitFor({ state: 'visible', timeout: 15000 });
  assert.equal(await replyBanner.count(), 0, 'Sending clears the reply context');
  await page.getByText('رد من الواجهة', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });

  // Reply is the only message action now: no copy button and no overflow menu.
  const outgoing = page.locator('.bubble-wrap.is-right').last();
  await outgoing.scrollIntoViewIfNeeded();
  await outgoing.locator('.bubble').hover();
  for (let i = 0; i < 30; i++) {
    if (Number(await outgoing.locator('.bubble__tools').evaluate(el => getComputedStyle(el).opacity)) > 0.95) break;
    await page.waitForTimeout(80);
  }
  await outgoing.hover();
  await page.waitForTimeout(200);
  assert.ok(Number(await outgoing.locator('.bubble__tools').evaluate(el => getComputedStyle(el).opacity)) > 0.95, 'Reply appears on hover');
  await outgoing.getByRole('button', { name: 'رد على الرسالة', exact: true }).waitFor({ state: 'visible' });
  assert.equal(await outgoing.getByRole('button', { name: 'نسخ الرسالة' }).count(), 0);
  assert.equal(await outgoing.getByRole('button', { name: 'خيارات الرسالة' }).count(), 0);
  assert.equal(await page.getByRole('button', { name: 'تفاعل مع الرسالة' }).count(), 0);
  await page.screenshot({ path: resolve(shots, 'desktop-reply-copy.png'), fullPage: true, animations: 'disabled' });

  // Cancel path: starting a reply and cancelling it must not send anything.
  await page.locator('.bubble-wrap.is-left').last().hover();
  await page.locator('.bubble-wrap.is-left').last().getByRole('button', { name: 'رد على الرسالة' }).click();
  await replyBanner.waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'إلغاء الرد' }).click();
  await replyBanner.waitFor({ state: 'hidden' });

  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('textbox', { name: 'راسل ANU', exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  assert.equal(await page.getByRole('button', { name: 'تفاعل مع الرسالة' }).count(), 0);
  await page.locator('.bubble__reply').filter({ hasText: 'الناتج' }).first().waitFor({ state: 'visible' });

  const newBotButton = page.getByRole('button', { name: 'بوت جديد', exact: true });
  await newBotButton.focus(); await newBotButton.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'إنشاء بوت جديد' });
  await dialog.waitFor({ state: 'visible' });
  assert.equal(await dialog.getByText(/مجموعة|غرفة/).count(), 0, 'Group chat entry points must stay removed');
  const shapeChoices = dialog.getByRole('radiogroup', { name: 'شكل الشخصية' }).getByRole('radio');
  assert.equal(await shapeChoices.count(), 10);
  for (let index = 0; index < 10; index++) {
    const choice = shapeChoices.nth(index);
    const face = choice.locator('[data-avatar-part="body-with-eyes"]');
    const eyes = await face.getAttribute('data-avatar-eyes');
    assert.equal(await face.getAttribute('fill-rule'), 'evenodd');
    assert.ok((eyes.match(/M/g) ?? []).length >= 2);
    // The rendered paths must be the original traced Frostling expression,
    // including closed-eye expressions which intentionally have no pupils.
    const sourceFace = FROSTLING_AVATARS[FROSTLING_SHAPES[index]][DEFAULT_AVATAR_EXPRESSIONS[FROSTLING_SHAPES[index]]];
    const paintedEyes = await choice.locator('[data-avatar-part="eyes"]').getAttribute('d');
    assert.equal(paintedEyes, sourceFace.eyes, 'Original traced eyes are rendered unchanged');
    assert.equal(await face.getAttribute('d'), sourceFace.body, 'Original traced body is rendered unchanged');
    const pupils = choice.locator('[data-avatar-part="pupils"]');
    assert.equal(await pupils.count(), sourceFace.pupils ? 1 : 0);
    if (sourceFace.pupils) assert.equal(await pupils.getAttribute('d'), sourceFace.pupils);
  }
  assert.ok(await page.evaluate(() => !!document.querySelector('[role="dialog"]')?.contains(document.activeElement)));
  assert.equal(await page.locator('.create-modal__preview').evaluate(el => getComputedStyle(el).animationName), 'none');
  await page.screenshot({ path: resolve(shots, 'geometry-picker.png'), fullPage: true, animations: 'disabled' });
  await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'hidden' });
  await newBotButton.focus();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'بوت جديد');
  await newBotButton.click();
  await page.getByRole('textbox', { name: 'اسم البوت' }).fill('Geometry Bot');
  await page.getByRole('textbox', { name: 'وظيفة البوت', exact: true }).fill('مراجعة الحسابات الهندسية');
  await page.getByRole('radio', { name: 'جيم', exact: true }).click();
  await page.getByRole('button', { name: 'إنشاء', exact: true }).click();
  await page.getByRole('textbox', { name: 'راسل Geometry Bot', exact: true }).waitFor({ state: 'visible' });
  await page.locator('.chat').getByText('مراجعة الحسابات الهندسية', { exact: true }).waitFor({ state: 'visible' });
  await layout(page, 'desktop');

  let settings = await openSettings(page, true);
  await settings.waitFor({ state: 'visible' });
  assert.equal(await page.getByRole('menu').count(), 0, 'Account must open settings without an intermediate menu');
  const settingsBounds = await settings.boundingBox();
  const settingsBack = await settings.getByRole('button', { name: 'العودة إلى الإعدادات', exact: true }).boundingBox();
  await page.screenshot({ path: resolve(shots, 'desktop-settings.png'), fullPage: true, animations: 'disabled' });
  const settingsMain = await settings.locator('.app-settings__main').boundingBox();
  assert.ok(settingsBounds && settingsMain && settingsBack && settingsBack.x > settingsMain.x + settingsMain.width / 2, `Settings back button must be on the right of its panel: ${JSON.stringify({ settingsMain, settingsBack })}`);
  assert.equal(await settings.getByRole('button', { name: 'إغلاق', exact: true }).count(), 0, 'Settings must not have duplicate back and close buttons');
  assert.equal(await page.evaluate(() => document.documentElement.dir), 'rtl');
  await page.getByRole('radio', { name: 'داكن', exact: true }).click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  assert.equal(await settings.evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(13, 21, 36)', 'Dark settings must be fully opaque');
  await page.getByRole('radio', { name: 'فاتح', exact: true }).click();
  await page.locator('.app-settings__section-back').click();
  assert.equal(await settings.locator('.app-settings__simple-icon').count(), 0, 'No colored settings logos');
  assert.equal(await settings.locator('.app-settings__simple-item').count(), 3);
  await settings.getByRole('button', { name: 'الحساب', exact: true }).click();
  const logout = settings.getByRole('button', { name: 'تسجيل الخروج', exact: true });
  const logoutBox = await logout.boundingBox();
  const accountRowBox = await settings.locator('.app-settings__account-row').boundingBox();
  const accountSectionBox = await settings.locator('.app-settings__page .cfg-section').boundingBox();
  assert.ok(logoutBox && accountRowBox && accountSectionBox && logoutBox.y > accountRowBox.y + accountRowBox.height && Math.abs(logoutBox.x + logoutBox.width - (accountSectionBox.x + accountSectionBox.width)) < 2, 'Logout is on the physical right of the account row');
  await page.locator('.app-settings__section-back').click();
  await settings.locator('.app-settings__simple-item').filter({ hasText: 'الواجهة' }).click();
  await page.getByRole('radio', { name: 'داكن', exact: true }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: resolve(shots, 'desktop-dark.png'), fullPage: true, animations: 'disabled' });
  await page.locator('.app-settings__section-back').click();
  await page.locator('.app-settings__back').click();
  settings = await openSettings(page, true);
  await page.getByRole('radio', { name: 'فاتح', exact: true }).click();
  await page.locator('.app-settings__section-back').click();
  await page.locator('.app-settings__back').click();

  const desktopComposer = page.getByRole('textbox', { name: 'راسل Geometry Bot', exact: true });
  await desktopComposer.fill('راجع https://github.com/nickvasilescu/bot-hq وexample.com/docs وanalysis.py وworker.mjs وbudget.xlsx وdata/file.unknownext وDocuments/ وddd.md');
  await desktopComposer.press('Enter');
  for (const kind of ['python', 'excel', 'folder']) await page.locator(`.inline-reference .reference-icon.is-${kind}`).last().waitFor({ state: 'visible' });
  const githubLink = page.locator('.inline-reference.is-web[href="https://github.com/nickvasilescu/bot-hq"]').last();
  await githubLink.locator('.reference-icon.is-github').waitFor({ state: 'visible' });
  assert.equal(await githubLink.evaluate(link => link.querySelectorAll('a').length), 0, 'No nested anchors');
  const siteLink = page.locator('.inline-reference.is-web[href="https://example.com/docs"]').last();
  await siteLink.locator('img.inline-reference__favicon').waitFor({ state: 'visible' });
  await page.waitForFunction(() => (document.querySelector('.inline-reference.is-web[href="https://example.com/docs"] img.inline-reference__favicon')?.naturalWidth ?? 0) > 0);
  assert.ok(await siteLink.locator('img.inline-reference__favicon').evaluate(image => image.complete && image.naturalWidth > 0), 'The site favicon must actually load');
  const unknownIcon = page.locator('.inline-reference.is-file').filter({ hasText: 'file.unknownext' }).locator('.reference-icon');
  assert.equal(await unknownIcon.getAttribute('data-icon-source'), 'fallback');
  assert.equal(await unknownIcon.locator('img').count(), 1, 'Fallback uses the Material file SVG');
  assert.equal(await unknownIcon.getAttribute('data-icon-set'), 'material-icon-theme');
  assert.equal(await page.locator('.inline-reference .reference-icon[data-icon-source="javascript"]').count(), 1);
  const markdownReference = page.locator('.inline-reference.is-file').filter({ hasText: 'ddd.md' }).last();
  await markdownReference.locator('.reference-icon[data-icon-source="markdown"] img').waitFor({ state: 'visible' });
  await page.waitForFunction(() => [...document.querySelectorAll('.inline-reference.is-file .reference-icon img')].every(image => image.complete && image.naturalWidth > 0));
  assert.equal(await page.locator('.message-references, .reference-chip, #mention-files').count(), 0);
  assert.equal(await page.locator('.bubble__plain').last().locator('.inline-reference').count(), 8);
  await page.screenshot({ path: resolve(shots, 'desktop-references.png'), fullPage: true, animations: 'disabled' });
  await desktopComposer.fill('@');
  assert.equal(await page.locator('#mention-files, .composer__mentions').count(), 0);
  assert.equal(await desktopComposer.getAttribute('aria-controls'), null);
  await desktopComposer.fill('/goal @');
  const goalMention = page.getByRole('listbox', { name: 'اختر وكيل الهدف', exact: true });
  await goalMention.waitFor({ state: 'visible' });
  await goalMention.getByRole('option', { name: '@ANU هدف مستمر', exact: true }).click();
  assert.equal(await desktopComposer.inputValue(), '/goal @ANU ');
  await desktopComposer.fill('/goal @ANU تحقق من النتيجة حتى تكتمل');
  await desktopComposer.press('Enter');
  await page.getByRole('textbox', { name: 'راسل ANU', exact: true }).waitFor({ state: 'visible' });
  await page.locator('.bubble__plain').filter({ hasText: 'تحقق من النتيجة حتى تكتمل' }).waitFor({ state: 'visible' });
  assert.equal(await page.locator('.bubble__plain').filter({ hasText: '@ANU' }).count(), 0, 'The agent mention is a routing command, not visible goal content');
  await page.getByRole('button', { name: 'الإشعارات', exact: true }).click();
  await page.locator('.tasks-activity').waitFor({ state: 'visible' });
  assert.equal(await page.locator('.tasks-activity .task-row').count(), 1, 'Only the explicit goal appears in notifications');
  assert.equal(await page.locator('.tasks-activity').getByText('تحقق من النتيجة حتى تكتمل', { exact: true }).count(), 1);
  assert.equal(await page.locator('.tasks-activity').getByText('احسب (8 + 4) * 2', { exact: true }).count(), 0);
  await page.getByRole('button', { name: 'العودة إلى البوتات', exact: true }).click();
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).click();

  await page.locator('.chat__pill').click();
  const desktopDetails = page.getByRole('complementary', { name: 'تفاصيل المحادثة' });
  await desktopDetails.waitFor({ state: 'visible' });
  assert.equal(await desktopDetails.getByRole('tab').count(), 3);
  assert.equal(await desktopDetails.locator('.voice-settings').count(), 0);
  assert.equal(await desktopDetails.locator('.panel-row--computer').count(), 1);
  assert.equal(await desktopDetails.locator('.computer-thumb__face, .computer-thumb__awake, .computer-thumb.has-shot').count(), 1);
  assert.equal(await desktopDetails.locator('.computer-browser, .bot-browser-home, .browser-viewer').count(), 0);
  assert.equal(await desktopDetails.locator('.panel-row--routine').count(), 0);
  await desktopDetails.getByText('اطلب من الوكيل في المحادثة جدولة مهمة، وستظهر هنا.', { exact: true }).waitFor({ state: 'visible' });
  await desktopDetails.getByRole('tab', { name: 'المحادثات', exact: true }).click();
  assert.equal(await desktopDetails.locator('.profile-conversations').count(), 1);
  await desktopDetails.getByRole('tab', { name: 'النشاط', exact: true }).click();
  const portraitBox = await desktopDetails.locator('.details__portrait').boundingBox();
  const editBox = await desktopDetails.getByRole('button', { name: 'تعديل Geometry Bot', exact: true }).boundingBox();
  assert.ok(portraitBox && editBox && editBox.x + editBox.width / 2 > portraitBox.x + portraitBox.width / 2, 'Edit pencil must be right of the avatar');
  assert.equal(await desktopDetails.getByRole('button', { name: 'مهمة مجدولة', exact: true }).count(), 0);
  await desktopDetails.getByRole('button', { name: 'تعديل Geometry Bot', exact: true }).click();
  const botSettings = page.getByRole('dialog', { name: 'إعدادات Geometry Bot', exact: true });
  await botSettings.waitFor({ state: 'visible' });
  await page.waitForTimeout(300);
  for (const removed of ['مستوى التفكير', 'نوع الاستخدام', 'محادثة جديدة', 'جعله رئيسياً', 'التذكيرات']) assert.equal(await botSettings.getByText(removed, { exact: false }).count(), 0);
  await page.screenshot({ path: resolve(shots, 'desktop-profile-settings.png'), fullPage: true, animations: 'disabled' });
  await botSettings.getByRole('button', { name: 'إغلاق', exact: true }).click();
  await page.screenshot({ path: resolve(shots, 'desktop-computer.png'), fullPage: true, animations: 'disabled' });
  await page.getByRole('button', { name: 'إغلاق التفاصيل', exact: true }).click();

  await page.setViewportSize({ width: 768, height: 1024 });
  await layout(page, 'tablet');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.app.is-mobile-layout:not(.is-mobile-chat-open) .sidebar').waitFor({ state: 'visible' });
  await page.locator('.sidebar').evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  assert.equal(await page.getByRole('button', { name: 'العودة إلى البوتات', exact: true }).isVisible(), false);
  assert.equal(await page.getByRole('textbox', { name: /^راسل / }).count(), 0);
  assert.equal(await page.locator('.sidebar').evaluate(el => el.getBoundingClientRect().width), 390);
  assert.equal(await page.locator('.traffic-lights').count(), 0);
  assert.equal(await page.locator('.pinned').count(), 0);
  assert.equal(await page.locator('.sidebar__footer').count(), 0);
  assert.equal(await page.locator('.bot-row').filter({ hasText: 'ANU' }).count(), 1);
  assert.deepEqual(await page.locator('.sidebar__controls button').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label'))), ['الإشعارات', 'البحث', 'بوت جديد']);
  const accountBox = await page.getByRole('button', { name: 'الحساب', exact: true }).boundingBox();
  const newBotBox = await page.getByRole('button', { name: 'بوت جديد', exact: true }).boundingBox();
  await page.screenshot({ path: resolve(shots, 'phone-home-layout.png'), fullPage: true, animations: 'disabled' });
  assert.ok(accountBox && accountBox.x < 60, `Account button must be small at the physical left: ${JSON.stringify(accountBox)}`);
  assert.ok(newBotBox && Math.abs(newBotBox.x + newBotBox.width - 374) < 1, `New bot button must be at the physical right edge: ${JSON.stringify(newBotBox)}`);
  await page.getByRole('button', { name: 'الإشعارات', exact: true }).click();
  await page.locator('.tasks-view').waitFor({ state: 'visible' });
  assert.equal(await page.getByRole('button', { name: 'هدف جديد', exact: true }).count(), 0);
  assert.equal(await page.locator('.goal-manager').count(), 0);
  const routineManager = page.locator('.routine-manager');
  await routineManager.waitFor({ state: 'visible' });
  await routineManager.getByText('لا توجد مهام مجدولة.', { exact: false }).waitFor({ state: 'visible' });
  assert.equal(await routineManager.getByRole('button', { name: 'مهمة مجدولة', exact: true }).count(), 0);
  assert.equal(await page.getByRole('dialog', { name: 'مهمة مجدولة جديدة', exact: true }).count(), 0);
  assert.equal(await page.locator('.routine-composer, .routine-bots__opt').count(), 0);
  for (const filter of ['قيد التنفيذ', 'المكتملة', 'الكل']) {
    await page.getByRole('tab', { name: filter === 'قيد التنفيذ' ? /^قيد التنفيذ/ : filter, exact: filter !== 'قيد التنفيذ' }).click();
  }
  assert.equal(await page.getByRole('dialog', { name: 'الإعدادات', exact: true }).count(), 0);
  await page.screenshot({ path: resolve(shots, 'phone-tasks.png'), fullPage: true, animations: 'disabled' });
  await page.getByRole('button', { name: 'العودة إلى البوتات', exact: true }).click();
  assert.equal(await page.locator('.agent-bubble').count(), 0, 'Agent bubble must stay removed');
  assert.equal(await page.locator('.vcall').count(), 0, 'Voice call UI must stay removed');
  const mobileSettings = await openSettings(page);
  assert.equal(await mobileSettings.locator('.app-settings__simple-item').count(), 3, 'Phone settings menu has only the three requested items');
  await page.screenshot({ path: resolve(shots, 'phone-settings-menu.png'), fullPage: true, animations: 'disabled' });
  await mobileSettings.getByRole('button', { name: 'التطبيقات المرتبطة', exact: true }).click();
  await mobileSettings.getByRole('button', { name: 'ربط', exact: true }).click();
  await page.locator('.apps-modal').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'البحث', exact: true }).click();
  await page.locator('.sidebar__search').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await page.locator('.sidebar__search').waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'بوت جديد', exact: true }).click();
  const mobileCreate = page.getByRole('dialog', { name: 'إنشاء بوت جديد' });
  await mobileCreate.waitFor({ state: 'visible' });
  assert.ok(await mobileCreate.getByRole('textbox', { name: 'وظيفة البوت', exact: true }).isVisible());
  const createBox = await mobileCreate.boundingBox();
  assert.ok(createBox && createBox.x >= 0 && createBox.x + createBox.width <= 390);
  await page.screenshot({ path: resolve(shots, 'phone-create.png'), fullPage: true, animations: 'disabled' });
  await mobileCreate.getByRole('button', { name: 'إغلاق', exact: true }).click();
  await page.screenshot({ path: resolve(shots, 'phone-home.png'), fullPage: true, animations: 'disabled' });
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).click();
  await layout(page, 'phone');
  const phoneChatBounds = await page.locator('.chat').boundingBox();
  assert.equal(phoneChatBounds?.width, 390);
  const phoneUserBubble = await page.locator('.group.is-right .bubble.is-user').last().boundingBox();
  const alignmentDebug = await page.locator('.group.is-right .bubble.is-user').last().evaluate(bubble => {
    const wrap = bubble.parentElement;
    const group = wrap?.parentElement;
    const column = group?.parentElement;
    const describe = element => element ? { className: element.className, direction: getComputedStyle(element).direction, alignItems: getComputedStyle(element).alignItems, marginLeft: getComputedStyle(element).marginLeft, marginRight: getComputedStyle(element).marginRight, width: getComputedStyle(element).width, transform: getComputedStyle(element).transform, rect: element.getBoundingClientRect().toJSON() } : null;
    return { bubble: describe(bubble), wrap: describe(wrap), group: describe(group), column: describe(column), rootDirection: getComputedStyle(document.documentElement).direction };
  });
  assert.ok(phoneChatBounds && phoneUserBubble && phoneUserBubble.x + phoneUserBubble.width / 2 > phoneChatBounds.x + phoneChatBounds.width / 2, `User messages must align to the physical right in RTL: ${JSON.stringify({ phoneChatBounds, phoneUserBubble, alignmentDebug })}`);
  const backButton = page.getByRole('button', { name: 'العودة إلى البوتات', exact: true });
  assert.ok((await backButton.boundingBox())?.x > 300);
  assert.equal(await page.getByRole('button', { name: 'عرض التفاصيل', exact: true }).isVisible(), false);
  assert.equal(await page.getByRole('button', { name: 'سجل المحادثات', exact: true }).count(), 0);
  await backButton.click();
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).click();
  const mobileComposer = page.getByRole('textbox', { name: 'راسل Geometry Bot', exact: true });
  assert.equal((await mobileComposer.boundingBox())?.height, 44);
  const longPhoneMessage = 'هذه رسالة عربية طويلة لاختبار عرض المحادثة على الهاتف والتأكد من أن النص يستخدم المساحة المتاحة بشكل مريح بدلاً من التحول إلى عمود ضيق بسبب الوقت أو أزرار الإجراءات.';
  await mobileComposer.fill(longPhoneMessage); await mobileComposer.press('Enter');
  const longPhoneBubble = page.locator('.bubble.is-user').filter({ hasText: longPhoneMessage });
  await longPhoneBubble.waitFor({ state: 'visible' });
  assert.ok((await longPhoneBubble.boundingBox())?.width >= 320, 'Long phone messages must use the available width');
  assert.equal(await longPhoneBubble.locator('..').locator('.bubble__time').isVisible(), false);
  await longPhoneBubble.locator('..').getByRole('button', { name: 'رد على الرسالة', exact: true }).click();
  await page.locator('.composer__reply').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'إلغاء الرد', exact: true }).click();
  await page.screenshot({ path: resolve(shots, 'phone-wide-message.png'), fullPage: true, animations: 'disabled' });
  await mobileComposer.fill('احسب 2 * 3'); await mobileComposer.press('Enter');
  await page.locator('.chat').getByText('الناتج', { exact: false }).first().waitFor({ state: 'visible', timeout: 20000 });
  await page.getByRole('button', { name: 'إضافة مرفق', exact: true }).click();
  for (const action of ['ملفات', 'صور', 'التقاط صورة']) {
    const item = page.getByRole('menuitem', { name: action, exact: true });
    assert.equal(await item.isVisible(), true);
    assert.equal(await item.locator('.menu__item-icon').count(), 1);
  }
  assert.deepEqual(await page.locator('.composer .menu__item').allTextContents(), ['ملفات', 'صور', 'التقاط صورة']);
  assert.equal(await page.locator('input[aria-label="التقاط صورة"]').getAttribute('capture'), 'environment');
  await page.screenshot({ path: resolve(shots, 'phone-attachment-menu.png'), fullPage: true, animations: 'disabled' });
  let chooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'ملفات', exact: true }).click();
  await (await chooserPromise).setFiles([
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('ANU mobile file upload') },
    { name: 'preview.mp4', mimeType: 'video/mp4', buffer: video },
  ]);
  await page.locator('.composer-attachment').filter({ hasText: 'notes.txt' }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'إضافة مرفق', exact: true }).click();
  chooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'صور', exact: true }).click();
  await (await chooserPromise).setFiles({ name: 'preview.png', mimeType: 'image/png', buffer: png });
  await page.locator('.composer-attachment').nth(2).waitFor({ state: 'visible' });
  assert.equal(await page.locator('.composer-attachment').count(), 3);
  await mobileComposer.fill('راجع الملفات المرفقة');
  await page.screenshot({ path: resolve(shots, 'phone-attachments.png'), fullPage: true, animations: 'disabled' });
  await page.getByRole('button', { name: 'إرسال', exact: true }).click();
  const sentBubble = page.locator('.bubble-wrap.is-new');
  await sentBubble.waitFor({ state: 'visible' });
  assert.equal(await sentBubble.locator('.bubble').evaluate(el => getComputedStyle(el).animationName), 'message-in');
  await page.screenshot({ path: resolve(shots, 'phone-sent-animation.png'), fullPage: true, animations: 'disabled' });
  await sentBubble.waitFor({ state: 'hidden', timeout: 2000 });
  await page.locator('.bubble__attachment').filter({ hasText: 'notes.txt' }).click();
  let preview = page.getByRole('dialog', { name: 'معاينة notes.txt', exact: true });
  await preview.getByText('ANU mobile file upload', { exact: true }).waitFor({ state: 'visible' });
  assert.equal(await preview.locator('.artifact-preview__file-icon .reference-icon').getAttribute('data-icon-source'), 'document');
  assert.equal(await preview.locator('.artifact-preview__file-icon .reference-icon[data-icon-set="material-icon-theme"] img').count(), 1, 'Preview uses the official Material text-file SVG');
  assert.equal(await preview.getByRole('button', { name: 'المزيد من خيارات الملف', exact: true }).count(), 0, 'No duplicate download menu');
  await preview.getByRole('link', { name: 'فتح notes.txt في تبويب جديد', exact: true }).waitFor({ state: 'visible' });
  assert.equal(await preview.locator('.artifact-preview__panel').evaluate(panel => getComputedStyle(panel).animationName), 'preview-in');
  assert.equal(await preview.locator('.artifact-preview__header').evaluate(header => getComputedStyle(header).flexDirection), 'row-reverse');
  await preview.getByRole('button', { name: 'توسيع المعاينة', exact: true }).click();
  assert.equal(await preview.getByRole('button', { name: 'تصغير المعاينة', exact: true }).getAttribute('aria-pressed'), 'true');
  await preview.getByRole('button', { name: 'تصغير المعاينة', exact: true }).click();
  const downloadHref = await preview.getByRole('link', { name: 'تنزيل notes.txt', exact: true }).getAttribute('href');
  const downloadedPreview = await page.request.get(`${base}${downloadHref}`);
  assert.equal(downloadedPreview.status(), 200);
  assert.equal(await downloadedPreview.text(), 'ANU mobile file upload');
  await page.waitForTimeout(250);
  await page.screenshot({ path: resolve(shots, 'phone-text-preview.png'), fullPage: true, animations: 'disabled' });
  await preview.getByRole('button', { name: 'إغلاق المعاينة', exact: true }).click();
  await preview.waitFor({ state: 'hidden' });
  await page.locator('.bubble__attachment-image img[alt="preview.png"]').click();
  preview = page.getByRole('dialog', { name: 'معاينة preview.png', exact: true });
  await preview.locator('.artifact-preview__content img').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.artifact-preview__content img')?.naturalWidth === 640);
  const imageHref = await preview.getByRole('link', { name: 'تنزيل preview.png', exact: true }).getAttribute('href');
  const downloadedImage = await page.request.get(`${base}${imageHref}`);
  assert.deepEqual(await downloadedImage.body(), png);
  await page.screenshot({ path: resolve(shots, 'phone-image-preview.png'), fullPage: true, animations: 'disabled' });
  await preview.getByRole('button', { name: 'إغلاق المعاينة', exact: true }).click();
  await preview.waitFor({ state: 'hidden' });
  await page.locator('.bubble__attachment-video').filter({ hasText: 'preview.mp4' }).click();
  preview = page.getByRole('dialog', { name: 'معاينة preview.mp4', exact: true });
  const videoPlayer = preview.locator('video');
  await videoPlayer.waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.artifact-preview__content video')?.readyState >= 1);
  await videoPlayer.evaluate(async element => { await element.play(); });
  await page.waitForFunction(() => (document.querySelector('.artifact-preview__content video')?.currentTime ?? 0) > 0);
  await videoPlayer.evaluate(element => element.pause());
  const videoHref = await preview.getByRole('link', { name: 'تنزيل preview.mp4', exact: true }).getAttribute('href');
  const downloadedVideo = await page.request.get(`${base}${videoHref}`);
  assert.deepEqual(await downloadedVideo.body(), video);
  await page.screenshot({ path: resolve(shots, 'phone-video-preview.png'), fullPage: true, animations: 'disabled' });
  await preview.getByRole('button', { name: 'إغلاق المعاينة', exact: true }).click();
  const userId = store.webUser('ui@example.com', 'مستخدم الواجهة').id;
  const geometryBot = store.agents(userId).find(agent => agent.name === 'Geometry Bot');
  assert.ok(geometryBot);
  const mediaTask = store.tasks(userId).find(task => task.agentId === geometryBot.id && task.goal === 'راجع الملفات المرفقة');
  assert.ok(mediaTask);
  for (let attempt = 0; attempt < 100 && store.task(userId, mediaTask.id)?.status !== 'completed'; attempt++) await new Promise(resolve => setTimeout(resolve, 100));
  assert.equal(store.task(userId, mediaTask.id)?.status, 'completed');
  store.addArtifact(userId, mediaTask.id, 'agent-report.docx', 'application/octet-stream', Buffer.from('Agent report').toString('base64'), 'output', 'base64');
  store.addArtifact(userId, mediaTask.id, 'agent-preview.png', 'image/png', png.toString('base64'), 'output', 'base64');
  store.addArtifact(userId, mediaTask.id, 'agent-preview-2.png', 'image/png', png.toString('base64'), 'output', 'base64');
  store.addArtifact(userId, mediaTask.id, 'agent-preview-3.png', 'image/png', png.toString('base64'), 'output', 'base64');
  store.addArtifact(userId, mediaTask.id, 'agent-preview.mp4', 'video/mp4', video.toString('base64'), 'output', 'base64');
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).click();
  const agentMedia = page.locator('.bubble-wrap.is-left').filter({ has: page.locator('.bubble__attachment-image img[alt="agent-preview.png"]') });
  await agentMedia.locator('.bubble__media-grid .bubble__attachment-image').first().waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.bubble-wrap.is-left .bubble__attachment-image img')?.naturalWidth === 640);
  await agentMedia.locator('.bubble__attachment-video').filter({ hasText: 'agent-preview.mp4' }).waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.bubble-wrap.is-left .bubble__attachment-video video')?.readyState >= 1);
  await agentMedia.scrollIntoViewIfNeeded();
  assert.equal(await agentMedia.locator('.bubble__media-grid .bubble__attachment-image').count(), 3, 'Multiple agent images form a compact separate grid');
  assert.equal(await agentMedia.locator('.bubble .bubble__attachment, .bubble .bubble__attachment-image, .bubble .bubble__attachment-video').count(), 0, 'No attachment is wrapped by a colored text bubble');
  const imageGrid = await agentMedia.locator('.bubble__media-grid').boundingBox();
  assert.ok(imageGrid && imageGrid.width <= 270, 'Agent image grid stays compact');
  await page.screenshot({ path: resolve(shots, 'phone-agent-media.png'), fullPage: true, animations: 'disabled' });
  // An agent-generated document must expose the same Material identity in preview.
  await agentMedia.locator('.bubble__attachment').filter({ hasText: 'agent-report.docx' }).click();
  preview = page.getByRole('dialog', { name: 'معاينة agent-report.docx', exact: true });
  await preview.locator('.artifact-preview__empty .reference-icon[data-icon-source="word"][data-icon-set="microsoft-fluent"] img').waitFor({ state: 'visible' });
  await preview.locator('.artifact-preview__panel').evaluate(panel => panel.getAnimations().forEach(animation => animation.finish()));
  assert.ok(Math.abs(await preview.locator('.artifact-preview__empty .reference-icon').evaluate(icon => icon.getBoundingClientRect().width) - 64) < 0.1);
  assert.equal(await preview.locator('.artifact-preview__panel').evaluate(panel => getComputedStyle(panel).borderRadius), '24px');
  assert.equal(await preview.getByText('لا تتوفر معاينة مدمجة لهذا النوع', { exact: true }).count(), 1);
  await page.screenshot({ path: resolve(shots, 'phone-agent-file-preview.png'), fullPage: true, animations: 'disabled' });
  await preview.getByRole('button', { name: 'إغلاق المعاينة', exact: true }).click();
  await preview.waitFor({ state: 'hidden' });
  await mobileComposer.fill('أرفقت صورة وملفاً مع نص واضح');
  await page.locator('input[aria-label="اختيار الملفات"]').setInputFiles([
    { name: 'extra-report.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from('Separate file') },
    { name: 'extra-photo.png', mimeType: 'image/png', buffer: png },
  ]);
  await page.locator('.composer-attachment').filter({ hasText: 'extra-photo.png' }).waitFor({ state: 'visible' });
  await mobileComposer.press('Enter');
  const mixedMessage = page.locator('.bubble-wrap.is-right.has-attachments').filter({ hasText: 'أرفقت صورة وملفاً مع نص واضح' });
  await mixedMessage.locator('.bubble__attachment-image').waitFor({ state: 'visible' });
  assert.equal(await mixedMessage.locator(':scope > .bubble > .bubble__attachment-image, :scope > .bubble > .bubble__attachment, :scope > .bubble > .bubble__media-grid').count(), 0, 'Text bubble never wraps an image or file');
  assert.equal(await mixedMessage.locator(':scope > .bubble__attachment-stack .bubble__media-grid > .bubble__attachment-image').count(), 1);
  assert.equal(await mixedMessage.locator(':scope > .bubble__attachment-stack > .bubble__attachment-row > .bubble__attachment').count(), 1);
  await mixedMessage.scrollIntoViewIfNeeded();
  await page.screenshot({ path: resolve(shots, 'phone-mixed-message-attachments.png'), fullPage: true, animations: 'disabled' });
  await mixedMessage.locator('.bubble__attachment-image').click();
  preview = page.getByRole('dialog', { name: 'معاينة extra-photo.png', exact: true });
  await preview.waitFor({ state: 'visible' });
  await preview.getByRole('button', { name: 'إغلاق المعاينة', exact: true }).click();
  await preview.waitFor({ state: 'hidden' });
  await mobileComposer.fill('افتح notes.txt'); await mobileComposer.press('Enter');
  const fileReference = page.locator('.inline-reference.is-file').filter({ hasText: 'notes.txt' }).last();
  await fileReference.click();
  preview = page.getByRole('dialog', { name: 'معاينة notes.txt', exact: true });
  await preview.getByText('ANU mobile file upload', { exact: true }).waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await preview.waitFor({ state: 'hidden' });
  assert.ok(await fileReference.evaluate(element => document.activeElement === element), 'Closing a file preview restores focus to its inline reference');
  await fileReference.click();
  preview = page.getByRole('dialog', { name: 'معاينة notes.txt', exact: true });
  await preview.waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await preview.waitFor({ state: 'hidden' });
  await fileReference.click();
  preview = page.getByRole('dialog', { name: 'معاينة notes.txt', exact: true });
  await preview.waitFor({ state: 'visible' });
  await preview.getByRole('button', { name: 'إغلاق المعاينة', exact: true }).click();
  await preview.waitFor({ state: 'hidden' });
  assert.ok(await fileReference.evaluate(element => document.activeElement === element), 'Rapid preview close and reopen preserves focus and pointer interaction');

  await page.locator('.chat__pill').click();
  let conversationProfile = page.getByRole('complementary', { name: 'تفاصيل المحادثة' });
  await conversationProfile.getByRole('tab', { name: 'المحادثات', exact: true }).click();
  let conversations = conversationProfile.locator('.profile-conversations');
  await conversations.getByRole('button', { name: 'محادثة جديدة', exact: true }).click();
  await page.locator('.empty-chat__title').filter({ hasText: 'Geometry Bot' }).waitFor({ state: 'visible' });
  await mobileComposer.fill('المحادثة الثانية'); await mobileComposer.press('Enter');
  await page.locator('.bubble__plain').filter({ hasText: 'المحادثة الثانية' }).waitFor({ state: 'visible' });
  await page.locator('.chat__pill').click();
  conversationProfile = page.getByRole('complementary', { name: 'تفاصيل المحادثة' });
  await conversationProfile.getByRole('tab', { name: 'المحادثات', exact: true }).click();
  conversations = conversationProfile.locator('.profile-conversations');
  await conversations.locator('.conversation-row').first().waitFor({ state: 'visible' });
  await conversations.locator('.conversation-row').nth(1).waitFor({ state: 'visible' });
  assert.equal(await conversations.locator('.conversation-row').count(), 2);
  assert.equal(await conversations.locator('.profile-conversations__intro').count(), 0);
  await conversations.scrollIntoViewIfNeeded();
  await page.screenshot({ path: resolve(shots, 'phone-conversations.png'), fullPage: true, animations: 'disabled' });
  await conversations.locator('.conversation-row:not(.is-active)').click();
  await page.locator('.bubble__plain').filter({ hasText: 'احسب 2 * 3' }).waitFor({ state: 'visible' });
  assert.equal(await page.locator('.bubble__plain').filter({ hasText: 'المحادثة الثانية' }).count(), 0);
  await page.locator('.bubble__attachment-image img[alt="preview.png"]').waitFor({ state: 'visible' });
  const originalMediaMessage = page.locator('.bubble-wrap.is-right.has-attachments').filter({ has: page.locator('.bubble__attachment-image img[alt="preview.png"]') });
  assert.equal(await originalMediaMessage.locator('.bubble__attachment-image').count(), 1);
  assert.equal(await originalMediaMessage.locator('.bubble__attachment-video').count(), 1);

  await page.locator('.chat__pill').click();
  await page.waitForTimeout(250);
  const mobileDetails = page.getByRole('complementary', { name: 'تفاصيل المحادثة' });
  const detailsBox = await mobileDetails.boundingBox();
  assert.ok(detailsBox && detailsBox.x === 0 && detailsBox.width === 390);
  assert.equal(await page.getByText('Add to Slack', { exact: false }).count(), 0);
  assert.equal(await mobileDetails.getByRole('tab').count(), 3);
  assert.equal(await mobileDetails.locator('.computer-browser, .bot-browser-home, .browser-viewer').count(), 0);
  await page.screenshot({ path: resolve(shots, 'phone-details.png'), fullPage: true, animations: 'disabled' });
  assert.equal(await mobileDetails.locator('.panel-row--computer').count(), 1);
  assert.equal(await mobileDetails.locator('.computer-thumb__face, .computer-thumb__awake, .computer-thumb.has-shot').count(), 1);
  await page.screenshot({ path: resolve(shots, 'phone-computer.png'), fullPage: true, animations: 'disabled' });
  await mobileDetails.locator('.panel-row--computer').click();
  const phoneViewer = page.getByRole('dialog', { name: 'حاسوب Geometry Bot', exact: true });
  await phoneViewer.waitFor({ state: 'visible' });
  const phoneViewerBox = await phoneViewer.boundingBox();
  assert.ok(phoneViewerBox && phoneViewerBox.x === 0 && phoneViewerBox.width === 390);
  await page.waitForTimeout(250);
  await page.screenshot({ path: resolve(shots, 'phone-computer-viewer.png'), fullPage: true, animations: 'disabled' });
  await phoneViewer.getByRole('button', { name: 'إغلاق الحاسوب', exact: true }).click();
  await page.getByRole('button', { name: 'إغلاق التفاصيل' }).click();
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).waitFor({ state: 'visible', timeout: 15000 });
  assert.equal(await page.getByRole('textbox', { name: /^راسل / }).count(), 0);
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).click();
  await page.getByRole('textbox', { name: /^راسل / }).waitFor({ state: 'visible', timeout: 15000 });
  assert.equal(await page.getByRole('button', { name: 'المتابعة بالبريد الإلكتروني' }).count(), 0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Reduced motion keeps a short opacity cue and drops the spatial travel;
  // it does not kill every animation with a sub-millisecond duration.
  const reducedBubble = await page.locator('.bubble').first().evaluate(el => {
    const style = getComputedStyle(el);
    return { name: style.animationName, duration: parseFloat(style.animationDuration) };
  });
  assert.equal(reducedBubble.name, 'reduced-fade');
  assert.ok(reducedBubble.duration > 0 && reducedBubble.duration <= 0.12, `Reduced bubble cue must stay brief: ${reducedBubble.duration}`);
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/?view=mobile`, { waitUntil: 'networkidle' });
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).waitFor({ state: 'visible', timeout: 15000 });
  const previewBox = await page.locator('.app').boundingBox();
  assert.equal(previewBox?.width, 390);
  assert.ok(previewBox && previewBox.x > 0);
  const previewSize = await page.evaluate(() => ({ viewport: innerHeight, page: document.documentElement.scrollHeight }));
  assert.ok(previewSize.page <= previewSize.viewport + 1);
  await page.screenshot({ path: resolve(shots, 'desktop-mobile-preview.png'), fullPage: true, animations: 'disabled' });
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).click();
  await page.getByRole('textbox', { name: 'راسل Geometry Bot', exact: true }).waitFor({ state: 'visible' });
  await page.screenshot({ path: resolve(shots, 'desktop-mobile-preview-chat.png'), fullPage: true, animations: 'disabled' });
  await page.locator('.chat__pill').click();
  const previewDetails = page.getByRole('complementary', { name: 'تفاصيل المحادثة' });
  await previewDetails.waitFor({ state: 'visible' });
  await page.waitForTimeout(250);
  const previewDetailsBox = await previewDetails.boundingBox();
  assert.equal(previewDetailsBox?.width, 390);
  assert.ok(previewDetailsBox && previewBox && Math.abs(previewDetailsBox.x - previewBox.x) < 1);
  assert.equal(await previewDetails.locator('.browser-viewer, .bot-browser-home').count(), 0);
  await page.screenshot({ path: resolve(shots, 'desktop-mobile-preview-details.png'), fullPage: true, animations: 'disabled' });
  await previewDetails.locator('.panel-row--computer').click();
  const previewViewer = page.getByRole('dialog', { name: 'حاسوب Geometry Bot', exact: true });
  await previewViewer.waitFor({ state: 'visible' });
  const previewViewerBox = await previewViewer.boundingBox();
  assert.equal(previewViewerBox?.width, 390);
  assert.ok(previewViewerBox && previewBox && Math.abs(previewViewerBox.x - previewBox.x) < 1);
  await page.screenshot({ path: resolve(shots, 'desktop-mobile-preview-computer.png'), fullPage: true, animations: 'disabled' });
  await previewViewer.getByRole('button', { name: 'إغلاق الحاسوب', exact: true }).click();
  await page.getByRole('button', { name: 'إغلاق التفاصيل', exact: true }).click();
  await page.getByRole('button', { name: 'العودة إلى البوتات', exact: true }).click();
  const previewSettings = await openSettings(page);
  await previewSettings.waitFor({ state: 'visible' });
  await page.waitForTimeout(250);
  const settingsBox = await previewSettings.boundingBox();
  assert.equal(settingsBox?.width, 390);
  assert.ok(settingsBox && previewBox && Math.abs(settingsBox.x - previewBox.x) < 1);
  await page.waitForTimeout(300);
  await page.screenshot({ path: resolve(shots, 'desktop-mobile-preview-settings.png'), fullPage: true, animations: 'disabled' });
  await previewSettings.locator('.app-settings__back').click();
  assert.deepEqual(errors, [], errors.join('\n'));
  console.log('ANU_UI_VERIFIED');
} finally {
  await browser?.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
