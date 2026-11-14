import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const baseUrl = process.env.ANU_WEB_URL ?? 'http://127.0.0.1:8085';
const apiUrl = process.env.ANU_API_URL ?? 'http://127.0.0.1:8787';
const shots = resolve('data/screenshots');
const fixtures = resolve('data/browser-fixtures');
mkdirSync(shots, { recursive: true });
mkdirSync(fixtures, { recursive: true });
const markdown = '# ملاحظة أسبوعية\n\n- مراجعة الأهداف\n- **الناتج 24**\n';
writeFileSync(resolve(fixtures, 'notes.md'), markdown);
writeFileSync(resolve(fixtures, 'table.csv'), 'name,note\n"أنو","قال ""مرحبًا"""\nسديم,24\n');
writeFileSync(resolve(fixtures, 'data.json'), JSON.stringify({ ready: true, result: 24 }, null, 2));
writeFileSync(resolve(fixtures, 'pixel.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'));
const pdfObjects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 180] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  '<< /Length 51 >>\nstream\nBT /F1 24 Tf 48 100 Td (ANU PDF - result 24) Tj ET\nendstream',
];
let pdf = '%PDF-1.4\n';
const offsets = [0];
for (const [index, object] of pdfObjects.entries()) { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; }
const xref = pdf.length;
pdf += `xref\n0 ${pdfObjects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${pdfObjects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
writeFileSync(resolve(fixtures, 'sample.pdf'), pdf);

const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH || existsSync('/usr/bin/chromium') ? { executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium' } : {}),
  headless: true, args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
const errors = [];
let expectedNetworkFailure = false;
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error' && !expectedNetworkFailure) errors.push(message.text()); });
page.setDefaultTimeout(30_000);

function testId(id) { return page.locator(`[data-testid="${id}"]:not([inert] *):visible`); }
function conversationLinks() { return page.locator('[data-testid^="conversation-agent-"]:not([inert] *):visible'); }
async function open(path = '/agents') {
  await page.goto(`${baseUrl}${path}`, { waitUntil: 'domcontentloaded', timeout: 75_000 });
  await page.locator(path.includes('agent=') ? '[data-testid="goal-input"]:visible' : '[data-testid="new-agent"]:visible').waitFor({ timeout: 75_000 });
  await page.evaluate(() => document.fonts.ready);
}
async function shot(name) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, `Horizontal overflow: ${name}`);
  await page.screenshot({ path: resolve(shots, `${name}.png`), fullPage: true });
}
async function token() {
  const value = await page.evaluate(() => localStorage.getItem('anu.session'));
  assert.ok(value); return value;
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
async function currentAgent() { return (await api('/v1/bootstrap')).agents.find(agent => agent.name === 'سديم الاختبار'); }
async function tab(label) {
  assert.equal(await page.getByRole('tab', { name: /^(المحادثة|المهام|الوكلاء|الإعدادات)$/ }).count(), 0, 'Bottom navigation must stay hidden');
  if (label === 'المحادثة') {
    if (!await conversationLinks().count()) await testId('all-agents').first().click();
    await testId(`conversation-agent-${(await currentAgent()).id}`).first().click();
  }
  if (label === 'الوكلاء' && !await conversationLinks().count()) await testId('all-agents').first().click();
  if (label === 'المهام' || label === 'الإعدادات') {
    if (!await testId('account-settings').count()) { await testId('all-agents').first().click(); await testId('new-agent').waitFor(); }
    await testId('account-settings').first().click();
    if (label === 'المهام') await testId('all-tasks').click();
  }
  if (label === 'المحادثة') await testId('goal-input').waitFor();
  if (label === 'الوكلاء') { await page.waitForURL('**/agents'); await conversationLinks().first().waitFor(); }
  if (label === 'المهام') await testId('task-search').waitFor();
  if (label === 'الإعدادات') await testId('theme-system').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

try {
  await open();
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
  assert.equal(await page.locator('html').getAttribute('lang'), 'ar');
  assert.equal(await page.evaluate(() => document.fonts.check('16px "Anu Arabic"')), true);
  await shot('home-phone');
  await conversationLinks().first().click();
  await testId('goal-input').waitFor();
  await shot('chat-empty-phone');

  await testId('all-agents').click();
  await testId('agent-search-toggle').click();
  await testId('agent-search').fill('اسم غير موجود إطلاقًا');
  await page.getByText('لا يوجد وكيل بهذا الاسم', { exact: true }).waitFor();
  await testId('agent-search').fill(''); await testId('agent-search-toggle').click();
  await testId('new-agent').click();
  await testId('agent-name').fill('سديم الاختبار'); await testId('agent-role').fill('مساعد إنجاز يومي');
  await testId('shape-bloom').click();
  await page.getByRole('radio', { name: 'اللون #4EA8FF', exact: true }).click();
  assert.equal(await testId('tool-calculator').count(), 0, 'Creation must not expose tool configuration');
  await shot('agent-create-phone'); await testId('save-agent').click();
  await testId('goal-input').waitFor();
  const agent = await currentAgent(); assert.ok(agent);
  assert.equal(agent.shape, 'bloom'); assert.equal(agent.color, '#4EA8FF');
  assert.deepEqual(agent.tools.sort(), ['calculator', 'files', 'notes', 'planner', 'web']);

  await testId('current-agent').click(); await testId('memory-input').fill('أفضل الإجابات العربية المختصرة');
  await page.getByRole('button', { name: 'أضف', exact: true }).click();
  await page.getByText('أفضل الإجابات العربية المختصرة', { exact: true }).waitFor();
  await shot('agent-memory-phone'); await page.getByRole('button', { name: 'رجوع', exact: true }).click();
  await testId('goal-input').fill('احسب (8 + 4) * 2');
  const inputBox = await testId('goal-input').boundingBox(); const sendBox = await testId('submit-task').boundingBox(); const attachBox = await testId('attach-files').boundingBox();
  assert.ok(inputBox && sendBox && attachBox && inputBox.width > 200 && sendBox.x >= inputBox.x + inputBox.width && attachBox.x + attachBox.width <= inputBox.x, `Composer order or width is wrong: ${JSON.stringify({ inputBox, sendBox, attachBox })}`);
  await testId('goal-input').focus(); await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'submit-task');
  assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'attach-files');
  await testId('goal-input').press('Enter');
  const inlineResult = page.locator('[data-testid^="conversation-result-"]'); await inlineResult.waitFor({ timeout: 60_000 });
  assert.equal(await inlineResult.innerText(), 'الناتج 24');
  assert.equal(await page.getByText(/^(اكتملت|تفاصيل التنفيذ|\d+٪)$/).count(), 0, 'Execution jargon leaked into chat');
  const taskId = (await inlineResult.getAttribute('data-testid')).replace('conversation-result-', '');
  const userBubble = await testId(`user-bubble-${taskId}`).boundingBox(); const agentBubble = await testId(`agent-bubble-${taskId}`).boundingBox();
  assert.ok(userBubble && agentBubble && userBubble.x > agentBubble.x, `iMessage sides are wrong: ${JSON.stringify({ userBubble, agentBubble })}`);
  const outgoing = testId(`user-bubble-${taskId}`);
  assert.equal(await outgoing.locator('svg').count(), 0, 'User bubbles must not have decorative tails');
  assert.equal(await outgoing.evaluate(element => getComputedStyle(element).borderRadius), '16px');
  assert.match(await outgoing.locator('div').first().evaluate(element => getComputedStyle(element).fontFamily), /Anu Arabic/);
  assert.equal(await outgoing.locator('div').first().evaluate(element => getComputedStyle(element).lineHeight), '24px');
  assert.equal(await testId(`agent-bubble-${taskId}`).evaluate(element => getComputedStyle(element).maxWidth), '100%', 'Incoming width must be constrained once by its row, not nested percentages');
  assert.equal(await page.locator(`[data-testid="conversation-result-${taskId}"]:visible`).count(), 1, 'A task must have exactly one visible result');
  assert.equal((await api('/v1/bootstrap')).tasks.filter(task => task.agentId === agent.id).length, 1);
  assert.equal((await api(`/v1/tasks/${taskId}`)).artifacts.length, 0, 'Calculation manufactured an unnecessary file');
  await shot('chat-result-phone'); await open(`/?agent=${agent.id}`);
  await page.locator(`[data-testid="conversation-result-${taskId}"]`).waitFor();
  await shot('chat-result-reloaded-phone');

  await page.goto(`${baseUrl}/task/${taskId}`, { waitUntil: 'domcontentloaded' }); await testId('task-result').waitFor();
  assert.equal(await testId('task-result').innerText(), 'الناتج 24'); await shot('task-result-phone');
  await testId('toggle-steps').click(); assert.equal(await testId('toggle-steps').getAttribute('aria-expanded'), 'true'); await testId('toggle-steps').click();
  await page.reload({ waitUntil: 'domcontentloaded' }); await testId('task-result').waitFor();

  await open(`/?agent=${agent.id}`);
  const chooserPromise = page.waitForEvent('filechooser');
  await testId('attach-files').click();
  const chooser = await chooserPromise;
  await chooser.setFiles(['notes.md', 'table.csv', 'data.json', 'pixel.png', 'sample.pdf'].map(name => resolve(fixtures, name)));
  await page.getByRole('button', { name: 'إزالة notes.md', exact: true }).waitFor();
  await testId('submit-task').click();
  await page.locator('[data-testid^="open-artifact-"]').first().waitFor();
  const authToken = await token();
  const latest = (await api('/v1/bootstrap')).tasks.find(task => task.agentId === agent.id && task.title === 'مرفقات للمراجعة');
  assert.ok(latest); const fileTask = await terminal(latest.id, 'completed');
  assert.equal(fileTask.attachments.length, 5); assert.equal(fileTask.artifacts.length, 0);
  await shot('chat-files-phone');
  for (const file of fileTask.attachments) {
    await testId(`open-artifact-${file.id}`).click();
    const extension = file.name.split('.').pop();
    await testId(extension === 'md' ? 'markdown-preview' : extension === 'csv' ? 'csv-preview' : extension === 'json' ? 'json-preview' : extension === 'png' ? 'image-preview' : 'pdf-preview').waitFor();
    if (extension === 'pdf') await page.waitForTimeout(2000);
    await shot(`preview-${extension}-phone`);
    if (extension === 'md') {
      assert.match(await testId('markdown-preview').innerText(), /الناتج 24/);
      const downloadPromise = page.waitForEvent('download'); await testId('download-artifact').click();
      const download = await downloadPromise; assert.equal(download.suggestedFilename(), 'notes.md'); assert.equal(readFileSync(await download.path(), 'utf8'), markdown);
    }
    if (extension === 'csv') assert.match(await testId('csv-preview').innerText(), /قال "مرحبًا"/);
    if (extension === 'json') assert.match(await testId('json-preview').innerText(), /"result": 24/);
    await page.goto(`${baseUrl}/?agent=${agent.id}`, { waitUntil: 'domcontentloaded' }); await testId('goal-input').waitFor();
    await page.locator(`[data-testid="open-artifact-${file.id}"]`).waitFor();
  }
  await page.reload({ waitUntil: 'domcontentloaded' }); await testId(`open-artifact-${fileTask.attachments[0].id}`).waitFor();

  const createTask = async goal => {
    const response = await fetch(`${apiUrl}/v1/tasks`, { method: 'POST', headers: { authorization: `Bearer ${authToken}`, 'content-type': 'application/json' }, body: JSON.stringify({ agentId: agent.id, goal }) });
    assert.equal(response.status, 201); return response.json();
  };
  await Promise.all(Array.from({ length: 32 }, (_, index) => createTask(`اكتب ملاحظة للاختبار ${index + 1}`)));
  const queued = await createTask('أوقف هذا الطلب قبل تنفيذه');
  assert.equal((await api(`/v1/tasks/${queued.id}`)).status, 'queued', 'Cancellation must target real queued work');
  await page.goto(`${baseUrl}/task/${queued.id}`, { waitUntil: 'domcontentloaded' });
  await testId('stop-task').waitFor(); await shot('task-queued-phone');
  const cancelResponse = page.waitForResponse(response => response.url() === `${apiUrl}/v1/tasks/${queued.id}/cancel` && response.request().method() === 'POST');
  await testId('stop-task').click();
  assert.equal((await cancelResponse).status(), 200);
  await terminal(queued.id, 'cancelled');
  await page.reload({ waitUntil: 'domcontentloaded' }); await page.getByText('توقفت المهمة', { exact: true }).waitFor();

  await Promise.all(Array.from({ length: 64 }, (_, index) => createTask(`اكتب ملاحظة لمؤشر العمل ${index + 1}`)));
  const active = await createTask('أبقِ مؤشر العمل ظاهرًا للاختبار');
  assert.equal((await api(`/v1/tasks/${active.id}`)).status, 'queued', 'Working-indicator test needs real queued work');
  await open(`/?agent=${agent.id}`);
  await testId('conversation-activity').waitFor();
  assert.equal(await testId('conversation-activity').count(), 1, 'Concurrent tasks must share one working indicator');
  assert.match(await testId('conversation-activity').innerText(), new RegExp(`^${agent.name} يعمل…`), 'The agent working message must not repeat');
  assert.ok((await testId('conversation-activity-detail').innerText()).length > 12, 'Activity must explain the current work in natural language');
  assert.match(await testId('conversation-activity-detail').innerText(), /^(طلبك في قائمة العمل|أقرأ طلبك|أجهز مساحة العمل|أصيغ الإجابة|أتحقق من الحساب|أبحث عن المعلومات|أراجع الملف|أجهز الملف|أراجع المرفقات|أرتب النتيجة)/, 'Activity description must come from the task’s real current state');
  await shot('chat-active-phone');
  const stopActive = await fetch(`${apiUrl}/v1/tasks/${active.id}/cancel`, { method: 'POST', headers: { authorization: `Bearer ${authToken}` } });
  assert.equal(stopActive.status, 200); await terminal(active.id, 'cancelled');

  await page.goto(`${baseUrl}/agents`, { waitUntil: 'domcontentloaded' }); await testId('new-agent').waitFor();
  await tab('المهام'); await testId('task-search').fill('لا توجد مهمة بهذا الاسم');
  await page.getByText('لا توجد نتائج مطابقة', { exact: true }).waitFor(); await shot('task-search-empty-phone');
  await testId('task-search').fill('احسب'); await testId('filter-completed').click(); await testId(`task-${taskId}`).waitFor();
  await testId('filter-stopped').click(); await page.getByText('لا توجد نتائج مطابقة', { exact: true }).waitFor();
  await testId('task-search').fill(''); await testId(`task-${queued.id}`).waitFor(); await testId('filter-active').click();
  assert.equal(await testId(`task-${taskId}`).count(), 0); await testId('filter-all').click();

  await page.setViewportSize({ width: 320, height: 720 }); await shot('tasks-320'); await open(`/?agent=${agent.id}`); await shot('chat-320');
  await page.goto(`${baseUrl}/agent/new`, { waitUntil: 'domcontentloaded' }); await testId('agent-name').waitFor(); await shot('agent-create-320');
  await open(`/?agent=${agent.id}`); await tab('الإعدادات'); await shot('settings-320');
  await page.setViewportSize({ width: 390, height: 844 }); await shot('settings-phone'); await testId('theme-dark').click(); await shot('settings-dark-phone');
  assert.equal((await api('/v1/bootstrap')).settings.theme, 'dark');
  await page.reload({ waitUntil: 'domcontentloaded' }); await testId('theme-dark').waitFor();
  await testId('setting-حركة أقل').click(); assert.equal((await api('/v1/bootstrap')).settings.reducedMotion, true);
  await page.reload({ waitUntil: 'domcontentloaded' }); await testId('setting-حركة أقل').waitFor(); await testId('theme-light').click();

  await page.setViewportSize({ width: 768, height: 1024 }); await open(`/?agent=${agent.id}`); await shot('home-tablet');
  await testId('all-agents').click(); await shot('agents-tablet');
  await page.setViewportSize({ width: 1440, height: 900 }); await open(`/?agent=${agent.id}`); await shot('home-desktop');
  const desktopInput = await testId('goal-input').boundingBox();
  assert.ok(desktopInput && desktopInput.width >= 840, `Desktop composer should use the available reading column: ${JSON.stringify(desktopInput)}`);
  await testId('all-agents').click(); await shot('agents-desktop'); await tab('المهام'); await shot('tasks-desktop'); await tab('الإعدادات'); await shot('settings-desktop');
  await testId('theme-dark').click(); await shot('settings-dark-desktop'); await tab('المحادثة'); await shot('chat-dark-desktop');
  await page.evaluate(() => { document.body.style.zoom = '200%'; }); await shot('chat-zoom-200'); await page.evaluate(() => { document.body.style.zoom = '100%'; });
  await tab('الإعدادات'); await testId('theme-light').click();

  await page.setViewportSize({ width: 390, height: 844 }); await testId('api-url').fill('عنوان غير صالح');
  await page.getByRole('button', { name: 'اتصل بالخادم', exact: true }).click();
  await page.getByText('أدخل عنوان HTTP أو HTTPS صالحًا دون بيانات دخول.', { exact: true }).last().waitFor();
  assert.equal(await testId('api-url').inputValue(), 'عنوان غير صالح');
  expectedNetworkFailure = true; await testId('api-url').fill('http://127.0.0.1:1'); await page.getByRole('button', { name: 'اتصل بالخادم', exact: true }).click();
  await page.getByText(/لا يمكن الوصول إلى الخادم/).last().waitFor(); expectedNetworkFailure = false;
  await open(`/?agent=${agent.id}`); await page.locator(`[data-testid="conversation-result-${taskId}"]`).waitFor();
  expectedNetworkFailure = true; await page.route('**/v1/agents/*/messages', route => route.abort()); await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByText(/تعذر تحميل المحادثة|لا يمكن الوصول إلى الخادم/).waitFor(); await testId('goal-input').waitFor(); await shot('chat-offline-phone');
  await page.unroute('**/v1/agents/*/messages'); await page.getByRole('button', { name: 'إعادة تحميل المحادثة', exact: true }).click();
  await page.locator(`[data-testid="conversation-result-${taskId}"]`).waitFor(); expectedNetworkFailure = false;

  await tab('الإعدادات'); await page.getByLabel('الاسم', { exact: true }).fill('مساحة اختبار منفصلة'); await testId('api-url').fill(apiUrl);
  await page.getByRole('button', { name: 'اتصل بالخادم', exact: true }).click();
  await page.getByText('تم الاتصال وإنشاء مساحة عمل على هذا الخادم.', { exact: true }).waitFor();
  assert.equal((await api('/v1/bootstrap')).agents.some(item => item.id === agent.id), false); await shot('settings-new-workspace-phone');
  assert.deepEqual(errors, [], errors.join('\n'));
  console.log('BROWSER_VERIFIED: natural chat, agent defaults, attachments, MD/CSV/JSON/PNG/PDF previews, real binary download, persistence, cancellation, isolation, responsive themes, keyboard, and offline recovery');
  console.log(`SCREENSHOTS: ${shots}`);
} catch (error) {
  expectedNetworkFailure = false;
  await page.screenshot({ path: resolve(shots, 'failure.png'), fullPage: true }).catch(() => {});
  console.error('BROWSER_ERRORS', errors); throw error;
} finally {
  await browser.close(); rmSync(fixtures, { recursive: true, force: true });
}
