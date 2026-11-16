import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from '../src/app.js';
import { Store } from '../src/db.js';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
type Call = (path: string, options?: { method?: string; body?: unknown; cookie?: string }) => Promise<{ status: number; body: any; headers: Headers }>;

function helper(baseUrl: string): Call {
  return async (path, options = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers: { ...(options.cookie ? { cookie: options.cookie } : {}), ...(options.body !== undefined ? { 'content-type': 'application/json' } : {}) },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
    const text = await response.text();
    let body: unknown = text;
    try { body = text ? JSON.parse(text) : null; } catch {}
    return { status: response.status, body, headers: response.headers };
  };
}

async function webLogin(call: Call, email: string) {
  const result = await call('/api/auth/dev', { method: 'POST', body: { email, name: 'مستخدم الاختبار' } });
  assert.equal(result.status, 200);
  return result.headers.get('set-cookie')!.split(';')[0];
}

async function rows(call: Call, cookie: string, botId: string) {
  const result = await call(`/api/bots/${botId}/rows`, { cookie });
  assert.equal(result.status, 200);
  return result.body.rows as any[];
}

async function waitForAgent(call: Call, cookie: string, botId: string, count = 1) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const current = await rows(call, cookie, botId);
    const replies = current.filter(row => row.kind === 'message' && row.body.role === 'assistant');
    if (replies.length >= count) return current;
    await wait(50);
  }
  throw new Error('WEB_REPLY_TIMEOUT');
}

test('web replies and user reactions persist, isolate users, and reject invalid targets', { timeout: 30_000 }, async () => {
  const root = resolve('data/replies-tests', randomUUID());
  const dbPath = resolve(root, 'db.sqlite');
  const { app, store } = await createApp({ dbPath, workspaceRoot: resolve(root, 'work'), sandboxMode: 'process', env: {} });
  let persistedReplyId = '';
  let persistedOriginalId = '';
  try {
    await app.listen({ host: '127.0.0.1', port: 0 });
    const address = app.server.address();
    assert.ok(address && typeof address === 'object');
    const call = helper(`http://127.0.0.1:${address.port}`);
    const cookie = await webLogin(call, 'replies@example.com');
    const botId = (await call('/api/bots', { cookie })).body.bots[0].id;

    const original = await call(`/api/bots/${botId}/messages`, { method: 'POST', cookie, body: { text: 'رسالة أصلية للرد' } });
    assert.equal(original.status, 201);
    const originalId = original.body.row.body.id as string;
    persistedOriginalId = originalId;
    assert.ok(originalId);
    await waitForAgent(call, cookie, botId);

    const reply = await call(`/api/bots/${botId}/messages`, { method: 'POST', cookie, body: { text: 'هذا رد مثبت', replyTo: originalId } });
    assert.equal(reply.status, 201);
    assert.deepEqual(reply.body.row.body.replyTo, { id: originalId, role: 'user', text: 'رسالة أصلية للرد' });
    const replyId = reply.body.row.body.id as string;
    persistedReplyId = replyId;
    await waitForAgent(call, cookie, botId, 2);

    const stored = (await rows(call, cookie, botId)).find(row => row.body.id === replyId);
    assert.deepEqual(stored.body.replyTo, { id: originalId, role: 'user', text: 'رسالة أصلية للرد' });

    const reacted = await call(`/api/bots/${botId}/messages/${replyId}/reactions`, { method: 'POST', cookie, body: { emoji: '👍' } });
    assert.equal(reacted.status, 200);
    assert.equal(reacted.body.active, true);
    assert.deepEqual(reacted.body.row.body.reactions, [{ emoji: '👍', count: 1, mine: true, byAgent: false }]);

    const reloaded = (await rows(call, cookie, botId)).find(row => row.body.id === replyId);
    assert.deepEqual(reloaded.body.reactions, [{ emoji: '👍', count: 1, mine: true, byAgent: false }]);

    const userId = (await call('/api/auth/me', { cookie })).body.user.id;
    assert.ok(store.addAgentReaction(userId, botId, store.message(userId, replyId)!.conversationId, replyId, '🎉').ok);
    const both = (await rows(call, cookie, botId)).find(row => row.body.id === replyId);
    assert.deepEqual(both.body.reactions, [
      { emoji: '🎉', count: 1, mine: false, byAgent: true },
      { emoji: '👍', count: 1, mine: true, byAgent: false },
    ]);

    const toggled = await call(`/api/bots/${botId}/messages/${replyId}/reactions`, { method: 'POST', cookie, body: { emoji: '👍' } });
    assert.equal(toggled.body.active, false);
    assert.deepEqual(toggled.body.row.body.reactions, [{ emoji: '🎉', count: 1, mine: false, byAgent: true }]);

    assert.equal((await call(`/api/bots/${botId}/messages/${replyId}/reactions`, { method: 'POST', cookie, body: { emoji: '💣' } })).status, 400);
    assert.equal((await call(`/api/bots/${botId}/messages/msg_missing/reactions`, { method: 'POST', cookie, body: { emoji: '👍' } })).status, 404);
    assert.equal((await call(`/api/bots/${botId}/messages`, { method: 'POST', cookie, body: { text: 'رد وهمي', replyTo: 'msg_missing' } })).status, 400);

    const other = await webLogin(call, 'other-replies@example.com');
    const otherUserId = (await call('/api/auth/me', { cookie: other })).body.user.id;
    assert.equal((await call(`/api/bots/${botId}/rows`, { cookie: other })).status, 404);
    assert.equal((await call(`/api/bots/${botId}/messages/${replyId}/reactions`, { method: 'POST', cookie: other, body: { emoji: '👍' } })).status, 404);
    assert.throws(() => store.addAgentReaction(otherUserId, botId, store.message(userId, replyId)!.conversationId, replyId, '👍'), /INVALID_REACTION_TARGET/);

    store.freshConversation(userId, botId);
    assert.equal((await call(`/api/bots/${botId}/messages`, { method: 'POST', cookie, body: { text: 'رد في محادثة أخرى', replyTo: originalId } })).status, 400);
  } finally {
    await app.close();
    const reopened = new Store(dbPath);
    const emailRow = reopened.db.prepare('SELECT id FROM users WHERE email=?').get('replies@example.com') as { id: string };
    const persisted = reopened.message(emailRow.id, persistedReplyId);
    assert.equal(persisted?.replyTo, persistedOriginalId);
    const persistedReactions = reopened.reactionsForConversation(emailRow.id, persisted!.conversationId);
    assert.deepEqual(persistedReactions.map(reaction => `${reaction.actor}:${reaction.emoji}`).sort(), ['agent:🎉']);
    reopened.close();
    rmSync(root, { recursive: true, force: true });
  }
});

