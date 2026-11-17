import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { tsImport } from 'tsx/esm/api';
const { createApp } = await tsImport<typeof import('../src/app')>('../src/app.ts', import.meta.url);
const { Store } = await tsImport<typeof import('../src/db')>('../src/db.ts', import.meta.url);
const { RoutineScheduler, createRoutine } = await tsImport<typeof import('../src/routines')>('../src/routines.ts', import.meta.url);
const { extractLearnedMemories } = await tsImport<typeof import('../src/memory')>('../src/memory.ts', import.meta.url);
const { HostServices } = await tsImport<typeof import('../src/host')>('../src/host.ts', import.meta.url);

type Call = (path: string, options?: { method?: string; body?: unknown; token?: string }) => Promise<{ status: number; body: any; headers: Headers }>;
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function helper(baseUrl: string): Call {
  return async (path, options = {}) => {
    const response = await fetch(`${baseUrl}${path}`, { method: options.method ?? 'GET', headers: { ...(options.token ? { authorization: `Bearer ${options.token}` } : {}), ...(options.body !== undefined ? { 'content-type': 'application/json' } : {}) }, ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}) });
    const text = await response.text();
    let body: unknown = text;
    try { body = text ? JSON.parse(text) : null; } catch {}
    return { status: response.status, body, headers: response.headers };
  };
}

async function session(call: Call, name = 'مستخدم الاختبار') {
  const result = await call('/v1/session', { method: 'POST', body: { name } });
  assert.equal(result.status, 201);
  return result.body;
}

async function terminal(call: Call, id: string, token: string) {
  for (let count = 0; count < 200; count++) {
    const result = await call(`/v1/tasks/${id}`, { token });
    if (['completed', 'failed', 'cancelled'].includes(result.body.status)) return result.body;
    await wait(40);
  }
  throw new Error('TASK_TIMEOUT');
}

test('conversations isolate messages, export real files, and reject cross-user access', { timeout: 30_000 }, async () => {
  const root = resolve('data/personal-tests', randomUUID());
  const context = await createApp({ dbPath: resolve(root, 'db.sqlite'), workspaceRoot: resolve(root, 'work'), sandboxMode: 'bubblewrap', env: {} });
  const { app } = context;
  try {
    await app.listen({ host: '127.0.0.1', port: 0 });
    const address = app.server.address();
    assert.ok(address && typeof address === 'object');
    const call = helper(`http://127.0.0.1:${address.port}`);
    const first = await session(call);
    const second = await session(call, 'مستخدم آخر');
    const token = first.token;
    const agent = first.bootstrap.agents[0];
    const other = await call(`/v1/agents/${agent.id}/conversations`, { token: second.token });
    assert.equal(other.status, 404);
    const created = await call(`/v1/agents/${agent.id}/conversations`, { token, method: 'POST', body: { title: 'مشروعي الشخصي' } });
    assert.equal(created.status, 201);
    const renamed = await call(`/v1/conversations/${created.body.id}`, { token, method: 'PATCH', body: { title: 'خطة الأسبوع' } });
    assert.equal(renamed.body.title, 'خطة الأسبوع');
    assert.equal((await call(`/v1/conversations/${created.body.id}`, { token: second.token })).status, 404);
    assert.equal((await call(`/v1/conversations/${created.body.id}`, { token, method: 'PATCH', body: { title: '' } })).status, 400);
    const task = await call('/v1/tasks', { token, method: 'POST', body: { agentId: agent.id, conversationId: created.body.id, goal: 'احسب (8 + 4) * 2' } });
    assert.equal(task.status, 201);
    assert.equal((await terminal(call, task.body.id, token)).result, 'الناتج **24**');
    const allConversations = await call(`/v1/agents/${agent.id}/conversations`, { token });
    const original = allConversations.body.conversations.find((item: { id: string }) => item.id !== created.body.id);
    const defaultMessages = await call(`/v1/agents/${agent.id}/messages?conversationId=${original.id}`, { token });
    const threadMessages = await call(`/v1/agents/${agent.id}/messages?conversationId=${created.body.id}`, { token });
    assert.equal(defaultMessages.body.messages.length, 0);
    assert.equal(threadMessages.body.messages.length, 2);
    assert.equal((await call(`/v1/agents/${agent.id}/messages?conversationId=${created.body.id}`, { token: second.token })).status, 404);
    const mismatched = await call('/v1/tasks', { token, method: 'POST', body: { agentId: second.bootstrap.agents[0].id, conversationId: created.body.id, goal: 'اختبار' } });
    assert.equal(mismatched.status, 404);
    for (const format of ['markdown', 'text']) {
      const exported = await call(`/v1/conversations/${created.body.id}/export?format=${format}`, { token });
      assert.equal(exported.status, 200);
      assert.match(exported.body, /خطة الأسبوع/);
      assert.match(exported.body, /24/);
      assert.match(exported.headers.get('content-type') ?? '', new RegExp(format === 'markdown' ? 'text/markdown' : 'text/plain'));
      assert.match(exported.headers.get('content-disposition') ?? '', /export/);
      assert.equal((await call(`/v1/conversations/${created.body.id}/export`, { token: second.token })).status, 404);
    }
    const search = await call('/v1/search?q=الأسبوع', { token });
    assert.equal(search.body.conversations[0].id, created.body.id);
    assert.equal(search.body.messages.length, 0);
    const messageSearch = await call(`/v1/search?q=${encodeURIComponent('8 + 4')}`, { token });
    assert.equal(messageSearch.body.messages.length, 1);
    const archived = await call(`/v1/conversations/${created.body.id}`, { token, method: 'PATCH', body: { archived: true } });
    assert.equal(archived.body.archived, true);
    assert.equal((await call(`/v1/agents/${agent.id}/conversations`, { token })).body.conversations.some((item: { id: string }) => item.id === created.body.id), false);
  } finally { await app.close(); rmSync(root, { recursive: true, force: true }); }
});

