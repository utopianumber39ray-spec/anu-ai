import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import cors from '@fastify/cors';
import { createHash, randomBytes } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AgentInput, AgentShape, AttachmentInput, Bootstrap, Message, RoutineInput, SearchResults, Settings, TaskDetail } from '@anu/shared';
import { Store } from './db.js';
import { Harness } from './harness.js';
import { HostServices } from './host.js';
import { Sandbox, type SandboxMode } from './harness/sandbox.js';
import { CurrentEngine, type AgentEngine } from './harness/engine.js';
import { DshEngine, dshConfigFromEnv } from './harness/dsh-engine.js';
import { conversationMessages, createConversation, exportConversation, getConversation, listConversations, updateConversation } from './conversations.js';
import { createSkill, deleteSkill, getSkill, listSkills, updateSkill } from './skills.js';
import { deleteRoutine, getRoutine, listRoutines, RoutineScheduler, runRoutine as runRoutineRecord, updateRoutine } from './routines.js';
import { registerWebRoutes, serveReact } from './web.js';
import { WorkspaceFiles } from './workspace.js';
import { ComputerGateway } from './computer.js';

const allowedTools = new Set(['notes', 'planner', 'calculator', 'files', 'web']);
const shapes = new Set(['orb', 'pebble', 'arch', 'bloom', 'cube', 'spark', 'circle', 'triangle', 'diamond', 'pentagon', 'octagon', 'semicircle', 'trapezoid', 'parallelogram', 'ring', 'cross', 'prism', 'hourglass', 'rounded', 'hex', 'oval', 'capsule', 'shield', 'crystal', 'kite', 'hexa', 'flurry', 'sprig', 'stella', 'wisp', 'rime', 'cairn', 'gem', 'lynx']);
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

export interface AppOptions {
  dbPath?: string;
  workspaceRoot?: string;
  env?: NodeJS.ProcessEnv;
  taskTimeoutMs?: number;
  concurrency?: number;
  sandboxMode?: SandboxMode;
  agentEngine?: 'current' | 'dsh';
  webRoot?: string;
}

declare module 'fastify' {
  interface FastifyRequest { userId: string }
}

