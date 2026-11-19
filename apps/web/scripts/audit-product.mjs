import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { createApp } from '../../server/dist/index.js';
import { createRoutine } from '../../server/dist/routines.js';

const root = resolve('apps/server/data/product-audit', randomUUID());
const shots = resolve('apps/web/test-results/product-audit');
mkdirSync(shots, { recursive: true });
const { app, store } = await createApp({ dbPath: resolve(root, 'db.sqlite'), workspaceRoot: resolve(root, 'work'), webRoot: resolve('apps/web/dist'), sandboxMode: 'process', env: { CHROME_BIN: process.env.CHROME_BIN } });
const errors = [];
const report = { screens: [], viewports: [], console: errors };
let browser;

async function shot(page, name) {
  await page.waitForTimeout(200);
  const size = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth }));
  assert.ok(size.page <= size.viewport + 1, `${name}: horizontal overflow ${size.page} > ${size.viewport}`);
  const unnamed = await page.locator('button:visible, a:visible, input:visible, textarea:visible').evaluateAll(elements => elements.flatMap(element => {
    const html = element;
    const name = html.getAttribute('aria-label') || html.getAttribute('title') || html.textContent?.trim() || html.getAttribute('placeholder') || html.labels?.[0]?.textContent?.trim() || html.querySelector('img[alt]:not([alt=""])')?.getAttribute('alt');
    return name ? [] : [{ tag: html.tagName, className: html.className }];
  }));
  assert.deepEqual(unnamed, [], `${name}: unnamed controls ${JSON.stringify(unnamed)}`);
  await page.screenshot({ path: resolve(shots, `${name}.png`), fullPage: true, animations: 'disabled' });
  report.screens.push(name);
}

async function mobileSection(page, label, name) {
  const settings = page.getByRole('dialog', { name: 'الإعدادات', exact: true });
  await settings.getByRole('button', { name: label, exact: true }).click();
  await settings.locator('.app-settings__main').waitFor({ state: 'visible' });
  await shot(page, name);
  await settings.locator('.app-settings__section-back').click();
}

