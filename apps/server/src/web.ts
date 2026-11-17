import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { createHash, randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { type Agent, type Message, type Reaction, type ReactionEmoji, type Routine, type Skill, type Task } from '@anu/shared';
import type { Store } from './db.js';
import type { Harness } from './harness.js';
import { createSkill, deleteSkill, getSkill, listSkills, updateSkill } from './skills.js';
import { deleteRoutine, getRoutine, listRoutines, updateRoutine } from './routines.js';
import { attachmentInputs } from './app.js';
import type { WorkspaceFiles } from './workspace.js';
import type { ComputerGateway } from './computer.js';

const COOKIE = 'anu_session';
const shapes = new Set(['hexa', 'flurry', 'sprig', 'stella', 'wisp', 'rime', 'cairn', 'bloom', 'gem', 'lynx']);
const legacyShapes: Record<string, string> = {
  orb: 'hexa', blob: 'flurry', egg: 'wisp', cloud: 'flurry', circle: 'hexa',
  pebble: 'cairn', bean: 'hexa', squircle: 'hexa', square: 'hexa', pentagon: 'stella',
  rounded: 'hexa', oval: 'hexa', hex: 'hexa', arch: 'wisp', dome: 'wisp', house: 'gem',
  shield: 'gem', semicircle: 'wisp', flower: 'bloom', clover: 'bloom', cube: 'hexa',
  prism: 'gem', crystal: 'gem', spark: 'rime', sparkle: 'rime', star: 'stella', cross: 'rime',
  tablet: 'hexa', capsule: 'hexa', cylinder: 'cairn', teardrop: 'sprig', leaf: 'sprig', wedge: 'gem', heart: 'bloom',
  triangle: 'gem', trapezoid: 'gem', parallelogram: 'gem', ring: 'bloom', hourglass: 'gem', diamond: 'gem', octagon: 'rime', kite: 'gem',
};
const colors: Record<string, string> = {
  black: '#000000', brown: '#A06B39', red: '#FB2B3E', orange: '#FD690F', yellow: '#F59312', green: '#14C16F',
  cyan: '#13B7A2', blue: '#1E86FC', violet: '#8F59F9', magenta: '#F93498', gray: '#959595',
};

interface AppCatalogEntry {
  slug: string;
  name: string;
  logo?: string;
  icon?: string;
  tile?: string;
  description: string;
  categories: string[];
  managedAuth: boolean;
  noAuth: boolean;
  connected: boolean;
  available: boolean;
}

// Only list what this deployment can actually do. Built-in skills are marked
// `noAuth` and shown as "مدمج"; external apps are listed with their real logos
// but marked unavailable until OAuth credentials are configured on the server.
const APP_CATALOG: AppCatalogEntry[] = [
  { slug: 'web-search', name: 'البحث في الويب', icon: 'search', description: 'بحث حقيقي عبر محرك البحث المهيّأ على الخادم.', categories: ['productivity'], managedAuth: false, noAuth: true, connected: false, available: true },
  { slug: 'workspace-files', name: 'ملفات مساحة العمل', icon: 'file', description: 'قراءة الملفات وكتابتها وإرفاقها في المحادثة.', categories: ['productivity', 'developer tools'], managedAuth: false, noAuth: true, connected: false, available: true },
  { slug: 'calculator', name: 'الحاسبة', icon: 'calculator', description: 'حساب التعبيرات الرياضية بدقة.', categories: ['productivity'], managedAuth: false, noAuth: true, connected: false, available: true },
  { slug: 'task-scheduling', name: 'المهام والجدولة', icon: 'tasks', description: 'تسجيل المهام المجدولة وتذكيرك في وقتها.', categories: ['productivity'], managedAuth: false, noAuth: true, connected: false, available: true },
  { slug: 'message-reactions', name: 'تفاعل الرسائل', icon: 'smile', description: 'تفاعل الوكيل برمز تعبيري على رسالة محددة.', categories: ['communication'], managedAuth: false, noAuth: true, connected: false, available: true },
  { slug: 'voice-call', name: 'المكالمات الصوتية', icon: 'phone', description: 'إملاء صوتي ومكالمة داخل المتصفح.', categories: ['communication'], managedAuth: false, noAuth: true, connected: false, available: true },
  { slug: 'notion', name: 'Notion', logo: '/assets/apps/notion.png', description: 'مستندات وقواعد معرفة.', categories: ['productivity', 'documents'], managedAuth: true, noAuth: false, connected: false, available: false },
  { slug: 'linear', name: 'Linear', logo: '/assets/apps/linear.png', description: 'تتبّع المهام والمشكلات.', categories: ['productivity', 'developer tools'], managedAuth: true, noAuth: false, connected: false, available: false },
  { slug: 'google-docs', name: 'Google Docs', logo: '/assets/apps/google-docs.png', description: 'مستندات جوجل.', categories: ['productivity', 'documents'], managedAuth: true, noAuth: false, connected: false, available: false },
  { slug: 'google-sheets', name: 'Google Sheets', logo: '/assets/apps/google-sheets.png', description: 'جداول بيانات جوجل.', categories: ['productivity', 'documents'], managedAuth: true, noAuth: false, connected: false, available: false },
  { slug: 'dropbox', name: 'Dropbox', logo: '/assets/apps/dropbox.png', description: 'تخزين الملفات ومشاركتها.', categories: ['productivity'], managedAuth: true, noAuth: false, connected: false, available: false },
  { slug: 'canva', name: 'Canva', logo: '/assets/apps/canva.png', description: 'تصميم الصور والمنشورات.', categories: ['images & design'], managedAuth: true, noAuth: false, connected: false, available: false },
  { slug: '1password', name: '1Password', logo: '/assets/apps/1password.svg', tile: '#0572EC', description: 'إدارة كلمات المرور.', categories: ['security & identity tools'], managedAuth: true, noAuth: false, connected: false, available: false },
  { slug: 'atlassian', name: 'Atlassian', logo: '/assets/apps/atlassian.png', description: 'Jira وConfluence.', categories: ['developer tools'], managedAuth: true, noAuth: false, connected: false, available: false },
  { slug: 'cursor', name: 'Cursor', logo: '/assets/apps/cursor-team-kit.png', description: 'محرر أكواد بالذكاء الاصطناعي.', categories: ['developer tools'], managedAuth: true, noAuth: false, connected: false, available: false },
];
const timestamp = (value: string | null) => value ? Date.parse(value) : null;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const body = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const param = (request: FastifyRequest, name: string) => String((request.params as Record<string, unknown>)[name] ?? '');
const cookieToken = (cookieHeader?: string) => {
  for (const part of String(cookieHeader ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === COOKIE) return rest.join('=');
  }
  return '';
};
const requestToken = (request: FastifyRequest) => {
  const header = request.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7).trim() : cookieToken(request.headers.cookie);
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
    isPrimary: agent.isPrimary, pinned: agent.pinned,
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
    botId, isRunning: !!task, activity: task ? { kind: /الحاسوب|شاشة الكمبيوتر|سطح المكتب/.test(task.currentStep) ? 'on_its_computer' : 'working', detail: task.currentStep, since: startedAt ?? Date.now() } : null,
    awaiting: task?.status === 'failed' ? { reason: task.error ?? 'فشلت المهمة', since: timestamp(task.updatedAt) ?? Date.now() } : null,
    startedAt,
  };
}