export async function createApp(options: AppOptions = {}) {
  const env = options.env ?? process.env;
  const store = new Store(options.dbPath ?? resolve('data/anu.db'));
  const host = new HostServices(env);
  const sandbox = new Sandbox(
    options.workspaceRoot ?? resolve(options.dbPath ?? 'data/workspaces', '..', 'workspaces'),
    options.taskTimeoutMs ?? duration(env.ANU_TASK_TIMEOUT_MS, 15 * 60_000),
    options.sandboxMode ?? 'auto',
  );
  const engineName = options.agentEngine ?? env.ANU_AGENT_ENGINE ?? 'current';
  if (engineName !== 'current' && engineName !== 'dsh') throw new Error('INVALID_AGENT_ENGINE');
  const engine: AgentEngine = engineName === 'dsh'
    ? new DshEngine(sandbox, dshConfigFromEnv(env))
    : new CurrentEngine(sandbox);
  const harness = new Harness(store, engine, host, options.concurrency ?? 2);
  console.log('ANU_AGENT_ENGINE', engineName);
  harness.recover();
  const runRoutineTask = (routine: RoutineInput & { id: string; userId: string; agentId: string }) => {
    if (!store.agent(routine.userId, routine.agentId)) return null;
    const conversation = store.defaultConversation(routine.userId, routine.agentId);
    const task = store.createTask(routine.userId, routine.agentId, routine.prompt, [], conversation.id);
    harness.enqueue(task.id);
    return task;
  };
  const routines = new RoutineScheduler({ store, run: runRoutineTask });
  routines.start();
  const workspaceFiles = new WorkspaceFiles(sandbox);
  const computerGateway = new ComputerGateway(env);
  const app = Fastify({ logger: false, bodyLimit: 36_000_000 });
  app.decorateRequest('userId', '');
  await app.register(cors, { origin: true, methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'] });
  app.addHook('onClose', async () => {
    routines.stop();
    computerGateway.close();
    await harness.close();
    store.close();
  });

  const auth = async (request: FastifyRequest, reply: FastifyReply) => {
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const userId = token ? store.sessionUser(hash(token)) : null;
    if (!userId) return reply.code(401).send({ error: 'UNAUTHORIZED' });
    request.userId = userId;
  };
  const bootstrap = (userId: string): Bootstrap => ({
    user: store.user(userId)!,
    agents: store.agents(userId),
    tasks: store.tasks(userId),
    settings: store.settings(userId),
    runtime: { mode: sandbox.mode, model: host.modelName ?? 'local' },
  });
  const detail = (userId: string, taskId: string): TaskDetail | null => {
    const task = store.task(userId, taskId);
    return task ? {
      ...task,
      events: store.events(userId, taskId),
      artifacts: store.artifacts(userId, taskId).filter(file => file.kind === 'output'),
      attachments: store.artifacts(userId, taskId).filter(file => file.kind === 'input'),
      messages: store.taskMessages(userId, taskId),
    } : null;
  };
  const param = (request: FastifyRequest, name: string) =>
    String((request.params as Record<string, unknown>)[name] ?? '');

  app.get('/health', async () => ({
    ok: true,
    runtime: { mode: sandbox.mode, model: host.modelEnabled ? host.modelName : 'local' },
  }));
  app.post('/v1/session', async (request, reply) => {
    const name = stringValue(object(request.body).name ?? 'صديق ANU', 60);
    if (!name) throw new Error('INVALID_NAME');
    const user = store.createUser(name);
    const token = randomBytes(32).toString('base64url');
    store.createSession(user.id, hash(token));
    store.createAgent(user.id, {
      name: 'أنو', role: 'مساعد شخصي لإنجاز المهام',
      instructions: 'استخدم الأدوات المناسبة وأنشئ نتيجة عملية قابلة للحفظ. لا تدّع بحثًا لم تنفذه.',
      personality: 'هادئ', color: '#14C16F', shape: 'rounded',
      tools: ['notes', 'planner', 'calculator', 'files', 'web'], isPrimary: true,
    });
    return reply.code(201).send({ token, bootstrap: bootstrap(user.id) });
  });
  app.get('/v1/bootstrap', { preHandler: auth }, async request => bootstrap(request.userId));

  app.get('/v1/agents', { preHandler: auth }, async request => ({ agents: store.agents(request.userId) }));
  app.post('/v1/agents', { preHandler: auth }, async (request, reply) => {
    const agent = store.createAgent(request.userId, agentInput(request.body));
    return reply.code(201).send(agent);
  });
  app.get('/v1/agents/:agentId', { preHandler: auth }, async (request, reply) => {
    const agent = store.agent(request.userId, param(request, 'agentId'));
    if (!agent) return reply.code(404).send({ error: 'NOT_FOUND' });
    return {
      agent,
      memories: store.memories(request.userId, agent.id),
      messages: store.messages(request.userId, agent.id),
    };
  });
  app.patch('/v1/agents/:agentId', { preHandler: auth }, async (request, reply) => {
    const agent = store.agent(request.userId, param(request, 'agentId'));
    if (!agent) return reply.code(404).send({ error: 'NOT_FOUND' });
    const body = object(request.body);
    const input = agentInput({ ...agent, ...body });
    return store.updateAgent(request.userId, agent.id, {
      ...input,
      isPrimary: typeof body.isPrimary === 'boolean' ? body.isPrimary : agent.isPrimary,
      pinned: typeof body.pinned === 'boolean' ? body.pinned : agent.pinned,
    });
  });
  app.post('/v1/agents/:agentId/duplicate', { preHandler: auth }, async (request, reply) => {
    const agent = store.duplicateAgent(request.userId, param(request, 'agentId'));
    return agent ?? reply.code(404).send({ error: 'NOT_FOUND' });
  });
  app.post('/v1/agents/:agentId/archive', { preHandler: auth }, async (request, reply) => {
    const agentId = param(request, 'agentId');
    if (!store.agent(request.userId, agentId)) return reply.code(404).send({ error: 'NOT_FOUND' });
    store.archiveAgent(request.userId, agentId);
    return { ok: true };
  });
  app.get('/v1/agents/:agentId/messages', { preHandler: auth }, async (request, reply) => {
    const agentId = param(request, 'agentId');
    if (!store.agent(request.userId, agentId)) return reply.code(404).send({ error: 'NOT_FOUND' });
    const conversationId = String((request.query as Record<string, unknown>).conversationId ?? '');
    if (conversationId) {
      const messages = conversationMessages(store, request.userId, conversationId, agentId);
      return messages ? { messages } : reply.code(404).send({ error: 'NOT_FOUND' });
    }
    return { messages: store.messages(request.userId, agentId) };
  });
  app.get('/v1/agents/:agentId/conversations', { preHandler: auth }, async (request, reply) => {
    const agentId = param(request, 'agentId');
    if (!store.agent(request.userId, agentId)) return reply.code(404).send({ error: 'NOT_FOUND' });
    return { conversations: listConversations(store, request.userId, agentId) };
  });
  app.post('/v1/agents/:agentId/conversations', { preHandler: auth }, async (request, reply) => {
    const agentId = param(request, 'agentId');
    if (!store.agent(request.userId, agentId)) return reply.code(404).send({ error: 'NOT_FOUND' });
    return reply.code(201).send(createConversation(store, request.userId, agentId, object(request.body ?? {})));
  });
  app.get('/v1/conversations/:conversationId', { preHandler: auth }, async (request, reply) => {
    const conversationId = param(request, 'conversationId');
    const conversation = getConversation(store, request.userId, conversationId);
    if (!conversation) return reply.code(404).send({ error: 'NOT_FOUND' });
    return { conversation, messages: conversationMessages(store, request.userId, conversationId) };
  });
  app.patch('/v1/conversations/:conversationId', { preHandler: auth }, async (request, reply) => {
    const conversation = updateConversation(store, request.userId, param(request, 'conversationId'), object(request.body));
    return conversation ?? reply.code(404).send({ error: 'NOT_FOUND' });
  });
  app.get('/v1/conversations/:conversationId/export', { preHandler: auth }, async (request, reply) => {
    const query = object(request.query);
    const format = query.format === 'text' ? 'text' : 'markdown';
    const exported = exportConversation(store, request.userId, param(request, 'conversationId'), format);
    if (!exported) return reply.code(404).send({ error: 'NOT_FOUND' });
    return reply.type(exported.contentType)
      .header('content-disposition', `attachment; filename="conversation"; filename*=UTF-8''${encodeURIComponent(exported.filename)}`)
      .send(exported.content);
  });
  app.get('/v1/agents/:agentId/skills', { preHandler: auth }, async (request, reply) => {
    const agentId = param(request, 'agentId');
    if (!store.agent(request.userId, agentId)) return reply.code(404).send({ error: 'NOT_FOUND' });
    return { skills: listSkills(store, request.userId, agentId) };
  });
  app.post('/v1/agents/:agentId/skills', { preHandler: auth }, async (request, reply) => {
    const agentId = param(request, 'agentId');
    if (!store.agent(request.userId, agentId)) return reply.code(404).send({ error: 'NOT_FOUND' });
    return reply.code(201).send(createSkill(store, request.userId, agentId, request.body));
  });
  app.patch('/v1/skills/:skillId', { preHandler: auth }, async (request, reply) => {
    const skillId = param(request, 'skillId');
    const row = store.db.prepare('SELECT agent_id FROM skills WHERE id=? AND user_id=?').get(skillId, request.userId);
    if (!row) return reply.code(404).send({ error: 'NOT_FOUND' });
    return updateSkill(store, request.userId, String(row.agent_id), skillId, request.body);
  });
  app.delete('/v1/skills/:skillId', { preHandler: auth }, async (request, reply) => {
    const skillId = param(request, 'skillId');
    const row = store.db.prepare('SELECT agent_id FROM skills WHERE id=? AND user_id=?').get(skillId, request.userId);
    if (!row) return reply.code(404).send({ error: 'NOT_FOUND' });
    deleteSkill(store, request.userId, String(row.agent_id), skillId);
    return { ok: true };
  });
  app.get('/v1/agents/:agentId/routines', { preHandler: auth }, async (request, reply) => {
    const agentId = param(request, 'agentId');
    if (!store.agent(request.userId, agentId)) return reply.code(404).send({ error: 'NOT_FOUND' });
    return { routines: listRoutines(store, request.userId, agentId) };
  });
  app.patch('/v1/routines/:routineId', { preHandler: auth }, async (request, reply) => {
    const routine = updateRoutine(store, request.userId, param(request, 'routineId'), object(request.body));
    return routine ?? reply.code(404).send({ error: 'NOT_FOUND' });
  });
  app.delete('/v1/routines/:routineId', { preHandler: auth }, async (request, reply) => {
    if (!getRoutine(store, request.userId, param(request, 'routineId'))) return reply.code(404).send({ error: 'NOT_FOUND' });
    deleteRoutine(store, request.userId, param(request, 'routineId'));
    return { ok: true };
  });
  app.post('/v1/routines/:routineId/run', { preHandler: auth }, async (request, reply) => {
    const task = runRoutineRecord(store, request.userId, param(request, 'routineId'), runRoutineTask);
    return task ?? reply.code(404).send({ error: 'NOT_FOUND' });
  });
  app.get('/v1/agents/:agentId/memories', { preHandler: auth }, async (request, reply) => {
    const agentId = param(request, 'agentId');
    if (!store.agent(request.userId, agentId)) return reply.code(404).send({ error: 'NOT_FOUND' });
    return { memories: store.memories(request.userId, agentId) };
  });
  app.post('/v1/agents/:agentId/memories', { preHandler: auth }, async (request, reply) => {
    const agentId = param(request, 'agentId');
    if (!store.agent(request.userId, agentId)) return reply.code(404).send({ error: 'NOT_FOUND' });
    const content = stringValue(object(request.body).content, 1000);
    if (!content) throw new Error('INVALID_MEMORY');
    return reply.code(201).send(store.addMemory(request.userId, agentId, content));
  });
  app.delete('/v1/agents/:agentId/memories/:memoryId', { preHandler: auth }, async (request, reply) => {
    const agentId = param(request, 'agentId');
    const memoryId = param(request, 'memoryId');
    if (!store.agent(request.userId, agentId)) return reply.code(404).send({ error: 'NOT_FOUND' });
    const memory = store.memories(request.userId, agentId).find(item => item.id === memoryId);
    if (!memory) return reply.code(404).send({ error: 'NOT_FOUND' });
    store.deleteMemory(request.userId, memory.id);
    return { ok: true };
  });

  app.get('/v1/tasks', { preHandler: auth }, async request => ({ tasks: store.tasks(request.userId) }));
  app.post('/v1/tasks', { preHandler: auth }, async (request, reply) => {
    const body = object(request.body);
    const agentId = String(body.agentId ?? '');
    const goal = stringValue(body.goal, 5000);
    const attachments = attachmentInputs(body.attachments);
    if (!agentId || (!goal && !attachments.length)) throw new Error('INVALID_TASK');
    if (!store.agent(request.userId, agentId)) return reply.code(404).send({ error: 'NOT_FOUND' });
    const conversationId = body.conversationId === undefined ? undefined : stringValue(body.conversationId, 120);
    const task = store.createTask(request.userId, agentId, goal, attachments, conversationId);
    harness.enqueue(task.id);
    return reply.code(201).send(task);
  });
  app.get('/v1/tasks/:taskId', { preHandler: auth }, async (request, reply) => {
    const task = detail(request.userId, param(request, 'taskId'));
    return task ?? reply.code(404).send({ error: 'NOT_FOUND' });
  });
  app.post('/v1/tasks/:taskId/cancel', { preHandler: auth }, async (request, reply) => {
    const task = store.task(request.userId, param(request, 'taskId'));
    if (!task) return reply.code(404).send({ error: 'NOT_FOUND' });
    harness.cancel(task.id);
    return store.task(request.userId, task.id);
  });
  app.get('/v1/artifacts/:artifactId', { preHandler: auth }, async (request, reply) => {
    const artifact = store.artifact(request.userId, param(request, 'artifactId'));
    return artifact ?? reply.code(404).send({ error: 'NOT_FOUND' });
  });
  app.get('/v1/tasks/:taskId/artifacts/:artifactId/download', { preHandler: auth }, async (request, reply) => {
    const taskId = param(request, 'taskId');
    const task = store.task(request.userId, taskId);
    if (!task) return reply.code(404).send({ error: 'NOT_FOUND' });
    const artifact = store.artifacts(request.userId, taskId).find(item => item.id === param(request, 'artifactId'));
    if (!artifact) return reply.code(404).send({ error: 'NOT_FOUND' });
    return reply.type(artifact.mimeType)
      .header('content-disposition', `attachment; filename="download"; filename*=UTF-8''${encodeURIComponent(artifact.name)}`)
      .send(artifact.kind === 'input' ? Buffer.from(artifact.content, 'base64') : artifact.content);
  });

  app.get('/v1/search', { preHandler: auth }, async request => {
    const query = stringValue((request.query as Record<string, unknown>).q, 120).toLocaleLowerCase();
    const empty: SearchResults = { agents: [], conversations: [], messages: [], tasks: [] };
    if (!query) return empty;
    const agents = store.agents(request.userId);
    const includes = (value: string) => value.toLocaleLowerCase().includes(query);
    const messages: Message[] = agents.flatMap(agent => store.messages(request.userId, agent.id))
      .filter(message => includes(message.content))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt)).slice(0, 20);
    return {
      agents: agents.filter(agent => includes(`${agent.name} ${agent.role}`)).slice(0, 20),
      conversations: agents.flatMap(agent => store.conversations(request.userId, agent.id))
        .filter(conversation => includes(conversation.title)).slice(0, 20),
      messages,
      tasks: store.tasks(request.userId).filter(task => includes(`${task.title} ${task.goal}`)).slice(0, 20),
    } satisfies SearchResults;
  });

  app.patch('/v1/settings', { preHandler: auth }, async request => {
    const body = object(request.body);
    if (body.theme && !['light', 'dark', 'system'].includes(String(body.theme))) throw new Error('INVALID_THEME');
    if (body.language && !['ar', 'en'].includes(String(body.language))) throw new Error('INVALID_LANGUAGE');
    for (const key of ['haptics', 'reducedMotion']) {
      if (body[key] !== undefined && typeof body[key] !== 'boolean') throw new Error('INVALID_SETTING');
    }
    return store.updateSettings(request.userId, body as Partial<Settings>);
  });

  registerWebRoutes(app, store, harness, workspaceFiles, computerGateway);
  serveReact(app, options.webRoot ? resolve(options.webRoot) : fileURLToPath(new URL('../../web/dist', import.meta.url)));

  app.setErrorHandler((error, _request, reply) => {
    if (reply.sent) return;
    const statusCode = typeof error === 'object' && error && 'statusCode' in error ? Number(error.statusCode ?? 400) : 400;
    reply.code(statusCode).send({ error: error instanceof Error ? error.message : String(error) });
  });

  return { app, store, harness, host, sandbox };
}

