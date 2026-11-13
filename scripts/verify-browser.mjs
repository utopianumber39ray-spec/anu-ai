import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const baseUrl = process.env.ANU_WEB_URL ?? 'http://127.0.0.1:8085';
const apiUrl = process.env.ANU_API_URL ?? 'http://127.0.0.1:8787';
const shots = resolve('data/screenshots');
mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH || existsSync('/usr/bin/chromium') ? { executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium' } : {}),
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
const errors = [];
let expectedNetworkFailure = false;
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => {
  if (message.type() === 'error' && !expectedNetworkFailure) errors.push(message.text());
});
page.setDefaultTimeout(30_000);

function testId(id) {
  return page.locator(`[data-testid="${id}"]:not([inert] *):visible`);
}
function conversationLinks() {
  return page.locator('[data-testid^="conversation-agent-"]:not([inert] *):visible');
}
async function open(path = '/agents') {
  await page.goto(`${baseUrl}${path}`, { waitUntil: 'domcontentloaded', timeout: 75_000 });
  await page.locator(path.includes('agent=') ? '[data-testid="goal-input"]:visible' : '[data-testid="new-agent"]:visible').waitFor({ timeout: 75_000 });
  await page.waitForFunction(() => document.documentElement.dir === 'rtl' && document.documentElement.lang === 'ar');
  await page.evaluate(() => document.fonts.ready);
}
async function tab(label) {
  assert.equal(await page.getByRole('tab', { name: /^(المحادثة|المهام|الوكلاء|الإعدادات)$/ }).count(), 0, 'Bottom navigation must stay hidden');
  if (label === 'المحادثة') {
    if (!await conversationLinks().count()) await testId('all-agents').first().click();
    await testId(`conversation-agent-${(await currentAgent()).id}`).first().click();
  }
  if (label === 'الوكلاء' && !await conversationLinks().count()) await testId('all-agents').first().click();
  if (label === 'المهام' || label === 'الإعدادات') {
    if (!await testId('account-settings').count()) {
      await testId('all-agents').first().click();
      await testId('new-agent').waitFor();
    }
    await testId('account-settings').first().click();
    if (label === 'المهام') await testId('all-tasks').click();
  }
  if (label === 'المحادثة') await testId('goal-input').waitFor();
  if (label === 'الوكلاء') {
    await page.waitForURL('**/agents');
    await conversationLinks().first().waitFor();
    await testId('new-agent').click({ trial: true });
  }
  if (label === 'المهام') await testId('task-search').waitFor();
  if (label === 'الإعدادات') await testId('theme-system').waitFor();
  await page.evaluate(() => document.fonts.ready);
}
async function shot(name) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, `Horizontal overflow: ${name}`);
  await page.screenshot({ path: resolve(shots, `${name}.png`), fullPage: true });
}
async function token() {
  const value = await page.evaluate(() => localStorage.getItem('anu.session'));
  assert.ok(value);
  return value;
}
async function api(path, expectedStatus = 200) {
  const response = await fetch(`${apiUrl}${path}`, { headers: { authorization: `Bearer ${await token()}` } });
  const text = await response.text();
  assert.equal(response.status, expectedStatus, `${path}: ${text}`);
  return JSON.parse(text);
}
async function terminal(id, expected) {
  for (let count = 0; count < 100; count++) {
    const task = await api(`/v1/tasks/${id}`);
    if (task.status === expected) return task;
    if (['failed', 'cancelled'].includes(task.status) && task.status !== expected) throw new Error(JSON.stringify(task));
    await page.waitForTimeout(100);
  }
  throw new Error(`Task ${id} did not become ${expected}`);
}
async function currentAgent() {
  const bootstrap = await api('/v1/bootstrap');
  return bootstrap.agents.find(agent => agent.name === 'سديم الاختبار');
}