test('configured model receives skills, memories, and scoped history; learned memories disclose their source', { timeout: 30_000 }, async () => {
  const prompts: any[] = [];
  const model = createServer((request, response) => {
    let body = '';
    request.on('data', chunk => { body += chunk; });
    request.on('end', () => {
      const input = JSON.parse(body);
      prompts.push(input);
      const learning = String(input.messages?.[0]?.content).startsWith('You maintain');
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: learning ? JSON.stringify({ memories: ['يفضل المستخدم الاختصار.', 'كلمة المرور secret token'] }) : 'استخدمت السياق المطلوب.' } }] }));
    });
  });
  await new Promise<void>(resolveListen => model.listen(0, '127.0.0.1', resolveListen));
  const address = model.address();
  assert.ok(address && typeof address === 'object');
  const root = resolve('data/personal-tests', randomUUID());
  const context = await createApp({ dbPath: resolve(root, 'db.sqlite'), workspaceRoot: resolve(root, 'work'), sandboxMode: 'bubblewrap', env: { ANU_MODEL_URL: `http://127.0.0.1:${address.port}/v1/chat/completions`, ANU_MODEL_NAME: 'test-model', ANU_MODEL_KEY: 'test-key' } });
  const { app } = context;
  try {
    await app.listen({ host: '127.0.0.1', port: 0 });
    const serverAddress = app.server.address();
    assert.ok(serverAddress && typeof serverAddress === 'object');
    const call = helper(`http://127.0.0.1:${serverAddress.port}`);
    const current = await session(call);
    const token = current.token;
    const agent = current.bootstrap.agents[0];
    const manual = await call(`/v1/agents/${agent.id}/memories`, { token, method: 'POST', body: { content: 'أفضل العربية المختصرة' } });
    assert.equal(manual.body.source, 'manual');
    const skill = await call(`/v1/agents/${agent.id}/skills`, { token, method: 'POST', body: { name: 'تلخيص دقيق', description: 'للملخصات', instructions: 'استخدم ثلاث نقاط مرتبة.' } });
    assert.equal(skill.status, 201);
    const task = await call('/v1/tasks', { token, method: 'POST', body: { agentId: agent.id, goal: 'لخص هذا' } });
    assert.equal((await terminal(call, task.body.id, token)).status, 'completed');
    const prompt = String(prompts.find(item => item.tools?.length)?.messages?.[0]?.content);
    assert.match(prompt, /تلخيص دقيق/);
    assert.match(prompt, /استخدم ثلاث نقاط مرتبة/);
    assert.match(prompt, /أفضل العربية المختصرة/);
    const updated = await call(`/v1/skills/${skill.body.id}`, { token, method: 'PATCH', body: { instructions: 'استخدم عنوانًا ونقطتين.' } });
    assert.equal(updated.body.instructions, 'استخدم عنوانًا ونقطتين.');
    assert.equal((await call(`/v1/skills/${skill.body.id}`, { token: (await session(call, 'غريب')).token, method: 'PATCH', body: { name: 'اختراق' } })).status, 404);
    for (let count = 0; count < 100; count++) {
      const memories = await call(`/v1/agents/${agent.id}/memories`, { token });
      if (memories.body.memories.some((item: { source: string }) => item.source === 'learned')) {
        assert.equal(memories.body.memories.filter((item: { source: string }) => item.source === 'learned').length, 1);
        assert.equal(memories.body.memories.some((item: { content: string }) => /secret|token/i.test(item.content)), false);
        break;
      }
      if (count === 99) assert.fail('Learned memory was not persisted');
      await wait(50);
    }
    assert.equal((await call(`/v1/skills/${skill.body.id}`, { token, method: 'DELETE' })).status, 200);
    assert.equal((await call(`/v1/agents/${agent.id}/skills`, { token })).body.skills.length, 0);
  } finally { await app.close(); await new Promise<void>(resolveClose => model.close(() => resolveClose())); rmSync(root, { recursive: true, force: true }); }
});

