import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { createHash, randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import type { Agent, Message, Routine, Skill, Task } from '@anu/shared';
import type { Store } from './db.js';
import type { Harness } from './harness.js';
import { createSkill, deleteSkill, getSkill, listSkills, updateSkill } from './skills.js';
import { deleteRoutine, getRoutine, listRoutines, updateRoutine } from './routines.js';
import { attachmentInputs } from './app.js';

const COOKIE = 'anu_session';
const shapes = new Set(['rounded', 'hex', 'diamond', 'oval', 'capsule', 'arch', 'shield', 'cube', 'crystal', 'spark', 'kite', 'octagon']);
const legacyShapes: Record<string, string> = {
  orb: 'rounded', blob: 'rounded', egg: 'oval', cloud: 'arch', circle: 'rounded',
  pebble: 'hex', bean: 'capsule', squircle: 'rounded', square: 'rounded', pentagon: 'hex',
  arch: 'arch', dome: 'arch', house: 'shield', shield: 'shield', semicircle: 'arch',
  bloom: 'octagon', flower: 'spark', clover: 'octagon', cube: 'cube', prism: 'cube',
  hex: 'hex', gem: 'crystal', crystal: 'crystal', spark: 'spark', sparkle: 'spark', star: 'spark', cross: 'spark',
  tablet: 'capsule', capsule: 'capsule', cylinder: 'capsule', teardrop: 'kite', leaf: 'diamond', wedge: 'kite', heart: 'shield',
  triangle: 'diamond', trapezoid: 'shield', parallelogram: 'kite', ring: 'oval', hourglass: 'diamond',
};
const colors: Record<string, string> = {
  black: '#000000', brown: '#A06B39', red: '#FB2B3E', orange: '#FD690F', yellow: '#F59312', green: '#14C16F',
  cyan: '#13B7A2', blue: '#1E86FC', violet: '#8F59F9', magenta: '#F93498', gray: '#959595',
};
const timestamp = (value: string | null) => value ? Date.parse(value) : null;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const body = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const param = (request: FastifyRequest, name: string) => String((request.params as Record<string, unknown>)[name] ?? '');
const cookieToken = (request: FastifyRequest) => {
  for (const part of String(request.headers.cookie ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === COOKIE) return rest.join('=');
  }
  return '';
};
const requestToken = (request: FastifyRequest) => {
  const header = request.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7).trim() : cookieToken(request);
};
const colorName = (hex: string) => {
  const exact = Object.entries(colors).find(([, value]) => value.toLowerCase() === hex.toLowerCase());
  if (exact) return exact[0];
  const rgb = /^#[0-9a-f]{6}$/i.exec(hex) ? [1, 3, 5].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16)) : [20, 193, 111];
  let nearest = 'green';
  let distance = Number.POSITIVE_INFINITY;
  for (const [name, value] of Object.entries(colors)) {
    const candidate = [1, 3, 5].map(offset => Number.parseInt(value.slice(offset, offset + 2), 16));
    const next = candidate.reduce((sum, channel, index) => sum + (channel - rgb[index]) ** 2, 0);
    if (next < distance) { nearest = name; distance = next; }
  }
  return nearest;
};
const colorHex = (value: unknown) => {
  const name = String(value ?? 'green');
  if (colors[name]) return colors[name];
  if (/^#[0-9a-f]{6}$/i.test(name)) return name;
  return colors.green;
};
const shapeName = (value: unknown) => {
  const shape = String(value ?? 'rounded');
  return shapes.has(shape) ? shape : legacyShapes[shape] ?? 'rounded';
};

function webBot(store: Store, agent: Agent): Record<string, unknown> {
  const meta = store.agentMeta(agent.userId, agent.id);
  const messages = store.messages(agent.userId, agent.id);
  const last = messages[messages.length - 1];
  return {
    id: agent.id, name: agent.name, label: String(meta.label ?? ''), description: agent.role, instructions: agent.instructions,
    avatarShape: shapeName(agent.shape), avatarColor: colorName(agent.color), mode: meta.mode === 'teammate' ? 'teammate' : 'personal',
    isPrimary: agent.isPrimary, kind: 'agent', pinned: agent.pinned,
    effort: ['low', 'medium', 'high', 'xhigh'].includes(String(meta.effort)) ? meta.effort : 'medium',
    voice: String(meta.voice ?? 'ara'), voiceSpeed: Number(meta.voiceSpeed ?? 1), voiceLanguage: String(meta.voiceLanguage ?? 'auto'),
    generation: timestamp(store.defaultConversation(agent.userId, agent.id).createdAt) ?? 1, unread: 0,
    lastPreview: last?.content ?? null, lastActivityAt: timestamp(last?.createdAt ?? agent.updatedAt) ?? Date.now(), createdAt: timestamp(agent.createdAt) ?? Date.now(),
  };
}

function webLive(tasks: Task[], botId: string) {
  const task = tasks.filter(item => item.agentId === botId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .find(item => ['queued', 'running'].includes(item.status));
  const startedAt = timestamp(task?.createdAt ?? null);
  return {
    botId, isRunning: !!task, activity: task ? { kind: 'working', detail: task.currentStep, since: startedAt ?? Date.now() } : null,
    awaiting: task?.status === 'failed' ? { reason: task.error ?? 'Task failed', since: timestamp(task.updatedAt) ?? Date.now() } : null,
    startedAt,
  };
}

function webRoutine(routine: Routine) {
  return {
    id: routine.id, botId: routine.agentId, name: routine.name, prompt: routine.prompt,
    schedule: `${routine.schedule} ${routine.time}`, timezone: routine.timezone, enabled: routine.enabled,
    nextRunAt: timestamp(routine.nextRunAt), lastRunAt: timestamp(routine.lastRunAt),
    description: `${routine.schedule === 'daily' ? 'Daily' : 'Weekly'} at ${routine.time}`,
  };
}

function webTask(task: Task) {
  return {
    id: task.id, botId: task.agentId, title: task.title,
    state: task.status === 'failed' ? 'needs_input' : ['completed', 'cancelled'].includes(task.status) ? 'done' : 'working',
    note: task.result ?? task.error ?? task.currentStep, updatedAt: timestamp(task.updatedAt) ?? Date.now(),
  };
}

function webSkill(skill: Skill) {
  return { id: skill.id, botId: skill.agentId, name: skill.name, description: skill.description, body: skill.instructions,
    createdAt: timestamp(skill.createdAt) ?? Date.now(), updatedAt: timestamp(skill.updatedAt) ?? Date.now() };
}

function rowsFor(store: Store, userId: string, botId: string, conversationId?: string) {
  const conversation = conversationId ? store.conversation(userId, conversationId) : store.defaultConversation(userId, botId);
  if (!conversation || conversation.agentId !== botId) return null;
  const generation = timestamp(conversation.createdAt) ?? 1;
  const tasks = store.tasks(userId).filter(task => task.conversationId === conversation.id);
  const messages = store.messages(userId, botId, conversation.id).map(message => ({ message, at: timestamp(message.createdAt) ?? 0 }));
  const events = tasks.flatMap(task => store.events(userId, task.id).map(event => ({ event, at: timestamp(event.createdAt) ?? 0 })));
  const entries = [
    ...messages.map(item => ({ ...item, kind: 'message' as const })),
    ...events.map(item => ({ ...item, kind: 'event' as const })),
  ].sort((a, b) => a.at - b.at || a.kind.localeCompare(b.kind));
  const rows = entries.map((entry, index) => {
    const common = { botId, generation, seq: index + 1, updatedSeq: entry.at, createdAt: entry.at };
    if (entry.kind === 'message') {
      const message: Message = entry.message;
      const attachments = message.taskId && message.role === 'user' ? store.artifacts(userId, message.taskId).filter(file => file.kind === 'input')
        .map(file => ({ id: file.id, name: file.name, mimeType: file.mimeType, size: file.size })) : [];
      return { ...common, kind: 'message', body: { type: 'message', role: message.role === 'user' ? 'user' : 'assistant', text: message.content, ...(attachments.length ? { attachments } : {}) } };
    }
    return { ...common, kind: 'tool-call', body: {
      type: 'tool-call', callId: entry.event.id, name: entry.event.kind, label: entry.event.title,
      status: entry.event.status === 'active' ? 'running' : entry.event.status === 'error' ? 'error' : 'done', summary: entry.event.detail,
    } };
  });
  return { generation, conversationId: conversation.id, rows };
}

function computer() {
  return { status: 'absent', orgoId: null, error: null, screens: [] };
}

function requireAgent(store: Store, request: FastifyRequest, reply: FastifyReply) {
  const agent = store.agent(request.userId, param(request, 'botId'));
  if (!agent) reply.code(404).send({ error: 'Bot not found' });
  return agent;
}

export function registerWebRoutes(app: FastifyInstance, store: Store, harness: Harness) {
  const auth = async (request: FastifyRequest, reply: FastifyReply) => {
    const token = requestToken(request);
    const userId = token ? store.sessionUser(hash(token)) : null;
    if (!userId) return reply.code(401).send({ error: 'Please sign in' });
    request.userId = userId;
  };
  const secured = { preHandler: auth };
  const newSession = (request: FastifyRequest, reply: FastifyReply) => {
    const input = body(request.body);
    const email = String(input.email ?? '').trim().toLocaleLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return reply.code(400).send({ error: 'Enter a valid email address' });
    const user = store.webUser(email, String(input.name ?? '').trim().slice(0, 60));
    if (!store.agents(user.id).length) store.createAgent(user.id, {
      name: 'ANU', role: 'Your personal assistant. Hand it a task and it will see it through.',
      instructions: 'Use the available tools and produce a practical result. Never claim work you did not perform.',
      personality: 'Calm and precise', color: colors.green, shape: 'rounded', tools: ['notes', 'planner', 'calculator', 'files', 'web'], isPrimary: true,
    });
    const token = randomBytes(32).toString('base64url');
    store.createSession(user.id, hash(token));
    const secure = request.protocol === 'https' ? '; Secure' : '';
    reply.header('set-cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`);
    return { ok: true as const };
  };

  app.post('/api/auth/dev', newSession);
  app.get('/api/auth/me', async request => {
    const token = requestToken(request);
    const userId = token ? store.sessionUser(hash(token)) : null;
    const user = userId ? store.user(userId) : null;
    return { user: user && userId ? { id: user.id, email: store.userEmail(userId), name: user.name, avatarUrl: null } : null, devLogin: true };
  });
  app.post('/api/auth/logout', async (request, reply) => {
    const token = requestToken(request);
    if (token) store.deleteSession(hash(token));
    reply.header('set-cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    return { ok: true };
  });
  app.get('/api/auth/google/start', async (_request, reply) => reply.code(501).send({ error: 'Google sign-in is not configured; use email sign-in.' }));

  app.get('/api/bots', secured, async request => {
    const agents = store.agents(request.userId);
    const tasks = store.tasks(request.userId);
    return { bots: agents.map(agent => webBot(store, agent)), live: agents.map(agent => webLive(tasks, agent.id)) };
  });
  app.post('/api/bots', secured, async (request, reply) => {
    const input = body(request.body);
    const name = String(input.name ?? '').trim().slice(0, 60);
    const job = String(input.description ?? '').trim().slice(0, 500);
    if (!name) return reply.code(400).send({ error: 'Bot name is required' });
    const agent = store.createAgent(request.userId, {
      name, role: job || 'Your personal assistant. Hand it a task and it will see it through.',
      instructions: job || 'Help the user complete practical tasks clearly and honestly.', personality: 'Calm and precise',
      color: colorHex(input.avatarColor), shape: shapeName(input.avatarShape), tools: ['notes', 'planner', 'calculator', 'files', 'web'],
    });
    store.updateAgentMeta(request.userId, agent.id, { mode: input.mode === 'teammate' ? 'teammate' : 'personal' });
    return reply.code(201).send({ bot: webBot(store, agent) });
  });
  app.post('/api/bots/:botId/read', secured, async (request, reply) => requireAgent(store, request, reply) ? { ok: true } : undefined);
  app.get('/api/bots/:botId/rows', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    return agent ? rowsFor(store, request.userId, agent.id) : undefined;
  });
  app.get('/api/bots/:botId/conversations', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const active = store.defaultConversation(request.userId, agent.id);
    return { conversations: store.conversationHistory(request.userId, agent.id).map(conversation => ({
      id: conversation.id, title: conversation.title, createdAt: timestamp(conversation.createdAt) ?? Date.now(),
      lastMessageAt: timestamp(conversation.lastMessageAt) ?? Date.now(), active: conversation.id === active.id,
    })) };
  });
  app.post('/api/bots/:botId/conversations/:conversationId', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    return store.selectConversation(request.userId, agent.id, param(request, 'conversationId'))
      ? { ok: true } : reply.code(404).send({ error: 'Conversation not found' });
  });
  app.post('/api/bots/:botId/messages', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const input = body(request.body);
    const attachments = attachmentInputs(input.attachments);
    const text = String(input.text ?? '').trim().slice(0, 5000) || (attachments.length ? 'راجع الملفات المرفقة' : '');
    if (!text) return reply.code(400).send({ error: 'Message or attachment is required' });
    const task = store.createTask(request.userId, agent.id, text, attachments);
    harness.enqueue(task.id);
    const { rows } = rowsFor(store, request.userId, agent.id)!;
    const row = [...rows].reverse().find(item => item.kind === 'message');
    return reply.code(201).send({ row });
  });
  app.post('/api/bots/:botId/interrupt', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    for (const task of store.tasks(request.userId)) if (task.agentId === agent.id && ['queued', 'running'].includes(task.status)) harness.cancel(task.id);
    return { ok: true };
  });
  app.post('/api/bots/:botId/fresh', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    store.freshConversation(request.userId, agent.id);
    return { ok: true };
  });
  app.get('/api/bots/:botId/routines', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    return agent ? { routines: listRoutines(store, request.userId, agent.id).map(webRoutine) } : undefined;
  });
  app.get('/api/bots/:botId/settings', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const memories = store.memories(request.userId, agent.id).map(memory => ({ id: memory.id, botId: agent.id, text: memory.content,
      createdAt: timestamp(memory.createdAt) ?? Date.now(), source: memory.source === 'learned' ? 'learned' : 'chat' }));
    const historyChars = store.messages(request.userId, agent.id).reduce((sum, message) => sum + message.content.length, 0);
    return { memories, skills: listSkills(store, request.userId, agent.id).map(webSkill),
      routines: listRoutines(store, request.userId, agent.id).map(webRoutine), tasks: store.tasks(request.userId).filter(task => task.agentId === agent.id).map(webTask),
      memory: { lastConsolidatedAt: null, historyChars, compactAtChars: 100_000, lastCompaction: null } };
  });
  app.patch('/api/bots/:botId', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const input = body(request.body);
    const patch: Record<string, unknown> = {};
    if (input.name !== undefined) patch.name = String(input.name).trim().slice(0, 60);
    if (input.description !== undefined) patch.role = String(input.description).trim().slice(0, 500) || 'Personal assistant';
    if (input.instructions !== undefined) patch.instructions = String(input.instructions).trim().slice(0, 8000);
    if (input.avatarColor !== undefined) patch.color = colorHex(input.avatarColor);
    if (input.avatarShape !== undefined) patch.shape = shapeName(input.avatarShape);
    if (patch.name === '') return reply.code(400).send({ error: 'Bot name is required' });
    const next = store.updateAgent(request.userId, agent.id, patch)!;
    const meta: Record<string, unknown> = {};
    for (const key of ['label', 'mode', 'effort', 'voice', 'voiceSpeed', 'voiceLanguage']) if (input[key] !== undefined) meta[key] = input[key];
    if (Object.keys(meta).length) store.updateAgentMeta(request.userId, agent.id, meta);
    return { bot: webBot(store, next) };
  });
  app.delete('/api/bots/:botId', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    if (agent.isPrimary) return reply.code(400).send({ error: 'Make another Bot primary first' });
    store.archiveAgent(request.userId, agent.id);
    return { ok: true };
  });
  app.post('/api/bots/:botId/primary', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    store.updateAgent(request.userId, agent.id, { isPrimary: true });
    return { ok: true };
  });

  app.post('/api/bots/:botId/skills', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const input = body(request.body);
    const skill = createSkill(store, request.userId, agent.id, { name: input.name, description: String(input.description ?? '') || 'Custom skill', instructions: input.body });
    return reply.code(201).send({ skill: webSkill(skill) });
  });
  app.patch('/api/skills/:skillId', secured, async (request, reply) => {
    const skillId = param(request, 'skillId');
    const agent = store.agents(request.userId).find(item => getSkill(store, request.userId, item.id, skillId));
    if (!agent) return reply.code(404).send({ error: 'Skill not found' });
    const input = body(request.body);
    const patch: Record<string, unknown> = {};
    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = String(input.description).trim() || 'Custom skill';
    if (input.body !== undefined) patch.instructions = input.body;
    return { skill: webSkill(updateSkill(store, request.userId, agent.id, skillId, patch)!) };
  });
  app.delete('/api/skills/:skillId', secured, async (request, reply) => {
    const skillId = param(request, 'skillId');
    const agent = store.agents(request.userId).find(item => getSkill(store, request.userId, item.id, skillId));
    if (!agent) return reply.code(404).send({ error: 'Skill not found' });
    deleteSkill(store, request.userId, agent.id, skillId);
    return { ok: true };
  });
  app.delete('/api/memories/:memoryId', secured, async request => {
    store.deleteMemory(request.userId, param(request, 'memoryId'));
    return { ok: true };
  });

  app.patch('/api/routines/:routineId', secured, async (request, reply) => {
    const enabled = body(request.body).enabled;
    if (typeof enabled !== 'boolean') return reply.code(400).send({ error: 'Invalid enabled value' });
    const routine = updateRoutine(store, request.userId, param(request, 'routineId'), { enabled });
    return routine ? { routine: webRoutine(routine) } : reply.code(404).send({ error: 'Routine not found' });
  });
  app.post('/api/routines/:routineId/run', secured, async (request, reply) => {
    const routine = getRoutine(store, request.userId, param(request, 'routineId'));
    if (!routine) return reply.code(404).send({ error: 'Routine not found' });
    const task = store.createTask(request.userId, routine.agentId, routine.prompt);
    harness.enqueue(task.id);
    return { ok: true };
  });
  app.delete('/api/routines/:routineId', secured, async (request, reply) => {
    return deleteRoutine(store, request.userId, param(request, 'routineId')) ? { ok: true } : reply.code(404).send({ error: 'Routine not found' });
  });

  app.get('/api/tasks', secured, async request => ({ tasks: store.tasks(request.userId).map(webTask) }));
  app.get('/api/bots/:botId/tasks', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    return agent ? { tasks: store.tasks(request.userId).filter(task => task.agentId === agent.id).map(webTask) } : undefined;
  });
  app.get('/api/bots/:botId/files', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const files = store.tasks(request.userId).filter(task => task.agentId === agent.id)
      .flatMap(task => store.artifacts(request.userId, task.id).filter(file => file.kind === 'output')
        .map(file => ({ name: `${file.id}/${file.name}`, size: file.size, modifiedAt: timestamp(file.createdAt) ?? Date.now(), isDir: false })));
    return { status: 'ok', path: '', files };
  });
  app.post('/api/bots/:botId/files/download', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const artifactId = String(body(request.body).path ?? '').split('/')[0];
    const artifact = store.artifact(request.userId, artifactId);
    if (!artifact) return reply.code(404).send({ error: 'File not found' });
    return { url: `/api/artifacts/${artifact.id}/download` };
  });
  app.get('/api/artifacts/:artifactId/download', secured, async (request, reply) => {
    const artifact = store.artifact(request.userId, param(request, 'artifactId'));
    if (!artifact) return reply.code(404).send({ error: 'File not found' });
    return reply.type(artifact.mimeType).header('content-disposition', `attachment; filename="download"; filename*=UTF-8''${encodeURIComponent(artifact.name)}`)
      .send(artifact.kind === 'input' ? Buffer.from(artifact.content, 'base64') : artifact.content);
  });

  app.get('/api/computer', secured, async () => ({ computer: computer() }));
  app.post('/api/computer/ensure', secured, async () => ({ computer: computer() }));
  app.post('/api/computer/suspend', secured, async () => ({ computer: computer() }));
  app.get('/api/computer/details', secured, async () => ({ computer: computer(), screens: [], hibernation: { idleMinutes: 0, viewers: 0, dryRun: true } }));
  app.get('/api/apps', secured, async () => ({ apps: [], connected: [], connectedApps: [], categories: [], total: 0 }));
  app.get('/api/policies', secured, async () => ({ policies: [] }));
  app.get('/api/voice/options', secured, async () => ({ voices: [], languages: [], speeds: [0.8, 1, 1.2] }));
  app.post('/api/voice/session', secured, async (_request, reply) => reply.code(501).send({ error: 'Voice chat is not configured in ANU.' }));
  app.post('/api/voice/preview', secured, async (_request, reply) => reply.code(501).send({ error: 'Voice preview is not configured in ANU.' }));
  app.post('/api/voice/stt', secured, async (_request, reply) => reply.code(501).send({ error: 'Dictation is not configured in ANU.' }));
  app.post('/api/rooms', secured, async (_request, reply) => reply.code(501).send({ error: 'Group chats are not available in ANU yet.' }));
  app.post('/api/apps/:slug/connect', secured, async (_request, reply) => reply.code(501).send({ error: 'External app connections are not configured in ANU.' }));
}