try {
  await open();
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
  assert.equal(await page.locator('html').getAttribute('lang'), 'ar');
  assert.match(await page.title(), /ANU/);
  assert.equal(await page.evaluate(() => document.fonts.check('16px "Anu Arabic"')), true);
  await shot('home-phone');
  await conversationLinks().first().click();
  await testId('goal-input').waitFor();
  await shot('chat-empty-phone');
  const subtitle = await page.getByText('اكتب النتيجة التي تريدها، وسأتولى العمل عليها.', { exact: true }).boundingBox();
  const firstSuggestion = await page.getByRole('button', { name: 'رتّب أولويات يومي في خطة بسيطة', exact: true }).boundingBox();
  assert.ok(subtitle && firstSuggestion && subtitle.y + subtitle.height <= firstSuggestion.y, 'Empty-state copy overlaps suggestions');

  await tab('الوكلاء');
  await shot('agents-phone');
  await testId('agent-search-toggle').click();
  await testId('agent-search').fill('اسم غير موجود إطلاقًا');
  await page.getByText('لا يوجد وكيل بهذا الاسم', { exact: true }).waitFor();
  await testId('agent-search').fill('أنو');
  assert.ok(await conversationLinks().count(), 'Agent search should find the default agent');
  await testId('agent-search').fill('');
  assert.ok(await conversationLinks().count() >= 1);
  await testId('agent-search-toggle').click();
  await testId('new-agent').click();
  await testId('agent-name').fill('سديم الاختبار');
  await testId('agent-role').fill('مساعد إنجاز يومي');
  await testId('shape-bloom').click();
  await page.getByRole('radio', { name: 'اللون #4EA8FF', exact: true }).click();
  await testId('tool-calculator').click();
  assert.equal(await testId('shape-bloom').getAttribute('aria-checked'), 'true');
  await shot('agent-create-phone');
  await testId('save-agent').click();
  await page.locator('[data-testid="goal-input"]:visible').waitFor();
  await page.getByRole('button', { name: 'تفاصيل سديم الاختبار', exact: true }).waitFor();
  const agent = await currentAgent();
  assert.ok(agent);
  assert.equal(agent.shape, 'bloom');
  assert.equal(agent.color, '#4EA8FF');
  assert.ok(agent.tools.includes('calculator'));

  await testId('current-agent').click();
  await testId('memory-input').fill('أفضل الإجابات العربية المختصرة');
  await page.getByRole('button', { name: 'أضف', exact: true }).click();
  await page.getByText('أفضل الإجابات العربية المختصرة', { exact: true }).waitFor();
  await shot('agent-memory-phone');
  await page.getByRole('button', { name: 'رجوع', exact: true }).click();
  await page.locator('[data-testid="goal-input"]:visible').fill('احسب (8 + 4) * 2');
  await page.locator('[data-testid="goal-input"]:visible').focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'submit-task');
  assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid');
  await page.locator('[data-testid="goal-input"]:visible').press('Enter');
  const inlineResult = page.locator('[data-testid^="conversation-result-"]');
  await inlineResult.waitFor({ timeout: 60_000 });
  assert.match(await inlineResult.innerText(), /24/);
  const resultTestId = await inlineResult.getAttribute('data-testid');
  const taskId = resultTestId.replace('conversation-result-', '');
  assert.equal((await api('/v1/bootstrap')).tasks.filter(task => task.agentId === agent.id).length, 1, 'Enter submitted more than one task');
  await shot('chat-result-phone');
  await open(`/?agent=${agent.id}`);
  await page.locator(`[data-testid="conversation-result-${taskId}"]`).waitFor();
  assert.match(await page.locator(`[data-testid="conversation-result-${taskId}"]`).innerText(), /24/);

  await testId(`conversation-task-${taskId}`).click();
  await testId('task-result').waitFor();
  const result = await testId('task-result').innerText();
  assert.match(result, /24/);
  assert.match(result, /أفضل الإجابات العربية المختصرة/);
  assert.match(result, /المحرك المحلي/);
  assert.doesNotMatch(result, /(^|\n)\s*#{1,3}\s+\S/, 'Raw Markdown headings are visible');
  await shot('task-result-phone');
  const downloadPromise = page.waitForEvent('download');
  await testId('download-result.md').click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), 'result.md');
  assert.match(readFileSync(await download.path(), 'utf8'), /24/);
  await testId('toggle-steps').click();
  assert.equal(await testId('toggle-steps').getAttribute('aria-expanded'), 'true');
  await testId('toggle-steps').click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await testId('task-result').waitFor();
  assert.match(await testId('task-result').innerText(), /24/);

  await open(`/?agent=${agent.id}`);
  const authToken = await token();
  const createTask = async goal => {
    const response = await fetch(`${apiUrl}/v1/tasks`, {
      method: 'POST',
      headers: { authorization: `Bearer ${authToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ agentId: agent.id, goal }),
    });
    assert.equal(response.status, 201);
    return response.json();
  };
  for (let index = 0; index < 8; index++) await createTask(`اكتب ملاحظة للاختبار ${index + 1}`);
  await testId('goal-input').fill('اكتب ملاحظة عن تنظيم أسبوعي');
  await testId('submit-task').click();
  let queued;
  for (let attempt = 0; attempt < 40 && !queued; attempt++) {
    const current = await api('/v1/bootstrap');
    queued = current.tasks.find(task => task.agentId === agent.id && task.goal === 'اكتب ملاحظة عن تنظيم أسبوعي');
    if (!queued) await page.waitForTimeout(25);
  }
  assert.ok(queued);
  const stopButton = page.locator(`[data-testid="stop-task-${queued.id}"]`);
  await stopButton.waitFor({ state: 'attached' });
  await stopButton.evaluate(element => element.scrollIntoView({ block: 'center' }));
  await stopButton.click();
  await terminal(queued.id, 'cancelled');
  const cancelledStatus = page.getByText('توقفت المهمة بناءً على طلبك.', { exact: true });
  await cancelledStatus.waitFor({ state: 'attached' });
  await cancelledStatus.evaluate(element => element.scrollIntoView({ block: 'center' }));
  const afterCancel = await api('/v1/bootstrap');
  const cancelled = afterCancel.tasks.find(task => task.id === queued.id);
  assert.equal(cancelled.status, 'cancelled');
  await shot('cancelled-phone');
  await open(`/?agent=${agent.id}`);
  const persistedCancelledStatus = page.getByText('توقفت المهمة بناءً على طلبك.', { exact: true });
  await persistedCancelledStatus.waitFor({ state: 'attached' });
  await persistedCancelledStatus.evaluate(element => element.scrollIntoView({ block: 'center' }));

  await tab('الوكلاء');
  const otherAgent = afterCancel.agents.find(item => item.id !== agent.id);
  assert.ok(otherAgent);
  await testId(`conversation-agent-${otherAgent.id}`).click();
  await page.locator('[data-testid="goal-input"]:visible').waitFor();
  assert.equal(await page.locator(`[data-testid="conversation-result-${taskId}"]`).count(), 0, 'Messages leaked between agents');
  await open(`/?agent=${agent.id}`);

  await tab('المهام');
  await testId('task-search').fill('لا توجد مهمة بهذا الاسم');
  await page.getByText('لا توجد نتائج مطابقة', { exact: true }).waitFor();
  await shot('task-search-empty-phone');
  await testId('task-search').fill('احسب');
  await testId('filter-completed').click();
  await testId(`task-${taskId}`).waitFor();
  await testId('filter-stopped').click();
  await page.getByText('لا توجد نتائج مطابقة', { exact: true }).waitFor();
  await testId('task-search').fill('');
  await testId(`task-${cancelled.id}`).waitFor();
  await testId('filter-active').click();
  assert.equal(await testId(`task-${taskId}`).count(), 0);
  await testId('filter-all').click();
  await testId(`task-${taskId}`).waitFor();

  await page.setViewportSize({ width: 320, height: 720 });
  await shot('tasks-320');
  await open(`/?agent=${agent.id}`);
  await shot('chat-320');
  await page.goto(`${baseUrl}/agent/new`, { waitUntil: 'domcontentloaded' });
  await testId('agent-name').waitFor();
  await shot('agent-create-320');
  await open(`/?agent=${agent.id}`);
  await tab('الإعدادات');
  await shot('settings-320');

  await page.setViewportSize({ width: 390, height: 844 });
  await shot('settings-phone');
  await testId('theme-dark').click();
  await shot('settings-dark-phone');
  let settings = (await api('/v1/bootstrap')).settings;
  assert.equal(settings.theme, 'dark');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await testId('theme-dark').waitFor();
  assert.equal((await api('/v1/bootstrap')).settings.theme, 'dark');
  await testId('setting-حركة أقل').click();
  await page.waitForTimeout(250);
  assert.equal((await api('/v1/bootstrap')).settings.reducedMotion, true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await testId('setting-حركة أقل').waitFor();
  assert.equal((await api('/v1/bootstrap')).settings.reducedMotion, true);
  await testId('theme-light').click();

  await page.setViewportSize({ width: 768, height: 1024 });
  await open(`/?agent=${agent.id}`);
  await shot('home-tablet');
  await tab('الوكلاء');
  await shot('agents-tablet');
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(`/?agent=${agent.id}`);
  await shot('home-desktop');
  await tab('الوكلاء');
  await shot('agents-desktop');
  await tab('المهام');
  await shot('tasks-desktop');
  await tab('الإعدادات');
  await shot('settings-desktop');
  await testId('theme-dark').click();
  await shot('settings-dark-desktop');
  await tab('المحادثة');
  await shot('chat-dark-desktop');
  await page.evaluate(() => { document.body.style.zoom = '200%'; });
  await shot('chat-zoom-200');
  await page.evaluate(() => { document.body.style.zoom = '100%'; });
  await tab('الإعدادات');
  await testId('theme-light').click();

  await page.setViewportSize({ width: 390, height: 844 });
  await testId('api-url').fill('عنوان غير صالح');
  await page.getByRole('button', { name: 'اتصل بالخادم', exact: true }).click();
  await page.getByText('أدخل عنوان HTTP أو HTTPS صالحًا دون بيانات دخول.', { exact: true }).last().waitFor();
  assert.equal(await testId('api-url').inputValue(), 'عنوان غير صالح');
  expectedNetworkFailure = true;
  await testId('api-url').fill('http://127.0.0.1:1');
  await page.getByRole('button', { name: 'اتصل بالخادم', exact: true }).click();
  await page.getByText(/لا يمكن الوصول إلى الخادم/).last().waitFor();
  expectedNetworkFailure = false;
  assert.equal(await testId('api-url').inputValue(), 'http://127.0.0.1:1');
  await open(`/?agent=${agent.id}`);
  await page.locator(`[data-testid="conversation-result-${taskId}"]`).waitFor();

  expectedNetworkFailure = true;
  await page.route('**/v1/agents/*/messages', route => route.abort());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByText(/تعذر تحميل المحادثة|لا يمكن الوصول إلى الخادم/).waitFor();
  await testId('goal-input').waitFor();
  await shot('chat-offline-phone');
  await page.unroute('**/v1/agents/*/messages');
  await page.getByRole('button', { name: 'إعادة تحميل المحادثة', exact: true }).click();
  await page.locator(`[data-testid="conversation-result-${taskId}"]`).waitFor();
  expectedNetworkFailure = false;

  await tab('الإعدادات');
  await page.getByLabel('الاسم', { exact: true }).fill('مساحة اختبار منفصلة');
  await testId('api-url').fill(apiUrl);
  await page.getByRole('button', { name: 'اتصل بالخادم', exact: true }).click();
  await page.getByText('تم الاتصال وإنشاء مساحة عمل على هذا الخادم.', { exact: true }).waitFor();
  const isolated = await api('/v1/bootstrap');
  assert.equal(isolated.user.name, 'مساحة اختبار منفصلة');
  assert.equal(isolated.agents.some(item => item.id === agent.id), false);
  await shot('settings-new-workspace-phone');

  assert.deepEqual(errors, [], errors.join('\n'));
  console.log('BROWSER_VERIFIED: creation, identity, memory, Enter, result, download, persistence, cancellation, isolation, search, filters, themes, reduced motion, keyboard, offline recovery, and server errors');
  console.log(`SCREENSHOTS: ${shots}`);
} catch (error) {
  expectedNetworkFailure = false;
  await page.screenshot({ path: resolve(shots, 'failure.png'), fullPage: true }).catch(() => {});
  console.error('BROWSER_ERRORS', errors);
  throw error;
} finally {
  await browser.close();
}