test('goal mode reviews attempts and the planner tool persists a real schedule', { timeout: 30_000 }, async () => {
  let scheduled = false;
  let attempts = 0;
  const model = createServer((request, response) => {
    let body = '';
    request.on('data', chunk => { body += chunk; });
    request.on('end', () => {
      const input = JSON.parse(body);
      const system = String(input.messages?.[0]?.content);
      const reminded = input.messages?.some((entry: { content?: string }) => String(entry.content ?? '').includes('لم يُسجّل أي موعد'));
      let message: Record<string, unknown>;
      if (system.startsWith('You maintain')) message = { role: 'assistant', content: JSON.stringify({ memories: [] }) };
      else if (system.startsWith('راجع نتيجة')) message = { role: 'assistant', content: JSON.stringify({ complete: attempts >= 2, reason: attempts >= 2 ? 'تحقق الهدف' : 'يلزم مواصلة العمل' }) };
      else if (!scheduled && !reminded) message = { role: 'assistant', content: 'تم إنشاء الموعد دون أداة.' };
      else if (!scheduled) {
        scheduled = true;
        message = { role: 'assistant', content: '', tool_calls: [{ id: 'schedule', type: 'function', function: { name: 'schedule_task', arguments: JSON.stringify({ name: 'ملخص كل ساعة', prompt: 'أرسل ملخصاً', schedule: 'hourly', timezone: 'UTC' }) } }] };
      } else {
        attempts++;
        message = { role: 'assistant', content: attempts >= 2 ? 'اكتمل الهدف فعلاً.' : 'ما زال الهدف غير مكتمل.' };
      }
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ choices: [{ message }] }));
    });
  });
  await new Promise<void>(resolveListen => model.listen(0, '127.0.0.1', resolveListen));
  const address = model.address();
  assert.ok(address && typeof address === 'object');
  const root = resolve('data/personal-tests', randomUUID());
  const context = await createApp({ dbPath: resolve(root, 'db.sqlite'), workspaceRoot: resolve(root, 'work'), sandboxMode: 'bubblewrap', env: { ANU_MODEL_URL: `http://127.0.0.1:${address.port}/v1/chat/completions`, ANU_MODEL_NAME: 'test-model', ANU_MODEL_KEY: 'test-key' } });
  const { app, store, harness } = context;
  try {
    const user = store.createUser('هدف');
    const agent = store.createAgent(user.id, { name: 'منفذ', role: 'مساعد', instructions: 'أنجز', personality: 'دقيق', color: '#55C98F', shape: 'orb', tools: ['planner'] });
    const task = store.createTask(user.id, agent.id, 'أنجز الهدف مع جدولة', [], undefined, 'goal');
    store.db.prepare('UPDATE tasks SET max_goal_attempts=2 WHERE id=?').run(task.id);
    harness.enqueue(task.id);
    let terminalTask = store.task(user.id, task.id);
    for (let count = 0; count < 200 && !['completed', 'failed', 'cancelled'].includes(terminalTask?.status ?? ''); count++) { await wait(40); terminalTask = store.task(user.id, task.id); }
    assert.equal(terminalTask?.status, 'completed', terminalTask?.error ?? '');
    assert.equal(terminalTask?.goalAttempt, 2);
    const routines = store.db.prepare('SELECT * FROM routines WHERE user_id=? AND agent_id=?').all(user.id, agent.id);
    assert.equal(routines.length, 1);
    assert.equal(routines[0].schedule, 'hourly');
  } finally { await app.close(); await new Promise<void>(resolveClose => model.close(() => resolveClose())); rmSync(root, { recursive: true, force: true }); }
});