try {
  await app.listen({ host: '127.0.0.1', port: 0 });
  const base = `http://127.0.0.1:${app.server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN ?? '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: 'light' });
  const page = await context.newPage();
  page.on('console', message => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
  page.on('pageerror', error => errors.push(`page: ${error.message}`));
  page.on('response', response => { if (response.status() >= 500) errors.push(`network: ${response.status()} ${response.url()}`); });
  await page.goto(base, { waitUntil: 'networkidle' });
  await shot(page, 'phone-login');
  await page.getByRole('textbox', { name: 'البريد الإلكتروني', exact: true }).fill('audit@example.com');
  await page.getByRole('textbox', { name: 'الاسم', exact: true }).fill('مستخدم التدقيق');
  await page.getByRole('button', { name: 'المتابعة بالبريد الإلكتروني' }).click();
  await page.locator('.bot-row').filter({ hasText: 'ANU' }).waitFor({ state: 'visible' });

  const userId = store.webUser('audit@example.com', 'مستخدم التدقيق').id;
  const bot = store.agents(userId)[0];
  const archived = store.defaultConversation(userId, bot.id);
  const current = store.freshConversation(userId, bot.id);
  store.selectConversation(userId, bot.id, archived.id);
  const oldTask = store.createTask(userId, bot.id, 'المحادثة القديمة التي لا يجب فتحها');
  store.updateTask(oldTask.id, 'completed', 'اكتمل', 100, 'نتيجة قديمة');
  store.selectConversation(userId, bot.id, current.id);
  const task = store.createTask(userId, bot.id, 'تلخيص تقرير المبيعات', [], current.id, 'goal');
  store.updateTask(task.id, 'completed', 'اكتمل العمل', 100, 'الناتج **24** مع [مصدر](https://example.com/report)');
  const ordinaryTask = store.createTask(userId, bot.id, 'رسالة عادية لا تظهر في الإشعارات', [], current.id);
  store.updateTask(ordinaryTask.id, 'completed', 'اكتمل العمل', 100, 'رد عادي');
  store.addMessage(userId, bot.id, task.id, 'agent', 'الناتج **24**', current.id, null, [{ url: 'https://example.com/report', title: 'تقرير موثق' }]);
  const routine = createRoutine(store, userId, bot.id, { name: 'موجز الصباح', prompt: 'لخص أخبار التقنية', schedule: 'daily', time: '09:00', timezone: 'UTC' });
  await page.reload({ waitUntil: 'networkidle' });
  await shot(page, 'phone-roster');
  assert.equal((await page.locator('.bot-row__preview').first().textContent())?.includes('**'), false, 'roster preview exposes Markdown');

  await page.getByRole('button', { name: 'البحث', exact: true }).click();
  const search = page.locator('.sidebar__search');
  await search.waitFor({ state: 'visible' });
  await search.getByRole('textbox', { name: 'البحث في البوتات', exact: true }).fill('لا يوجد مطابق');
  await page.getByText('لا توجد بوتات تطابق', { exact: false }).waitFor({ state: 'visible' });
  assert.equal(await search.getByRole('textbox').getAttribute('placeholder'), 'ابحث في البوتات');
  await shot(page, 'phone-search-empty');
  await page.keyboard.press('Escape');
  await page.locator('.sidebar__search').waitFor({ state: 'hidden' });

  await page.getByRole('button', { name: 'بوت جديد', exact: true }).click();
  const create = page.getByRole('dialog', { name: 'إنشاء بوت جديد' });
  const shapes = create.getByRole('radiogroup', { name: 'شكل الشخصية' }).getByRole('radio');
  for (let index = 0; index < await shapes.count(); index++) {
    await shapes.nth(index).click();
    assert.equal(await shapes.nth(index).getAttribute('aria-checked'), 'true');
  }
  const colors = create.getByRole('radiogroup', { name: 'لون الشخصية' }).getByRole('radio');
  for (let index = 0; index < await colors.count(); index++) await colors.nth(index).click();
  await shot(page, 'phone-create-all-pickers');
  await page.keyboard.press('Escape');

  await page.locator('.bot-row').filter({ hasText: 'ANU' }).click();
  await page.locator('.chat').getByText('الناتج', { exact: false }).first().waitFor({ state: 'visible' });
  const citation = page.locator('.cite-chip[href="https://example.com/report"]');
  await citation.waitFor({ state: 'visible' });
  assert.equal(await citation.getAttribute('title'), 'تقرير موثق');
  await shot(page, 'phone-chat-sources');

  await page.locator('.chat__pill').click();
  const details = page.getByRole('complementary', { name: 'تفاصيل المحادثة' });
  await details.getByRole('tab', { name: 'المحادثات', exact: true }).click();
  await details.locator('.profile-conversations').scrollIntoViewIfNeeded();
  await shot(page, 'phone-profile-conversations');
  await details.getByRole('button', { name: 'تعديل ANU', exact: true }).click();
  const botSettings = page.getByRole('dialog', { name: 'إعدادات ANU', exact: true });
  await botSettings.getByRole('button', { name: 'تغيير المظهر', exact: true }).click();
  await shot(page, 'phone-bot-general-picker');
  await botSettings.getByRole('button', { name: 'تم', exact: true }).click();
  await botSettings.getByRole('button', { name: 'المهارات', exact: false }).click();
  await botSettings.getByRole('button', { name: 'مهارة جديدة', exact: true }).click();
  await botSettings.getByRole('textbox', { name: 'اسم المهارة' }).fill('التقرير اليومي');
  await botSettings.getByRole('textbox', { name: 'خطوات المهارة' }).fill('اجمع الأرقام ثم تحقق منها.');
  await shot(page, 'phone-bot-skill-editor');
  await botSettings.getByRole('button', { name: 'إضافة المهارة', exact: true }).click();
  await botSettings.getByText('التقرير اليومي', { exact: true }).waitFor({ state: 'visible' });
  await botSettings.getByRole('button', { name: 'الذكريات', exact: false }).click();
  await shot(page, 'phone-bot-memories-empty');
  await botSettings.getByRole('button', { name: 'إغلاق', exact: true }).click();
  await details.getByRole('button', { name: 'إغلاق التفاصيل', exact: true }).click();
  await page.getByRole('button', { name: 'العودة إلى البوتات', exact: true }).click();

  await page.getByRole('button', { name: 'الإشعارات', exact: true }).click();
  await page.getByRole('tab', { name: 'الكل', exact: true }).click();
  assert.equal(await page.locator('.task-row').filter({ hasText: 'رسالة عادية لا تظهر في الإشعارات' }).count(), 0, 'Ordinary conversation tasks stay out of notifications');
  const taskRow = page.locator('.task-row').filter({ hasText: 'تلخيص تقرير المبيعات' });
  assert.ok((await taskRow.textContent()).includes('الناتج 24 مع مصدر'));
  assert.equal((await taskRow.textContent()).includes('**'), false);
  const routineRow = page.locator('.routine-task-row').filter({ hasText: 'موجز الصباح' });
  await routineRow.getByRole('button', { name: 'إيقاف موجز الصباح مؤقتاً', exact: true }).click();
  await routineRow.getByRole('button', { name: 'استئناف موجز الصباح', exact: true }).waitFor({ state: 'visible' });
  await routineRow.getByRole('button', { name: 'استئناف موجز الصباح', exact: true }).click();
  await routineRow.getByRole('button', { name: 'إيقاف موجز الصباح مؤقتاً', exact: true }).waitFor({ state: 'visible' });
  await shot(page, 'phone-tasks-populated');
  await taskRow.locator('.task-row__main').click();
  await page.getByRole('textbox', { name: 'راسل ANU', exact: true }).waitFor({ state: 'visible' });
  await page.locator('.chat').getByText('الناتج', { exact: false }).first().waitFor({ state: 'visible' });
  assert.equal(await page.locator('.chat').getByText('المحادثة القديمة التي لا يجب فتحها', { exact: true }).count(), 0, await page.locator('.chat').innerText());
  await page.getByRole('button', { name: 'العودة إلى البوتات', exact: true }).click();

  await page.getByRole('button', { name: 'الحساب', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'الإعدادات', exact: true });
  await settings.locator('.app-settings__simple-item').filter({ hasText: 'الواجهة' }).waitFor({ state: 'visible' });
  await shot(page, 'phone-settings-menu');
  assert.equal(await settings.locator('.app-settings__simple-item').count(), 3, 'Settings menu has exactly the three requested items');
  await page.getByRole('button', { name: 'الواجهة', exact: true }).click();
  await settings.locator('.app-settings__main').waitFor({ state: 'visible' });
  await shot(page, 'phone-settings-interface');
  await settings.locator('.app-settings__section-back').click();
  await mobileSection(page, 'التطبيقات المرتبطة', 'phone-settings-apps');
  await mobileSection(page, 'الحساب', 'phone-settings-account');
  await page.keyboard.press('Shift+Tab');
  assert.equal((await page.evaluate(() => document.activeElement?.textContent))?.trim(), 'الحساب', 'settings focus does not wrap backwards');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'العودة إلى البوتات', 'settings focus does not wrap forwards');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'الحساب', 'Closing settings restores focus to its account opener');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'الحساب', exact: true }).click();
  await page.getByRole('button', { name: 'التطبيقات المرتبطة', exact: true }).click();
  await settings.locator('.app-settings__main').waitFor({ state: 'visible' });
  await settings.getByRole('button', { name: 'ربط', exact: true }).click();
  await page.locator('.apps-modal .app-row').first().waitFor({ state: 'visible' });
  assert.equal(await page.locator('.apps-modal .app-row').count(), 6, 'tools catalog lists exactly the built-in skills');
  assert.equal(await page.locator('.apps-modal .app-row__connect').count(), 0, 'no fake add-on connections');
  assert.equal(await page.locator('.apps-modal .app-row__unavailable').count(), 0, 'no unavailable add-ons are advertised');
  await shot(page, 'phone-tools-catalog');
  await page.keyboard.press('Escape');

  const touchFailures = await page.locator('.sidebar__controls button, .account__btn').evaluateAll(buttons => buttons.flatMap(button => {
    const box = button.getBoundingClientRect();
    return box.width >= 44 && box.height >= 44 ? [] : [{ name: button.getAttribute('aria-label'), width: box.width, height: box.height }];
  }));
  report.touchFailures = touchFailures;
  assert.deepEqual(touchFailures, [], `undersized touch targets: ${JSON.stringify(touchFailures)}`);

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width >= 1000 ? 900 : 844 });
    await page.waitForTimeout(200);
    const size = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth }));
    assert.ok(size.page <= size.viewport + 1, `viewport ${width}: horizontal overflow`);
    report.viewports.push(width);
    await shot(page, `responsive-${width}`);
  }
  await page.locator('.pinned__tile').click();
  await page.locator('.chat__pill').click();
  await shot(page, 'desktop-profile');
  await page.getByRole('complementary', { name: 'تفاصيل المحادثة' }).getByRole('button', { name: 'إغلاق التفاصيل', exact: true }).click();
  await page.getByRole('button', { name: 'الحساب', exact: true }).click();
  await page.getByRole('button', { name: 'الواجهة', exact: true }).click();
  await page.getByRole('radio', { name: 'داكن', exact: true }).click();
  await shot(page, 'desktop-settings-dark');
  await page.setViewportSize({ width: 720, height: 450 });
  report.zoom200 = true;
  await shot(page, 'desktop-settings-text-200');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('radio', { name: 'فاتح', exact: true }).click();
  await shot(page, 'desktop-settings-light');

  assert.deepEqual(errors, [], errors.join('\n'));
  writeFileSync(resolve(shots, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ touchFailures, screens: report.screens.length, viewports: report.viewports }, null, 2));
  console.log('ANU_PRODUCT_AUDIT_VERIFIED');
} finally {
  await browser?.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
