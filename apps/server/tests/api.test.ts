import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from '../src/app.js';
import { Store } from '../src/db.js';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

test('real HTTP API persists work and isolates users', { timeout: 30_000 }, async () => {
  const root = resolve('data/api-tests', randomUUID());
  const dbPath = resolve(root, 'db.sqlite');
  const workspaceRoot = resolve(root, 'workspaces');
  const context = await createApp({ dbPath, workspaceRoot, sandboxMode: 'bubblewrap', concurrency: 1, env: {} });
  const { app, store, harness } = context;
  let baseUrl = '';
  const call = async (path: string, token = '', init: RequestInit = {}) => {
    const headers: Record<string, string> = {};
    if (init.body) headers['content-type'] = 'application/json';
    if (token) headers.authorization = `Bearer ${token}`;
    const response = await fetch(`${baseUrl}${path}`, { ...init, headers });
    const text = await response.text();
    let body: unknown = text;
    try { body = text ? JSON.parse(text) : null; } catch {}
    return { status: response.status, body: body as Record<string, any>, headers: response.headers };
  };
  const post = (path: string, token: string, body: unknown) => call(path, token, { method: 'POST', body: JSON.stringify(body) });
  const session = async (name: string) => (await post('/v1/session', '', { name })).body;
  const task = async (id: string, token: string) => {
    for (let attempt = 0; attempt < 160; attempt++) {
      const response = await call(`/v1/tasks/${id}`, token);
      if (['completed', 'failed', 'cancelled'].includes(response.body.status)) return response.body;
      await wait(50);
    }
    throw new Error('TASK_TIMEOUT');
  };

  try {
    await app.listen({ port: 0, host: '127.0.0.1' });
    const address = app.server.address();
    assert.ok(address && typeof address === 'object');
    baseUrl = `http://127.0.0.1:${address.port}`;
    const first = await session('ليان');
    const second = await session('مستخدم آخر');
    const token = first.token;
    const otherToken = second.token;
    const primary = first.bootstrap.agents[0];
    assert.equal((await call('/v1/bootstrap')).status, 401);
    assert.equal(first.bootstrap.runtime.model, 'local');

    const created = await post('/v1/agents', token, {
      name: 'سديم', role: 'مساعد إنجاز', instructions: 'أنشئ نتيجة عملية.',
      personality: 'دافئ', color: '#bc7958', shape: 'bloom',
      tools: ['notes', 'planner', 'calculator', 'files'], isPrimary: false,
    });
    assert.equal(created.status, 201);
    const agent = created.body;
    const patched = await call(`/v1/agents/${agent.id}`, token, { method: 'PATCH', body: JSON.stringify({ pinned: true, name: 'سديم المساعد' }) });
    assert.equal(patched.body.pinned, true);
    assert.equal(patched.body.name, 'سديم المساعد');
    const duplicate = await post(`/v1/agents/${agent.id}/duplicate`, token, {});
    assert.equal(duplicate.status, 200);
    assert.equal((await post(`/v1/agents/${duplicate.body.id}/archive`, token, {})).status, 200);
    assert.equal((await call(`/v1/agents/${duplicate.body.id}`, token)).status, 404);
    const invalid = await post('/v1/agents', token, { name: 'أدوات', role: 'مساعد', color: '#537b68', shape: 'orb', tools: ['shell'] });
    assert.equal(invalid.status, 400);

    const memory = await post(`/v1/agents/${agent.id}/memories`, token, { content: 'أفضل إجابات عربية مختصرة' });
    assert.equal(memory.status, 201);
    assert.equal((await call(`/v1/agents/${agent.id}/memories`, token)).body.memories.length, 1);
    const createdTask = await post('/v1/tasks', token, { agentId: agent.id, goal: 'احسب (8 + 4) * 2' });
    assert.equal(createdTask.status, 201);
    const completed = await task(createdTask.body.id, token);
    assert.equal(completed.status, 'completed', JSON.stringify(completed));
    assert.equal(completed.progress, 100);
    assert.match(completed.result, /24/);
    assert.equal(completed.result, 'الناتج **24**');
    assert.equal(completed.result.includes('المحرك المحلي'), false);
    assert.ok(completed.events.length >= 3);
    assert.equal(completed.artifacts.length, 0);
    const artifact = store.addArtifact(first.bootstrap.user.id, completed.id, 'result.md', 'text/markdown', completed.result, 'output');
    assert.equal((await call(`/v1/artifacts/${artifact.id}`, token)).body.content, completed.result);
    const download = await call(`/v1/tasks/${completed.id}/artifacts/${artifact.id}/download`, token);
    assert.equal(download.status, 200);
    assert.equal(download.body, artifact.content);
    assert.match(download.headers.get('content-disposition') ?? '', /result.md/);
    assert.equal(completed.messages.length, 2);
    const conversation = await call(`/v1/agents/${agent.id}/messages`, token);
    assert.equal(conversation.body.messages.length, 2);
    assert.deepEqual(conversation.body.messages, completed.messages);
    const settings = await call('/v1/settings', token, { method: 'PATCH', body: JSON.stringify({ theme: 'dark', reducedMotion: true }) });
    assert.equal(settings.body.theme, 'dark');
    assert.equal((await call('/v1/bootstrap', token)).body.settings.reducedMotion, true);
    assert.equal((await call(`/v1/agents/${agent.id}/memories/${memory.body.id}`, token, { method: 'DELETE' })).status, 200);
    assert.equal((await call(`/v1/agents/${agent.id}/memories`, token)).body.memories.length, 0);

    assert.equal((await call(`/v1/agents/${agent.id}`, otherToken)).status, 404);
    assert.equal((await call(`/v1/tasks/${completed.id}`, otherToken)).status, 404);
    assert.equal((await call(`/v1/agents/${agent.id}/memories`, otherToken)).status, 404);
    assert.equal((await call(`/v1/tasks/${completed.id}/artifacts/${artifact.id}/download`, otherToken)).status, 404);
    assert.equal((await post('/v1/tasks', otherToken, { agentId: agent.id, goal: 'غير مسموح' })).status, 404);
    assert.equal((await call('/v1/agents', otherToken)).body.agents.length, 1);

    const binary = Buffer.from([137, 80, 78, 71, 0, 1, 2, 3]).toString('base64');
    const withFiles = await post('/v1/tasks', token, { agentId: agent.id, goal: '', attachments: [
      { name: 'notes.md', mimeType: 'text/markdown', base64: Buffer.from('# ملاحظة\nنص تجريبي').toString('base64') },
      { name: 'pixel.png', mimeType: 'image/png', base64: binary },
    ] });
    assert.equal(withFiles.status, 201);
    const fileTask = await task(withFiles.body.id, token);
    assert.equal(fileTask.messages[0].content, '');
    assert.equal(fileTask.attachments.length, 2);
    assert.equal(fileTask.artifacts.length, 0);
    assert.equal(fileTask.attachments[1].size, 8);
    const inputDownload = await call(`/v1/tasks/${fileTask.id}/artifacts/${fileTask.attachments[1].id}/download`, token);
    assert.equal(inputDownload.status, 200);
    const binaryResponse = await fetch(`${baseUrl}/v1/tasks/${fileTask.id}/artifacts/${fileTask.attachments[1].id}/download`, { headers: { authorization: `Bearer ${token}` } });
    assert.equal(Buffer.from(await binaryResponse.arrayBuffer()).toString('base64'), binary);
    assert.equal((await call(`/v1/artifacts/${fileTask.attachments[0].id}`, otherToken)).status, 404);
    assert.equal((await call(`/v1/tasks/${fileTask.id}`, otherToken)).status, 404);
    assert.equal((await post('/v1/tasks', token, { agentId: agent.id, goal: '', attachments: [] })).status, 400);
    assert.equal((await post('/v1/tasks', token, { agentId: agent.id, goal: 'مرفق', attachments: [{ name: '../escape.md', mimeType: 'text/markdown', base64: 'YQ==' }] })).status, 400);
    assert.equal((await post('/v1/tasks', token, { agentId: agent.id, goal: 'مرفق', attachments: [{ name: 'bad.png', mimeType: 'image/png', base64: 'not base64!' }] })).status, 400);
    assert.equal((await post('/v1/tasks', token, { agentId: agent.id, goal: 'مرفق', attachments: [{ name: 'large.bin', mimeType: 'application/octet-stream', base64: Buffer.alloc(10 * 1024 * 1024 + 1).toString('base64') }] })).status, 400);

    const running = await post('/v1/tasks', token, { agentId: agent.id, goal: 'اكتب ملاحظة' });
    const stopped = await post(`/v1/tasks/${running.body.id}/cancel`, token, {});
    assert.ok(['running', 'cancelled'].includes(stopped.body.status));
    assert.equal((await task(running.body.id, token)).status, 'cancelled');
    const firstQueued = await post('/v1/tasks', token, { agentId: agent.id, goal: 'احسب 2 + 2' });
    const secondQueued = await post('/v1/tasks', token, { agentId: agent.id, goal: 'احسب 3 + 3' });
    assert.equal((await post(`/v1/tasks/${secondQueued.body.id}/cancel`, token, {})).body.status, 'cancelled');
    assert.equal((await task(firstQueued.body.id, token)).status, 'completed');
    const afterQueueCancel = await call(`/v1/agents/${agent.id}/messages`, token);
    assert.ok(afterQueueCancel.body.messages.some((message: { taskId: string; role: string }) => message.taskId === secondQueued.body.id && message.role === 'agent'));

    const persisted = new Store(dbPath);
    assert.equal(persisted.task(first.bootstrap.user.id, completed.id)?.status, 'completed');
    assert.equal(persisted.settings(first.bootstrap.user.id).theme, 'dark');
    persisted.close();
    const interrupted = store.createTask(first.bootstrap.user.id, agent.id, 'اختبار الاستعادة');
    harness.recover();
    assert.equal(store.task(first.bootstrap.user.id, interrupted.id)?.status, 'failed');
    console.log('API_VERIFIED');
  } finally {
    await app.close();
    rmSync(root, { recursive: true, force: true });
  }
});