test('the model reaction tool persists a real agent reaction through the host call path', { timeout: 30_000 }, async () => {
  const prompts: any[] = [];
  const model = createServer((request, response) => {
    let body = '';
    request.on('data', chunk => { body += chunk; });
    request.on('end', () => {
      const input = JSON.parse(body);
      prompts.push(input);
      const system = String(input.messages?.[0]?.content ?? '');
      let message: Record<string, unknown>;
      if (system.startsWith('You maintain')) {
        message = { role: 'assistant', content: JSON.stringify({ memories: [] }) };
      } else {
        const match = system.match(/^- (msg_[a-f0-9-]+) \(user\):/m);
        assert.ok(match, 'The model must receive real message ids to target a reaction');
        message = { role: 'assistant', content: '', tool_calls: [{ id: 'react', type: 'function', function: {
          name: 'agent_actions', arguments: JSON.stringify({ action: 'react', messageId: match[1], emoji: '🎉' }),
        } }] };
        if (prompts.filter(item => !String(item.messages?.[0]?.content ?? '').startsWith('You maintain')).length > 1) {
          message = { role: 'assistant', content: 'تم التفاعل مع رسالتك.' };
        }
      }
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ choices: [{ message }] }));
    });
  });
  await new Promise<void>(resolveListen => model.listen(0, '127.0.0.1', resolveListen));
  const address = model.address();
  assert.ok(address && typeof address === 'object');
  const root = resolve('data/replies-model-tests', randomUUID());
  const { app, store } = await createApp({
    dbPath: resolve(root, 'db.sqlite'), workspaceRoot: resolve(root, 'work'), sandboxMode: 'process',
    env: { ANU_MODEL_URL: `http://127.0.0.1:${address.port}/v1/chat/completions`, ANU_MODEL_NAME: 'test-model', ANU_MODEL_KEY: 'test-key' },
  });
  try {
    await app.listen({ host: '127.0.0.1', port: 0 });
    const serverAddress = app.server.address();
    assert.ok(serverAddress && typeof serverAddress === 'object');
    const call = helper(`http://127.0.0.1:${serverAddress.port}`);
    const cookie = await webLogin(call, 'model-reactions@example.com');
    const botId = (await call('/api/bots', { cookie })).body.bots[0].id;
    const sent = await call(`/api/bots/${botId}/messages`, { method: 'POST', cookie, body: { text: 'رسالة تستحق التفاعل' } });
    assert.equal(sent.status, 201);
    const messageId = sent.body.row.body.id as string;
    const finalRows = await waitForAgent(call, cookie, botId);
    const row = finalRows.find(item => item.body.id === messageId);
    assert.deepEqual(row.body.reactions, [{ emoji: '🎉', count: 1, mine: false, byAgent: true }]);
    const userId = (await call('/api/auth/me', { cookie })).body.user.id;
    const reactions = store.reactionsForConversation(userId, store.message(userId, messageId)!.conversationId);
    assert.equal(reactions.length, 1);
    assert.equal(reactions[0].actor, 'agent');
    assert.equal(reactions[0].emoji, '🎉');
    assert.ok(prompts.some(item => JSON.stringify(item.tools ?? []).includes('agent_actions')));
  } finally {
    await app.close();
    await new Promise<void>(resolveClose => model.close(() => resolveClose()));
    rmSync(root, { recursive: true, force: true });
  }
});