const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
};

export function serveReact(app: FastifyInstance, webRoot: string) {
  app.setNotFoundHandler(async (request, reply) => {
    if (request.url.startsWith('/api/') || request.url.startsWith('/v1/') || request.url === '/health') {
      return reply.code(404).send({ error: 'NOT_FOUND' });
    }
    if (!['GET', 'HEAD'].includes(request.method)) return reply.code(404).send({ error: 'NOT_FOUND' });
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const candidate = resolve(webRoot, `.${pathname}`);
    if (candidate !== webRoot && !candidate.startsWith(`${webRoot}${sep}`)) return reply.code(400).send({ error: 'INVALID_PATH' });
    let file = candidate;
    try {
      const info = await stat(file);
      if (!info.isFile()) throw new Error('NOT_FILE');
    } catch {
      if (extname(pathname)) return reply.code(404).send({ error: 'NOT_FOUND' });
      file = resolve(webRoot, 'index.html');
    }
    try {
      await stat(file);
      return reply.type(mime[extname(file)] ?? 'application/octet-stream')
        .header('cache-control', file.endsWith('index.html') ? 'no-cache' : 'public, max-age=3600')
        .send(createReadStream(file));
    } catch {
      return reply.code(503).send({ error: 'React build not found. Run npm run build.' });
    }
  });
}