function webRoutine(routine: Routine) {
  return {
    id: routine.id, botId: routine.agentId, name: routine.name, prompt: routine.prompt,
    schedule: routine.schedule, timezone: routine.timezone, enabled: routine.enabled,
    nextRunAt: timestamp(routine.nextRunAt), lastRunAt: timestamp(routine.lastRunAt),
    description: routine.schedule === 'once' ? 'مرة واحدة' : routine.schedule === 'hourly' ? 'كل ساعة' : `${routine.schedule === 'daily' ? 'يومياً' : 'أسبوعياً'} في ${routine.time}`,
  };
}

function webTask(task: Task) {
  return {
    id: task.id, botId: task.agentId, conversationId: task.conversationId, title: task.title,
    state: task.status === 'failed' ? 'needs_input' : ['completed', 'cancelled'].includes(task.status) ? 'done' : 'working',
    note: task.result ?? task.error ?? task.currentStep, updatedAt: timestamp(task.updatedAt) ?? Date.now(),
    mode: task.mode, goalAttempt: task.goalAttempt, maxGoalAttempts: task.maxGoalAttempts,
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
  const reactionsByMessage = new Map<string, Reaction[]>();
  for (const reaction of store.reactionsForConversation(userId, conversation.id)) {
    if (reaction.actor !== 'agent') continue;
    const list = reactionsByMessage.get(reaction.messageId) ?? [];
    list.push(reaction);
    reactionsByMessage.set(reaction.messageId, list);
  }
  const entries = [
    ...messages.map(item => ({ ...item, kind: 'message' as const })),
    ...events.map(item => ({ ...item, kind: 'event' as const })),
  ].sort((a, b) => a.at - b.at || a.kind.localeCompare(b.kind));
  const rows = entries.map((entry, index) => {
    const common = { botId, generation, seq: index + 1, updatedSeq: entry.at, createdAt: entry.at };
    if (entry.kind === 'message') {
      const message: Message = entry.message;
      const attachments = message.taskId ? store.artifacts(userId, message.taskId).filter(file => file.kind === (message.role === 'user' ? 'input' : 'output'))
        .map(file => ({ id: file.id, name: file.name, mimeType: file.mimeType, size: file.size })) : [];
      const ownReactions = reactionsByMessage.get(message.id) ?? [];
      const grouped = ownReactions.reduce<Record<string, { emoji: ReactionEmoji; count: number; mine: boolean; byAgent: boolean }>>((acc, reaction) => {
        const group = acc[reaction.emoji] ?? { emoji: reaction.emoji, count: 0, mine: false, byAgent: false };
        group.count += 1;
        if (reaction.actor === 'user' && reaction.userId === userId) group.mine = true;
        if (reaction.actor === 'agent') group.byAgent = true;
        acc[reaction.emoji] = group;
        return acc;
      }, {});
      const reactions = Object.values(grouped);
      const replied = message.replyTo ? store.message(userId, message.replyTo) : null;
      const replyTo = replied ? { id: replied.id, role: replied.role === 'user' ? 'user' as const : 'assistant' as const, text: replied.content.slice(0, 240) } : undefined;
      const reactionAt = ownReactions.reduce((max, reaction) => Math.max(max, timestamp(reaction.createdAt) ?? 0), 0);
      return { ...common, updatedSeq: Math.max(entry.at, reactionAt), kind: 'message', body: {
        type: 'message', role: message.role === 'user' ? 'user' : 'assistant', text: message.content, id: message.id,
        ...(replyTo ? { replyTo } : {}), ...(reactions.length ? { reactions } : {}), ...(attachments.length ? { attachments } : {}),
        ...(message.citations?.length ? { citations: message.citations } : {}),
      } };
    }
    return { ...common, kind: 'tool-call', body: {
      type: 'tool-call', callId: entry.event.id, name: entry.event.kind, label: entry.event.title,
      status: entry.event.status === 'active' ? 'running' : entry.event.status === 'error' ? 'error' : 'done', summary: entry.event.detail,
    } };
  });
  return { generation, conversationId: conversation.id, rows };
}

function requireAgent(store: Store, request: FastifyRequest, reply: FastifyReply) {
  const agent = store.agent(request.userId, param(request, 'botId'));
  if (!agent) reply.code(404).send({ error: 'Bot not found' });
  return agent;
}

export function registerWebRoutes(app: FastifyInstance, store: Store, harness: Harness, workspaceFiles: WorkspaceFiles, computerGateway: ComputerGateway) {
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
      name: 'ANU', role: 'مساعدك الشخصي. امنحه مهمة وسيتابعها حتى إنجازها.',
      instructions: 'استخدم الأدوات المتاحة وأنتج نتيجة عملية. لا تدّعِ عملاً لم تنفذه.',
      personality: 'هادئ ودقيق', color: colors.green, shape: 'rounded', tools: ['notes', 'planner', 'calculator', 'files', 'web'], isPrimary: true,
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
      name, role: job || 'مساعدك الشخصي. امنحه مهمة وسيتابعها حتى إنجازها.',
      instructions: job || 'ساعد المستخدم في إنجاز المهام العملية بوضوح وأمانة.', personality: 'هادئ ودقيق',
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
  app.post('/api/bots/:botId/goals', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const goal = String(body(request.body).goal ?? '').trim().slice(0, 5000);
    if (!goal) return reply.code(400).send({ error: 'Goal is required' });
    const task = store.createTask(request.userId, agent.id, goal, [], undefined, 'goal');
    harness.enqueue(task.id);
    return reply.code(201).send({ task: webTask(task) });
  });
  app.post('/api/bots/:botId/messages', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const input = body(request.body);
    const attachments = attachmentInputs(input.attachments);
    const text = String(input.text ?? '').trim().slice(0, 5000) || (attachments.length ? 'راجع الملفات المرفقة' : '');
    if (!text) return reply.code(400).send({ error: 'Message or attachment is required' });
    const goal = text.startsWith('/goal ') ? text.slice(6).trim() : text;
    if (!goal) return reply.code(400).send({ error: 'Goal is required' });
    const replyTo = input.replyTo === undefined || input.replyTo === null || input.replyTo === '' ? null : String(input.replyTo);
    if (replyTo) {
      const target = store.message(request.userId, replyTo);
      if (!target || target.agentId !== agent.id || target.conversationId !== store.defaultConversation(request.userId, agent.id).id) {
        return reply.code(400).send({ error: 'Reply target not found in this conversation' });
      }
    }
    let task;
    try {
      task = store.createTask(request.userId, agent.id, goal, attachments, undefined, text.startsWith('/goal ') ? 'goal' : 'task', replyTo);
    } catch (error) {
      if (error instanceof Error && error.message === 'INVALID_REPLY_TARGET') return reply.code(400).send({ error: 'Reply target not found in this conversation' });
      throw error;
    }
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
    if (input.description !== undefined) patch.role = String(input.description).trim().slice(0, 500) || 'مساعد شخصي';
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
    if (input.description !== undefined) patch.description = String(input.description).trim() || 'مهارة مخصصة';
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

  app.get('/api/routines', secured, async request => ({ routines: listRoutines(store, request.userId).map(webRoutine) }));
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
  app.post('/api/tasks/:taskId/stop', secured, async (request, reply) => {
    const task = store.task(request.userId, param(request, 'taskId'));
    if (!task) return reply.code(404).send({ error: 'Task not found' });
    harness.cancel(task.id);
    return { ok: true };
  });
  app.get('/api/bots/:botId/tasks', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    return agent ? { tasks: store.tasks(request.userId).filter(task => task.agentId === agent.id).map(webTask) } : undefined;
  });
  const attachmentFolder = 'المرفقات';
  const artifactsFor = (userId: string, botId: string) => store.tasks(userId).filter(task => task.agentId === botId)
    .flatMap(task => store.artifacts(userId, task.id));
  app.get('/api/bots/:botId/files', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const path = String((request.query as { path?: string }).path ?? '');
    try {
      if (path === attachmentFolder) return { status: 'ok', path, files: artifactsFor(request.userId, agent.id).map(file => ({ name: `${file.id}/${file.name}`, size: file.size, modifiedAt: timestamp(file.createdAt) ?? Date.now(), isDir: false, mimeType: file.mimeType })) };
      if (path.startsWith(`${attachmentFolder}/`)) return reply.code(400).send({ error: 'INVALID_FILE_PATH' });
      const files = await workspaceFiles.list(request.userId, agent.id, path);
      if (!path && artifactsFor(request.userId, agent.id).length && !files.some(file => file.name === attachmentFolder)) files.unshift({ name: attachmentFolder, size: 0, modifiedAt: Date.now(), isDir: true, mimeType: '' });
      return { status: 'ok', path, files };
    } catch (error) { return reply.code(400).send({ error: error instanceof Error && error.message === 'NOT_A_DIRECTORY' ? 'هذا المسار ليس مجلداً' : 'تعذر فتح هذا المسار' }); }
  });
  app.post('/api/bots/:botId/files/upload', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const input = body(request.body);
    try { return reply.code(201).send({ file: await workspaceFiles.upload(request.userId, agent.id, input.path, input.name, input.base64, input.mimeType) }); }
    catch (error) { const code = (error as NodeJS.ErrnoException).code; return reply.code(code === 'EEXIST' ? 409 : 400).send({ error: code === 'EEXIST' ? 'يوجد ملف بهذا الاسم بالفعل' : 'تعذر رفع الملف؛ تحقق من اسمه وحجمه ومساره' }); }
  });
  app.post('/api/bots/:botId/files/download', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const path = String(body(request.body).path ?? '');
    const segments = path.split('/');
    if (segments[0] === attachmentFolder && segments.length >= 3) {
      const artifact = store.artifact(request.userId, segments[1]);
      const task = artifact ? store.task(request.userId, artifact.taskId) : null;
      if (!artifact || task?.agentId !== agent.id) return reply.code(404).send({ error: 'File not found' });
      return { url: `/api/artifacts/${artifact.id}/download` };
    }
    return { url: `/api/bots/${agent.id}/files/content?path=${encodeURIComponent(path)}` };
  });
  app.get('/api/bots/:botId/files/content', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    const query = request.query as { path?: string; inline?: string };
    try { return await workspaceFiles.download(request.userId, agent.id, query.path, query.inline === '1', reply); }
    catch { return reply.code(404).send({ error: 'File not found' }); }
  });
  app.get('/api/artifacts/:artifactId/download', secured, async (request, reply) => {
    const artifact = store.artifact(request.userId, param(request, 'artifactId'));
    if (!artifact) return reply.code(404).send({ error: 'File not found' });
    const query = request.query as { inline?: string };
    const inline = query.inline === '1' && (/^(?:image|video|audio)\//.test(artifact.mimeType) || artifact.mimeType === 'application/pdf' || artifact.mimeType.startsWith('text/') || artifact.mimeType === 'application/json');
    return reply.type(artifact.mimeType).header('content-disposition', `${inline ? 'inline' : 'attachment'}; filename="download"; filename*=UTF-8''${encodeURIComponent(artifact.name)}`)
      .header('x-content-type-options', 'nosniff')
      .send(artifact.encoding === 'base64' ? Buffer.from(artifact.content, 'base64') : artifact.content);
  });

  app.get('/api/bots/:botId/screenshot', secured, async (request, reply) => {
    const agent = requireAgent(store, request, reply);
    if (!agent) return;
    try {
      const screenshot = await computerGateway.screenshot();
      if (!screenshot) return reply.code(204).send();
      return reply.type(screenshot.mimeType).header('cache-control', 'no-store').send(screenshot.data);
    } catch {
      return reply.code(503).send({ error: 'Computer screenshot is unavailable' });
    }
  });
  app.get('/api/computer', secured, async () => ({ computer: computerGateway.state() }));
  app.post('/api/computer/ensure', secured, async () => ({ computer: computerGateway.state() }));
  app.post('/api/computer/suspend', secured, async () => ({ computer: computerGateway.state() }));
  app.get('/api/computer/details', secured, async () => ({ computer: computerGateway.state(), screens: [], hibernation: { idleMinutes: 0, viewers: 0, dryRun: true } }));
  app.server.on('upgrade', (request, socket, head) => {
    computerGateway.upgrade(request, socket, head, (botId, cookie) => {
      const token = cookieToken(cookie);
      const userId = token ? store.sessionUser(hash(token)) : null;
      return !!userId && !!store.agent(userId, botId);
    });
  });
  app.get('/api/apps', secured, async request => {
    const query = request.query as { search?: string; category?: string };
    const search = String(query.search ?? '').trim().toLowerCase();
    const category = String(query.category ?? '');
    const matches = (app: { name: string; description: string; categories: string[] }) => {
      const haystack = `${app.name} ${app.description}`.toLowerCase();
      return (!search || haystack.includes(search)) && (!category || app.categories.includes(category));
    };
    return {
      apps: APP_CATALOG.filter(matches),
      connected: [],
      connectedApps: [],
      categories: [...new Set(APP_CATALOG.flatMap(app => app.categories))],
      total: APP_CATALOG.length,
    };
  });
  app.get('/api/policies', secured, async () => ({ policies: [] }));
  app.get('/api/voice/options', secured, async () => ({ voices: [], languages: [{ code: 'auto', name: 'اكتشاف تلقائي' }, { code: 'ar', name: 'العربية' }, { code: 'en', name: 'الإنجليزية' }], speeds: [0.8, 1, 1.2] }));
  app.post('/api/voice/session', secured, async (request, reply) => {
    const agent = store.agent(request.userId, String(body(request.body).botId ?? ''));
    if (!agent) return reply.code(404).send({ error: 'Bot not found' });
    return { browser: true, callId: randomBytes(16).toString('base64url') };
  });
  app.post('/api/voice/preview', secured, async (_request, reply) => reply.code(501).send({ error: 'Voice preview is not configured in ANU.' }));
  app.post('/api/voice/stt', secured, async (_request, reply) => reply.code(501).send({ error: 'Dictation is not configured in ANU.' }));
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
