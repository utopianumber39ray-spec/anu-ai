import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from '../apps/server/dist/index.js';

const root = resolve('apps/server/data/e2e-tests', randomUUID());
const { app } = await createApp({ dbPath: resolve(root, 'db.sqlite'), workspaceRoot: resolve(root, 'work'), sandboxMode: 'process', env: {} });
await app.listen({ host: '127.0.0.1', port: 0 });
const baseUrl = `http://127.0.0.1:${app.server.address().port}`;
const request = async (path, { token, method = 'GET', body } = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  let data = text;
  try { data = JSON.parse(text); } catch {}
  return { status: response.status, data };
};
const post = (path, token, body) => request(path, { token, method: 'POST', body });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function finished(id, token) {
  for (let count = 0; count < 200; count++) {
    const { data } = await request(`/v1/tasks/${id}`, { token });
    if (['completed', 'failed', 'cancelled'].includes(data.status)) return data;
    await wait(50);
  }
  throw new Error('Task did not reach a terminal state');
}

try {
  const health = await request('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);
  const session = await post('/v1/session', null, { name: 'اختبار ANU' });
  assert.equal(session.status, 201);
  const token = session.data.token;
  const created = await post('/v1/agents', token, {
    name: 'رفيق الاختبار', role: 'مساعد إنجاز', instructions: 'أنشئ نتيجة واضحة وملفًا قابلًا للتنزيل.',
    personality: 'هادئ', color: '#537B68', shape: 'bloom', tools: ['notes', 'planner', 'calculator', 'files'],
  });
  assert.equal(created.status, 201);
  const memory = await post(`/v1/agents/${created.data.id}/memories`, token, { content: 'أفضل النتائج العربية المختصرة' });
  assert.equal(memory.status, 201);
  const task = await post('/v1/tasks', token, { agentId: created.data.id, goal: 'احسب (8 + 4) * 2' });
  assert.equal(task.status, 201);
  const completed = await finished(task.data.id, token);
  assert.equal(completed.status, 'completed', JSON.stringify(completed));
  assert.match(completed.result, /\b24\b/, 'The arithmetic result must contain the verified value regardless of Arabic phrasing');
  assert.ok(completed.events.length >= 3);
  assert.ok(completed.events.some(event => event.title === 'يتحقق من الحساب'));
  assert.ok(completed.events.some(event => event.title === 'يرتب النتيجة'));
  assert.ok(completed.messages.length === 2);
  assert.equal(completed.artifacts.length, 0);
  const fileTask = await post('/v1/tasks', token, { agentId: created.data.id, goal: 'راجع الملف', attachments: [{ name: 'notes.md', mimeType: 'text/markdown', base64: Buffer.from('# ملاحظة\nالناتج 24').toString('base64') }] });
  assert.equal(fileTask.status, 201);
  const withFile = await finished(fileTask.data.id, token);
  assert.equal(withFile.attachments.length, 1);
  const artifact = withFile.attachments[0];
  const downloaded = await request(`/v1/tasks/${withFile.id}/artifacts/${artifact.id}/download`, { token });
  assert.equal(downloaded.status, 200);
  assert.match(downloaded.data, /24/);
  const second = await post('/v1/tasks', token, { agentId: created.data.id, goal: 'اكتب ملاحظة عن تنظيم اليوم' });
  const cancel = await post(`/v1/tasks/${second.data.id}/cancel`, token, {});
  assert.ok([200, 201].includes(cancel.status));
  assert.equal((await finished(second.data.id, token)).status, 'cancelled');
  const persisted = await request('/v1/bootstrap', { token });
  assert.equal(persisted.data.agents.find(item => item.id === created.data.id).name, 'رفيق الاختبار');
  assert.equal(persisted.data.tasks.find(item => item.id === completed.id).status, 'completed');
  console.log('ANU_E2E_VERIFIED');
} finally {
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