function duration(value: string | undefined, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 1000 && parsed <= 3_600_000 ? parsed : fallback;
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('INVALID_BODY');
  return value as Record<string, unknown>;
}
function stringValue(value: unknown, max: number) {
  return String(value ?? '').trim().slice(0, max);
}
function param(request: FastifyRequest, name: string) {
  return String((request.params as Record<string, unknown>)[name] ?? '');
}
export function attachmentInputs(value: unknown): AttachmentInput[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 10) throw new Error('INVALID_ATTACHMENTS');
  let total = 0;
  return value.map(item => {
    const body = object(item);
    const name = String(body.name ?? '').normalize('NFC');
    const mimeType = String(body.mimeType ?? 'application/octet-stream').toLowerCase();
    const base64 = String(body.base64 ?? '');
    if (!name || name.length > 120 || /[/\\\0]/.test(name) || name.includes('..') || name.startsWith('.')) throw new Error('INVALID_FILE_NAME');
    if (!/^[a-z0-9][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+-]*$/.test(mimeType) || ['text/html', 'image/svg+xml'].includes(mimeType)) throw new Error('FILE_TYPE_NOT_ALLOWED');
    if (!base64 || base64.length > 14_000_000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(base64) || base64.length % 4 !== 0) throw new Error('INVALID_FILE_CONTENT');
    const bytes = Buffer.from(base64, 'base64');
    if (!bytes.length || bytes.length > 10 * 1024 * 1024 || bytes.toString('base64') !== base64) throw new Error('INVALID_FILE_CONTENT');
    total += bytes.length;
    if (total > 25 * 1024 * 1024) throw new Error('ATTACHMENTS_TOO_LARGE');
    return { name, mimeType, base64 };
  });
}

function agentInput(value: unknown): AgentInput {
  const body = object(value);
  const name = stringValue(body.name, 60);
  const role = stringValue(body.role, 160);
  const instructions = stringValue(body.instructions ?? 'ساعد المستخدم وأنجز المطلوب بوضوح.', 2000);
  const personality = stringValue(body.personality ?? 'هادئ ودقيق', 80);
  const color = String(body.color ?? '#537b68');
  const shape = String(body.shape ?? 'orb') as AgentShape;
  const tools = [...new Set(Array.isArray(body.tools) ? body.tools.map(String) : ['notes', 'planner', 'calculator', 'files', 'web'])];
  if (!name || name.length > 60 || !role) throw new Error('INVALID_AGENT');
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw new Error('INVALID_COLOR');
  if (!shapes.has(shape)) throw new Error('INVALID_SHAPE');
  if (tools.some(tool => !allowedTools.has(tool))) throw new Error('INVALID_TOOL');
  return { name, role, instructions, personality, color, shape, tools };
}