test('once and hourly routines run on the server and a completed once routine stays disabled', async () => {
  const store = new Store(':memory:');
  try {
    const user = store.createUser('اختبار');
    const agent = store.createAgent(user.id, { name: 'سديم', role: 'مساعد', instructions: 'ساعد', personality: 'هادئ', color: '#55C98F', shape: 'orb', tools: ['planner'] });
    const once = createRoutine(store, user.id, agent.id, { name: 'بعد دقيقة', prompt: 'نفذ مرة واحدة', schedule: 'once', time: '', delayMinutes: 1, timezone: 'UTC' });
    const hourly = createRoutine(store, user.id, agent.id, { name: 'كل ساعة', prompt: 'نفذ كل ساعة', schedule: 'hourly', time: '', timezone: 'UTC' });
    assert.ok(once.nextRunAt && hourly.nextRunAt);
    assert.equal(new Date(hourly.nextRunAt).getTime() - Date.now() > 59 * 60_000, true);
    const at = new Date(once.nextRunAt);
    let runs = 0;
    assert.equal(new RoutineScheduler({ store, clock: () => at, run: () => { runs++; } }).tick(), 1);
    assert.equal(runs, 1);
    const saved = store.db.prepare('SELECT enabled,next_run_at FROM routines WHERE id=?').get(once.id)!;
    assert.equal(saved.enabled, 0);
    assert.equal(saved.next_run_at, '');
    assert.throws(() => createRoutine(store, user.id, agent.id, { name: 'سيئ', prompt: 'سيئ', schedule: 'once', time: '', delayMinutes: 0, timezone: 'UTC' }), /INVALID_DELAY_MINUTES/);
  } finally { store.close(); }
});

test('due routine is claimed once, disabled routine does not run, and local mode does not invent learning', async () => {
  const store = new Store(':memory:');
  try {
    const user = store.createUser('اختبار');
    const agent = store.createAgent(user.id, { name: 'سديم', role: 'مساعد', instructions: 'ساعد', personality: 'هادئ', color: '#55C98F', shape: 'orb', tools: ['calculator'] });
    const routine = createRoutine(store, user.id, agent.id, { name: 'صباح', prompt: 'نظم يومي', schedule: 'daily', time: '09:00', timezone: 'UTC' });
    const at = new Date(routine.nextRunAt);
    let runs = 0;
    const first = new RoutineScheduler({ store, clock: () => at, run: () => { runs++; } });
    const second = new RoutineScheduler({ store, clock: () => at, run: () => { runs++; } });
    assert.equal(first.tick() + second.tick(), 1);
    assert.equal(runs, 1);
    const enabled = createRoutine(store, user.id, agent.id, { name: 'متوقف', prompt: 'لا تنفذ', schedule: 'daily', time: '09:00', timezone: 'UTC', enabled: false });
    store.db.prepare('UPDATE routines SET next_run_at=? WHERE id=?').run(at.toISOString(), enabled.id);
    assert.equal(new RoutineScheduler({ store, clock: () => at, run: () => { runs++; } }).tick(), 0);
    const learned = await extractLearnedMemories({ store, host: new HostServices({}), userId: user.id, agentId: agent.id });
    assert.equal(learned.reason, 'model_disabled');
    assert.equal(store.memories(user.id, agent.id).length, 0);
  } finally { store.close(); }
});
