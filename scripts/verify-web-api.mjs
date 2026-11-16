import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from '../apps/server/dist/index.js';

const root = resolve('apps/server/data/web-api-tests', randomUUID());
const { app, store } = await createApp({ dbPath: resolve(root, 'db.sqlite'), workspaceRoot: resolve(root, 'work'), sandboxMode: 'process', env: {} });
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
  assert.equal(roster.data.bots[0].avatarShape, 'hexa');
  const primaryId = roster.data.bots[0].id;
  const created = await call('/api/bots', { method: 'POST', body: { name: 'Geometry Bot', description: 'Check geometric calculations', avatarShape: 'diamond', avatarColor: 'blue', mode: 'teammate' } });
  assert.equal(created.status, 201);
  assert.equal(created.data.bot.avatarShape, 'gem');
  assert.equal(created.data.bot.avatarColor, 'blue');
  assert.equal(created.data.bot.description, 'Check geometric calculations');
  assert.equal(created.data.bot.instructions, 'Check geometric calculations');
  const botId = created.data.bot.id;
  const voice = await call('/api/voice/session', { method: 'POST', body: { botId } });
  assert.equal(voice.status, 200);
  assert.equal(voice.data.browser, true);
  assert.ok(voice.data.callId);
  assert.equal((await call('/api/voice/session', { method: 'POST', body: { botId: 'missing' } })).status, 404);
  assert.equal((await call('/api/voice/session', { method: 'POST', body: { botId }, auth: false })).status, 401);
  const patched = await call(`/api/bots/${botId}`, { method: 'PATCH', body: { label: 'Research', description: 'Geometry checks', effort: 'high' } });
  assert.equal(patched.data.bot.label, 'Research');
  assert.equal(patched.data.bot.description, 'Geometry checks');
  assert.equal(patched.data.bot.effort, 'high');
  const sent = await call(`/api/bots/${botId}/messages`, { method: 'POST', body: { text: 'احسب (8 + 4) * 2' } });
  assert.equal(sent.status, 201);
  const rows = await waitForReply(botId);
  assert.ok(rows.some(row => row.kind === 'message' && row.body.role === 'assistant' && row.body.text.includes('24')));

  // Real replies and reactions: persisted, reloadable, isolated and validated.
  const originalId = sent.data.row.body.id;
  assert.ok(originalId, 'Sent rows must expose a stable message id');
  const replied = await call(`/api/bots/${botId}/messages`, { method: 'POST', body: { text: 'رد مثبت', replyTo: originalId } });
  assert.equal(replied.status, 201);
  assert.deepEqual(replied.data.row.body.replyTo, { id: originalId, role: 'user', text: 'احسب (8 + 4) * 2' });
  const replyId = replied.data.row.body.id;
  assert.ok(replyId);
  const reacted = await call(`/api/bots/${botId}/messages/${replyId}/reactions`, { method: 'POST', body: { emoji: '👍' } });
  assert.equal(reacted.status, 200);
  assert.equal(reacted.data.active, true);
  assert.ok(reacted.data.row.body.reactions.some(item => item.emoji === '👍' && item.mine && !item.byAgent));
  const reloadedRows = await call(`/api/bots/${botId}/rows`);
  const reloadedReply = reloadedRows.data.rows.find(row => row.body.id === replyId);
  assert.deepEqual(reloadedReply.body.replyTo, { id: originalId, role: 'user', text: 'احسب (8 + 4) * 2' });
  assert.ok(reloadedReply.body.reactions.some(item => item.emoji === '👍' && item.mine));
  assert.equal((await call(`/api/bots/${botId}/messages/${replyId}/reactions`, { method: 'POST', body: { emoji: 'not-an-emoji' } })).status, 400);
  assert.equal((await call(`/api/bots/${botId}/messages`, { method: 'POST', body: { text: 'رد وهمي', replyTo: 'msg_missing' } })).status, 400);
  assert.equal((await call(`/api/bots/${botId}/messages/${replyId}/reactions`, { method: 'POST', body: { emoji: '👍' }, auth: false })).status, 401);

  const tasks = await call(`/api/bots/${botId}/tasks`);
  assert.ok(tasks.data.tasks.some(task => task.state === 'done'));
  const userId = (await call('/api/auth/me')).data.user.id;
  const calculationTask = store.tasks(userId).find(task => task.agentId === botId && task.status === 'completed');
  assert.ok(calculationTask);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
  store.addArtifact(userId, calculationTask.id, 'agent-output.png', 'image/png', png.toString('base64'), 'output', 'base64');
  const outputRows = await call(`/api/bots/${botId}/rows`);
  const outputAttachment = outputRows.data.rows.filter(row => row.kind === 'message' && row.body.role === 'assistant').at(-1).body.attachments[0];
  assert.equal(outputAttachment.name, 'agent-output.png');
  const outputDownload = await fetch(`http://127.0.0.1:${app.server.address().port}/api/artifacts/${outputAttachment.id}/download?inline=1`, { headers: { cookie } });
  assert.equal(outputDownload.status, 200);
  assert.equal(outputDownload.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await outputDownload.arrayBuffer()), png);
  const goal = await call(`/api/bots/${botId}/goals`, { method: 'POST', body: { goal: 'تحقق من النتيجة حتى تكتمل' } });
  assert.equal(goal.status, 201);
  assert.equal(goal.data.task.mode, 'goal');
  assert.equal(goal.data.task.maxGoalAttempts, 12);
  const skill = await call(`/api/bots/${botId}/skills`, { method: 'POST', body: { name: 'Short answers', description: 'Concise', body: 'Answer in one sentence.' } });
  assert.equal(skill.status, 201);
  const settings = await call(`/api/bots/${botId}/settings`);
  assert.equal(settings.data.skills.length, 1);
  assert.equal(settings.data.memory.historyChars > 0, true);
  assert.equal((await call(`/api/bots/${botId}/routines`, { method: 'POST', body: { name: 'Bad time', prompt: 'Test', schedule: 'daily', time: '25:00', timezone: 'UTC' } })).status, 400);
  assert.equal((await call(`/api/bots/${botId}/routines`, { method: 'POST', body: { name: 'Bad schedule', prompt: 'Test', schedule: 'monthly', time: '09:00', timezone: 'UTC' } })).status, 400);
  const routine = await call(`/api/bots/${botId}/routines`, { method: 'POST', body: { name: 'Daily summary', prompt: 'Send me a concise daily summary', schedule: 'daily', time: '09:30', weekday: 0, timezone: 'UTC' } });
  assert.equal(routine.status, 201);
  assert.equal(routine.data.routine.name, 'Daily summary');
  assert.equal(routine.data.routine.description, 'يومياً في 09:30');
  assert.ok(routine.data.routine.nextRunAt > Date.now(), 'A daily routine must have a future next run');
  const once = await call(`/api/bots/${botId}/routines`, { method: 'POST', body: { name: 'Once', prompt: 'Run once', schedule: 'once', delayMinutes: 60, timezone: 'UTC' } });
  assert.equal(once.status, 201);
  assert.equal(once.data.routine.description, 'مرة واحدة');
  const hourly = await call(`/api/bots/${botId}/routines`, { method: 'POST', body: { name: 'Hourly', prompt: 'Run hourly', schedule: 'hourly', timezone: 'UTC' } });
  assert.equal(hourly.status, 201);
  assert.equal(hourly.data.routine.description, 'كل ساعة');
  const allRoutines = await call('/api/routines');
  assert.equal(allRoutines.data.routines.length, 3);
  const routines = await call(`/api/bots/${botId}/routines`);
  assert.equal(routines.data.routines.length, 3);
  assert.ok(routines.data.routines.some(item => item.id === routine.data.routine.id));
  const ownerCookie = cookie;
  const otherLogin = await call('/api/auth/dev', { method: 'POST', body: { email: 'other@example.com', name: 'Other User' }, auth: false });
  cookie = otherLogin.headers.get('set-cookie').split(';')[0];
  assert.equal((await call(`/api/bots/${botId}/settings`)).status, 404);
  assert.equal((await call(`/api/bots/${botId}/routines`, { method: 'POST', body: { name: 'Stolen routine', prompt: 'Test', schedule: 'daily', time: '09:30', timezone: 'UTC' } })).status, 404);
  assert.equal((await call(`/api/routines/${routine.data.routine.id}`, { method: 'PATCH', body: { enabled: false } })).status, 404);
  cookie = ownerCookie;
  assert.equal((await call(`/api/routines/${routine.data.routine.id}`, { method: 'PATCH', body: { enabled: false } })).data.routine.enabled, false);
  assert.deepEqual((await call('/api/apps')).data.apps, []);
  assert.equal((await call('/api/computer')).data.computer.status, 'absent');
  const fresh = await call(`/api/bots/${botId}/fresh`, { method: 'POST', body: {} });
  assert.equal(fresh.status, 200);
  assert.deepEqual((await call(`/api/bots/${botId}/rows`)).data.rows, []);
  const history = await call(`/api/bots/${botId}/conversations`);
  assert.equal(history.status, 200);
  assert.equal(history.data.conversations.length, 2);
  const previous = history.data.conversations.find(conversation => conversation.title.includes('احسب'));
  const current = history.data.conversations.find(conversation => conversation.active);
  assert.ok(previous && current && previous.id !== current.id);
  assert.equal(previous.active, false);
  const attachmentText = Buffer.from('ANU attachment verified', 'utf8').toString('base64');
  const attached = await call(`/api/bots/${botId}/messages`, { method: 'POST', body: { text: 'Review this attachment', attachments: [{ name: 'verified.txt', mimeType: 'text/plain', base64: attachmentText }] } });
  assert.equal(attached.status, 201);
  const attachment = attached.data.row.body.attachments[0];
  assert.equal(attachment.name, 'verified.txt');
  assert.equal(attachment.mimeType, 'text/plain');
  const attachedRows = await waitForReply(botId);
  assert.equal(attachedRows.filter(row => row.kind === 'message' && row.body.role === 'assistant').at(-1).body.attachments, undefined, 'Agent replies must not repeat the user attachments');
  assert.equal(attachedRows.filter(row => row.body.attachments?.some(file => file.id === attachment.id)).length, 1);
  const downloaded = await fetch(`http://127.0.0.1:${app.server.address().port}/api/artifacts/${attachment.id}/download`, { headers: { cookie } });
  assert.equal(downloaded.status, 200);
  assert.equal(await downloaded.text(), 'ANU attachment verified');
  const uploaded = await call(`/api/bots/${botId}/files/upload`, { method: 'POST', body: { path: '', name: 'workspace-note.txt', mimeType: 'text/plain', base64: Buffer.from('Persistent workspace', 'utf8').toString('base64') } });
  assert.equal(uploaded.status, 201);
  const workspace = await call(`/api/bots/${botId}/files`);
  assert.ok(workspace.data.files.some(file => file.name === 'workspace-note.txt'));
  assert.ok(workspace.data.files.some(file => file.name === 'verified.txt'), 'Message attachments persist in the bot workspace');
  assert.ok(workspace.data.files.some(file => file.name === 'المرفقات' && file.isDir));
  const workspaceUrl = await call(`/api/bots/${botId}/files/download`, { method: 'POST', body: { path: 'workspace-note.txt' } });
  const workspaceDownload = await fetch(`http://127.0.0.1:${app.server.address().port}${workspaceUrl.data.url}&inline=1`, { headers: { cookie } });
  assert.equal(workspaceDownload.status, 200);
  assert.equal(await workspaceDownload.text(), 'Persistent workspace');
  assert.equal((await call(`/api/bots/${botId}/files/upload`, { method: 'POST', body: { path: '../', name: 'escape.txt', mimeType: 'text/plain', base64: attachmentText } })).status, 400);
  assert.equal((await call(`/api/bots/${botId}/files/content?path=${encodeURIComponent('../db.sqlite')}`)).status, 404);
  assert.equal((await call(`/api/bots/${botId}/files/content?path=${encodeURIComponent('/etc/passwd')}`)).status, 404);
  const audioUpload = await call(`/api/bots/${botId}/files/upload`, { method: 'POST', body: { path: '', name: 'voice.mp3', mimeType: 'audio/mpeg', base64: Buffer.from('audio fixture', 'utf8').toString('base64') } });
  assert.equal(audioUpload.status, 201);
  const audioPreview = await fetch(`http://127.0.0.1:${app.server.address().port}/api/bots/${botId}/files/content?path=voice.mp3&inline=1`, { headers: { cookie } });
  assert.equal(audioPreview.headers.get('content-type'), 'audio/mpeg');
  assert.match(audioPreview.headers.get('content-disposition'), /^inline/);
  const reopened = await call(`/api/bots/${botId}/conversations/${previous.id}`, { method: 'POST', body: {} });
  assert.equal(reopened.status, 200);
  const restoredRows = await call(`/api/bots/${botId}/rows`);
  assert.ok(restoredRows.data.rows.some(row => row.kind === 'message' && row.body.role === 'assistant' && row.body.text.includes('24')));
  assert.equal(restoredRows.data.conversationId, previous.id);
  assert.equal((await call(`/api/bots/${botId}/conversations`)).data.conversations.find(conversation => conversation.id === previous.id).active, true);
  assert.equal((await call(`/api/bots/${primaryId}/conversations/${previous.id}`, { method: 'POST', body: {} })).status, 404);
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
