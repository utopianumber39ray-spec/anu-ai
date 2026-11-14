import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from '../apps/server/dist/index.js';

const root = resolve('apps/server/data/web-api-tests', randomUUID());
const { app } = await createApp({ dbPath: resolve(root, 'db.sqlite'), workspaceRoot: resolve(root, 'work'), webRoot: resolve('apps/web/dist'), sandboxMode: 'process', env: {} });
let cookie = '';

async function call(path, { method = 'GET', body, auth = true } = {}) {
  const response = await fetch(`http://127.0.0.1:${app.server.address().port}${path}`, {
    method,
    headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(auth && cookie ? { cookie } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  let data = text;
  try { data = JSON.parse(text); } catch {}
  return { status: response.status, data, headers: response.headers };
}

async function waitForReply(botId) {
  for (let count = 0; count < 200; count++) {
    const result = await call(`/api/bots/${botId}/rows`);
    assert.equal(result.status, 200);
    const messages = result.data.rows.filter(row => row.kind === 'message');
    if (messages.some(row => row.body.role === 'assistant')) return result.data.rows;
    await new Promise(resolveWait => setTimeout(resolveWait, 50));
  }
  throw new Error('WEB_REPLY_TIMEOUT');
}

try {
  await app.listen({ host: '127.0.0.1', port: 0 });
  assert.equal((await call('/api/auth/me')).data.user, null);
  const login = await call('/api/auth/dev', { method: 'POST', body: { email: 'web@example.com', name: 'Web User' }, auth: false });
  assert.equal(login.status, 200);
  cookie = login.headers.get('set-cookie').split(';')[0];
  assert.match(login.headers.get('set-cookie'), /HttpOnly/);
  assert.equal((await call('/api/auth/me')).data.user.email, 'web@example.com');
  const roster = await call('/api/bots');
  assert.equal(roster.status, 200);
  assert.equal(roster.data.bots.length, 1);
  assert.equal(roster.data.bots[0].avatarShape, 'rounded');
  const primaryId = roster.data.bots[0].id;
  const created = await call('/api/bots', { method: 'POST', body: { name: 'Geometry Bot', description: 'Check geometric calculations', avatarShape: 'diamond', avatarColor: 'blue', mode: 'teammate' } });
  assert.equal(created.status, 201);
  assert.equal(created.data.bot.avatarShape, 'diamond');
  assert.equal(created.data.bot.avatarColor, 'blue');
  assert.equal(created.data.bot.description, 'Check geometric calculations');
  assert.equal(created.data.bot.instructions, 'Check geometric calculations');
  const botId = created.data.bot.id;
  const patched = await call(`/api/bots/${botId}`, { method: 'PATCH', body: { label: 'Research', description: 'Geometry checks', effort: 'high' } });
  assert.equal(patched.data.bot.label, 'Research');
  assert.equal(patched.data.bot.description, 'Geometry checks');
  assert.equal(patched.data.bot.effort, 'high');
  const sent = await call(`/api/bots/${botId}/messages`, { method: 'POST', body: { text: 'احسب (8 + 4) * 2' } });
  assert.equal(sent.status, 201);
  const rows = await waitForReply(botId);
  assert.ok(rows.some(row => row.kind === 'message' && row.body.role === 'assistant' && row.body.text.includes('24')));
  const tasks = await call(`/api/bots/${botId}/tasks`);
  assert.ok(tasks.data.tasks.some(task => task.state === 'done'));
  const skill = await call(`/api/bots/${botId}/skills`, { method: 'POST', body: { name: 'Short answers', description: 'Concise', body: 'Answer in one sentence.' } });
  assert.equal(skill.status, 201);
  const settings = await call(`/api/bots/${botId}/settings`);
  assert.equal(settings.data.skills.length, 1);
  assert.equal(settings.data.memory.historyChars > 0, true);
  assert.deepEqual((await call('/api/apps')).data.apps, []);
  assert.equal((await call('/api/computer')).data.computer.status, 'absent');
  const fresh = await call(`/api/bots/${botId}/fresh`, { method: 'POST', body: {} });
  assert.equal(fresh.status, 200);
  assert.deepEqual((await call(`/api/bots/${botId}/rows`)).data.rows, []);
  const home = await call('/', { auth: false });
  assert.equal(home.status, 200);
  assert.match(home.data, /<div id="root"><\/div>/);
  assert.equal((await call('/api/not-a-route')).status, 404);
  await call('/api/auth/logout', { method: 'POST', body: {} });
  assert.equal((await call('/api/auth/me')).data.user, null);
  const loginAgain = await call('/api/auth/dev', { method: 'POST', body: { email: 'web@example.com' }, auth: false });
  cookie = loginAgain.headers.get('set-cookie').split(';')[0];
  const restored = await call('/api/bots');
  assert.equal(restored.data.bots.length, 2);
  assert.ok(restored.data.bots.some(bot => bot.id === primaryId));
  console.log('ANU_WEB_API_VERIFIED');
} finally {
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
