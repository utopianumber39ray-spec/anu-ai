import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const base = (process.env.ANU_LIVE_BASE_URL ?? 'http://127.0.0.1:8787').replace(/\/$/, '');
const scenario = process.env.ANU_LIVE_SCENARIO ?? 'daily';
const marker = randomUUID().slice(0, 8);
let cookie = '';

async function request(path, { method = 'GET', data, raw = false } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(data === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  if (path === '/api/auth/dev') {
    cookie = String(response.headers.get('set-cookie') ?? '').split(';')[0];
    assert.ok(cookie.startsWith('anu_session='), 'Sign-in must create a session');
  }
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${(await response.text()).slice(0, 500)}`);
  if (raw) return Buffer.from(await response.arrayBuffer());
  return response.status === 204 ? null : response.json();
}

async function waitTask(title) {
  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) {
    const { tasks } = await request('/api/tasks');
    const task = tasks.find(item => item.title === title);
    if (task?.state === 'done') {
      assert.ok(!/تعذر|فشل|لم يكتمل/.test(task.note ?? ''), `${title}: ${task.note}`);
      return task;
    }
    if (task?.state === 'needs_input') throw new Error(`${title}: ${task.note}`);
    await new Promise(resolveWait => setTimeout(resolveWait, 1000));
  }
  throw new Error(`${title}: task timed out`);
}

async function send(botId, text, attachments = []) {
  await request(`/api/bots/${botId}/messages`, { method: 'POST', data: { text, attachments } });
  const task = await waitTask(text.trim().replace(/\s+/g, ' ').slice(0, 72));
  console.log(`LIVE_TASK_OK ${task.title}`);
  return task;
}

async function assistantFiles(botId) {
  const { rows } = await request(`/api/bots/${botId}/rows`);
  return rows.filter(row => row.body.type === 'message' && row.body.role === 'assistant')
    .flatMap(row => row.body.attachments ?? []);
}

const email = `live-${scenario}-${marker}@example.com`;
await request('/api/auth/dev', { method: 'POST', data: { email, name: 'اختبار الوكيل الحقيقي' } });
const { bots } = await request('/api/bots');
const bot = bots.find(item => item.isPrimary) ?? bots[0];
assert.ok(bot, 'The live app must provide its default bot');

const calculation = `احسب بدقة (18 + 6) * 2 - 9 ثم أعطني الناتج فقط. اختبار ${marker}`;
await send(bot.id, calculation);
const calculationRows = await request(`/api/bots/${bot.id}/rows`);
assert.ok(calculationRows.rows.some(row => row.body.type === 'message' && row.body.role === 'assistant' && row.body.text.includes('39')), 'The model must calculate 39');

if (scenario === 'daily') {
  const filename = `daily-plan-${marker}.md`;
  await send(bot.id, `أنشئ ملف Markdown اسمه ${filename} يتضمن خطة يوم عمل واقعية من أربع مهام، وضع داخله الرمز ${marker}، ثم أرفقه في ردك.`);
  const files = await assistantFiles(bot.id);
  const plan = files.find(file => file.name === filename);
  assert.ok(plan, 'The assistant response must include the Markdown file it created');
  const downloadedPlan = await request(`/api/artifacts/${plan.id}/download`, { raw: true });
  assert.ok(downloadedPlan.toString('utf8').includes(marker), 'The downloaded plan must contain the requested content');

  const routineName = `تذكير ${marker}`;
  await send(bot.id, `أنشئ مهمة مجدولة لمرة واحدة بعد 60 دقيقة باسم ${routineName} لتذكيري بمراجعة خطة اليوم. لا تنفذها الآن.`);
  const { routines } = await request('/api/routines');
  const routine = routines.find(item => item.name === routineName && item.schedule === 'once');
  assert.ok(routine, 'The schedule_task tool must create a real one-time routine');
  assert.ok(routine.nextRunAt > Date.now() + 50 * 60_000, 'The routine must be scheduled about one hour ahead');
  await request(`/api/routines/${routine.id}`, { method: 'DELETE' });

  const png = readFileSync(resolve('apps/web/fixtures/preview.png'));
  const mp4 = readFileSync(resolve('apps/web/fixtures/preview.mp4'));
  await send(bot.id, `أعد إرسال الصورة preview.png والفيديو preview.mp4 المرفقين إليّ كما هما، دون إنشاء بدائل. اختبار ${marker}`, [
    { name: 'preview.png', mimeType: 'image/png', base64: png.toString('base64') },
    { name: 'preview.mp4', mimeType: 'video/mp4', base64: mp4.toString('base64') },
  ]);
  const mediaFiles = await assistantFiles(bot.id);
  for (const [name, mimeType, expected] of [['preview.png', 'image/png', png], ['preview.mp4', 'video/mp4', mp4]]) {
    const media = mediaFiles.find(file => file.name === name && file.mimeType === mimeType);
    assert.ok(media, `The assistant must return ${name}`);
    const downloaded = await request(`/api/artifacts/${media.id}/download`, { raw: true });
    assert.deepEqual(downloaded, expected, `${name} must be returned byte-for-byte`);
  }
}

console.log(`ANU_LIVE_${scenario.toUpperCase()}_VERIFIED ${base}`);
