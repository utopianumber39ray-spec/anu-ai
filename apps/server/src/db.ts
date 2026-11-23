import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { Agent, AgentInput, Artifact, AttachmentInput, Citation, Conversation, Memory, Message, Reaction, ReactionEmoji, Settings, Task, TaskEvent, TaskStatus, User } from '@anu/shared';

export const now = () => new Date().toISOString();
export const id = (prefix: string) => `${prefix}_${crypto.randomUUID()}`;

const schema = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL, expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL,
  instructions TEXT NOT NULL, personality TEXT NOT NULL, color TEXT NOT NULL,
  shape TEXT NOT NULL, tools TEXT NOT NULL, is_primary INTEGER NOT NULL DEFAULT 0,
  pinned INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS agents_user_idx ON agents(user_id, archived, created_at);
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, agent_id TEXT NOT NULL,
  title TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  last_message_at TEXT NOT NULL, archived INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS conversations_agent_idx ON conversations(user_id, agent_id, archived, last_message_at DESC);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, agent_id TEXT NOT NULL,
  conversation_id TEXT NOT NULL DEFAULT '', title TEXT NOT NULL, goal TEXT NOT NULL, status TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'task', goal_attempt INTEGER NOT NULL DEFAULT 0, max_goal_attempts INTEGER NOT NULL DEFAULT 12,
  progress INTEGER NOT NULL DEFAULT 0, current_step TEXT NOT NULL DEFAULT '',
  result TEXT, error TEXT, cancel_requested INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, completed_at TEXT
);
CREATE INDEX IF NOT EXISTS tasks_user_idx ON tasks(user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS task_events (
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL, seq INTEGER NOT NULL,
  kind TEXT NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS events_task_idx ON task_events(task_id, seq);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY, task_id TEXT, user_id TEXT NOT NULL, agent_id TEXT NOT NULL,
  conversation_id TEXT NOT NULL DEFAULT '', role TEXT NOT NULL, content TEXT NOT NULL,
  reply_to TEXT, citations TEXT, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS messages_agent_idx ON messages(agent_id, created_at);
CREATE TABLE IF NOT EXISTS reactions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  actor TEXT NOT NULL, emoji TEXT NOT NULL, created_at TEXT NOT NULL,
  UNIQUE(message_id, user_id, actor, emoji)
);
CREATE INDEX IF NOT EXISTS reactions_message_idx ON reactions(message_id);
CREATE TABLE IF NOT EXISTS artifacts (
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL, user_id TEXT NOT NULL,
  name TEXT NOT NULL, mime_type TEXT NOT NULL, content TEXT NOT NULL,
  size INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT 'output',
  encoding TEXT NOT NULL DEFAULT 'text', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, agent_id TEXT NOT NULL,
  content TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'manual', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, agent_id TEXT NOT NULL,
  name TEXT NOT NULL, description TEXT NOT NULL, instructions TEXT NOT NULL,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS skills_agent_idx ON skills(user_id, agent_id, created_at);
CREATE TABLE IF NOT EXISTS routines (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, agent_id TEXT NOT NULL,
  name TEXT NOT NULL, prompt TEXT NOT NULL, schedule TEXT NOT NULL,
  time TEXT NOT NULL, weekday INTEGER NOT NULL DEFAULT 0, timezone TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1, last_run_at TEXT, next_run_at TEXT NOT NULL,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS routines_due_idx ON routines(enabled, next_run_at);
CREATE INDEX IF NOT EXISTS routines_agent_idx ON routines(user_id, agent_id, created_at);
CREATE TABLE IF NOT EXISTS settings (
  user_id TEXT PRIMARY KEY, theme TEXT NOT NULL, language TEXT NOT NULL,
  haptics INTEGER NOT NULL, reduced_motion INTEGER NOT NULL
);
`;

type Row = Record<string, unknown>;
type Params = (string | number | null)[];
const text = (value: unknown) => String(value ?? '');
const bool = (value: unknown) => Number(value) === 1;

function fromAgent(row: Row): Agent {
  return {
    id: text(row.id), userId: text(row.user_id), name: text(row.name), role: text(row.role),
    instructions: text(row.instructions), personality: text(row.personality), color: text(row.color),
    shape: text(row.shape) as Agent['shape'], tools: JSON.parse(text(row.tools)) as string[],
    isPrimary: bool(row.is_primary), pinned: bool(row.pinned), archived: bool(row.archived),
    createdAt: text(row.created_at), updatedAt: text(row.updated_at),
  };
}

function fromConversation(row: Row): Conversation {
  return {
    id: text(row.id), userId: text(row.user_id), agentId: text(row.agent_id), title: text(row.title),
    createdAt: text(row.created_at), updatedAt: text(row.updated_at), lastMessageAt: text(row.last_message_at),
    archived: bool(row.archived),
  };
}

function fromTask(row: Row): Task {
  return {
    id: text(row.id), userId: text(row.user_id), agentId: text(row.agent_id), conversationId: text(row.conversation_id),
    title: text(row.title), goal: text(row.goal), status: text(row.status) as Task['status'], progress: Number(row.progress),
    mode: text(row.mode) === 'goal' ? 'goal' : 'task', goalAttempt: Number(row.goal_attempt ?? 0), maxGoalAttempts: Number(row.max_goal_attempts ?? 12),
    currentStep: text(row.current_step), result: row.result === null ? null : text(row.result),
    error: row.error === null ? null : text(row.error), createdAt: text(row.created_at),
    updatedAt: text(row.updated_at), completedAt: row.completed_at ? text(row.completed_at) : null,
  };
}

function fromEvent(row: Row): TaskEvent {
  return { id: text(row.id), taskId: text(row.task_id), seq: Number(row.seq), kind: text(row.kind) as TaskEvent['kind'],
    title: text(row.title), detail: text(row.detail), status: text(row.status) as TaskEvent['status'], createdAt: text(row.created_at) };
}

function parseCitations(value: unknown): Citation[] | undefined {
  const raw = text(value);
  if (!raw) return undefined;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as Citation[] : undefined;
  } catch {
    return undefined;
  }
}

function fromMessage(row: Row): Message {
  const citations = parseCitations(row.citations);
  return { id: text(row.id), taskId: row.task_id ? text(row.task_id) : null, conversationId: text(row.conversation_id), agentId: text(row.agent_id),
    role: text(row.role) as Message['role'], content: text(row.content), replyTo: row.reply_to ? text(row.reply_to) : null,
    ...(citations?.length ? { citations } : {}), createdAt: text(row.created_at) };
}

function fromReaction(row: Row): Reaction {
  return { id: text(row.id), userId: text(row.user_id), messageId: text(row.message_id),
    actor: text(row.actor) === 'agent' ? 'agent' : 'user', emoji: text(row.emoji) as Reaction['emoji'], createdAt: text(row.created_at) };
}

function fromArtifact(row: Row): Artifact {
  return { id: text(row.id), taskId: text(row.task_id), kind: text(row.kind || 'output') as Artifact['kind'],
    name: text(row.name), mimeType: text(row.mime_type), content: text(row.content),
    encoding: text(row.encoding) === 'base64' ? 'base64' : 'text', size: Number(row.size), createdAt: text(row.created_at) };
}

function fromMemory(row: Row): Memory {
  return { id: text(row.id), agentId: text(row.agent_id), content: text(row.content), source: text(row.source || 'manual') as Memory['source'], createdAt: text(row.created_at) };
}

export class Store {
  readonly db: DatabaseSync;

  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
    this.db.exec(schema);
    this.migrate();
    this.db.exec('CREATE INDEX IF NOT EXISTS tasks_conversation_idx ON tasks(conversation_id, created_at); CREATE INDEX IF NOT EXISTS messages_conversation_idx ON messages(conversation_id, created_at);');
  }

  private migrate() {
    const additions: Record<string, string[]> = {
      artifacts: ["kind TEXT NOT NULL DEFAULT 'output'", "encoding TEXT NOT NULL DEFAULT 'text'"],
      tasks: ["conversation_id TEXT NOT NULL DEFAULT ''", "mode TEXT NOT NULL DEFAULT 'task'", "goal_attempt INTEGER NOT NULL DEFAULT 0", "max_goal_attempts INTEGER NOT NULL DEFAULT 12"],
      messages: ["conversation_id TEXT NOT NULL DEFAULT ''", 'reply_to TEXT', 'citations TEXT'],
      memories: ["source TEXT NOT NULL DEFAULT 'manual'"],
      users: ["email TEXT"],
      agents: ["web_meta TEXT NOT NULL DEFAULT '{}'"],
    };
    for (const [table, columns] of Object.entries(additions)) {
      const existing = this.db.prepare(`PRAGMA table_info(${table})`).all().map(row => String(row.name));
      for (const definition of columns) {
        const name = definition.split(' ')[0];
        if (!existing.includes(name)) this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
      }
    }
    this.db.exec("UPDATE artifacts SET encoding='base64' WHERE kind='input'");
    const agents = this.db.prepare('SELECT id,user_id,created_at FROM agents').all();
    this.transaction(() => {
      for (const agent of agents) this.ensureDefaultConversation(String(agent.user_id), String(agent.id), String(agent.created_at));
      this.db.exec("UPDATE tasks SET conversation_id=(SELECT id FROM conversations WHERE conversations.user_id=tasks.user_id AND conversations.agent_id=tasks.agent_id ORDER BY created_at LIMIT 1) WHERE conversation_id=''");
      this.db.exec("UPDATE messages SET conversation_id=(SELECT id FROM conversations WHERE conversations.user_id=messages.user_id AND conversations.agent_id=messages.agent_id ORDER BY created_at LIMIT 1) WHERE conversation_id=''");
    });
  }

  private one<T extends Row = Row>(sql: string, ...params: Params): T | undefined {
    return this.db.prepare(sql).get(...params) as T | undefined;
  }
  private all<T extends Row = Row>(sql: string, ...params: Params): T[] {
    return this.db.prepare(sql).all(...params) as T[];
  }
  private run(sql: string, ...params: Params) { return this.db.prepare(sql).run(...params); }
  close() { this.db.close(); }
  transaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try { const result = fn(); this.db.exec('COMMIT'); return result; }
    catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }

  createUser(name: string, email?: string): User {
    const user = { id: id('usr'), name: name.trim() || 'مستخدم ANU', createdAt: now() };
    this.run('INSERT INTO users (id,name,email,created_at) VALUES (?,?,?,?)', user.id, user.name, email ?? null, user.createdAt);
    this.run('INSERT INTO settings (user_id,theme,language,haptics,reduced_motion) VALUES (?,?,?,?,?)', user.id, 'system', 'ar', 1, 0);
    return user;
  }

  webUser(email: string, name: string): User {
    const normalized = email.trim().toLocaleLowerCase();
    const existing = this.one('SELECT id FROM users WHERE email=?', normalized);
    if (existing) return this.user(text(existing.id))!;
    return this.createUser(name || normalized.split('@')[0], normalized);
  }

  userEmail(userId: string): string {
    return text(this.one('SELECT email FROM users WHERE id=?', userId)?.email);
  }

  user(userId: string): User | null {
    const row = this.one('SELECT * FROM users WHERE id=?', userId);
    return row ? { id: text(row.id), name: text(row.name), createdAt: text(row.created_at) } : null;
  }

  createSession(userId: string, tokenHash: string) {
    this.run('INSERT INTO sessions (token_hash,user_id,created_at,expires_at) VALUES (?,?,?,?)',
      tokenHash, userId, now(), new Date(Date.now() + 30 * 86400000).toISOString());
  }

  sessionUser(tokenHash: string): string | null {
    const row = this.one('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?', tokenHash, now());
    return row ? text(row.user_id) : null;
  }

  deleteSession(tokenHash: string) {
    this.run('DELETE FROM sessions WHERE token_hash=?', tokenHash);
  }

  agentMeta(userId: string, agentId: string): Record<string, unknown> {
    const raw = text(this.one('SELECT web_meta FROM agents WHERE id=? AND user_id=?', agentId, userId)?.web_meta);
    try {
      const value: unknown = JSON.parse(raw || '{}');
      return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
    } catch { return {}; }
  }

  updateAgentMeta(userId: string, agentId: string, patch: Record<string, unknown>) {
    const next = { ...this.agentMeta(userId, agentId), ...patch };
    this.run('UPDATE agents SET web_meta=?,updated_at=? WHERE id=? AND user_id=?', JSON.stringify(next), now(), agentId, userId);
  }

  settings(userId: string): Settings {
    const row = this.one('SELECT * FROM settings WHERE user_id=?', userId);
    if (!row) throw new Error('SETTINGS_NOT_FOUND');
    return { theme: text(row.theme) as Settings['theme'], language: text(row.language) as 'ar' | 'en',
      haptics: bool(row.haptics), reducedMotion: bool(row.reduced_motion) };
  }

  updateSettings(userId: string, patch: Partial<Settings>): Settings {
    const next = { ...this.settings(userId), ...patch };
    this.run('UPDATE settings SET theme=?,language=?,haptics=?,reduced_motion=? WHERE user_id=?',
      next.theme, next.language, next.haptics ? 1 : 0, next.reducedMotion ? 1 : 0, userId);
    return this.settings(userId);
  }

  agents(userId: string): Agent[] {
    return this.all('SELECT * FROM agents WHERE user_id=? AND archived=0 ORDER BY is_primary DESC,pinned DESC,created_at', userId).map(fromAgent);
  }

  agent(userId: string, agentId: string): Agent | null {
    const row = this.one('SELECT * FROM agents WHERE id=? AND user_id=? AND archived=0', agentId, userId);
    return row ? fromAgent(row) : null;
  }

  createAgent(userId: string, input: AgentInput): Agent {
    const agentId = id('agt');
    const timestamp = now();
    this.transaction(() => {
      if (input.isPrimary) this.run('UPDATE agents SET is_primary=0 WHERE user_id=?', userId);
      this.run(`INSERT INTO agents (id,user_id,name,role,instructions,personality,color,shape,tools,is_primary,pinned,archived,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,0,0,?,?)`, agentId, userId, input.name.trim(), input.role.trim(), input.instructions.trim(),
        input.personality, input.color, input.shape, JSON.stringify(input.tools), input.isPrimary ? 1 : 0, timestamp, timestamp);
      this.insertConversation(userId, agentId, 'محادثة جديدة', timestamp, `conv_${agentId}_default`);
    });
    return this.agent(userId, agentId)!;
  }

  updateAgent(userId: string, agentId: string, patch: Partial<AgentInput> & { pinned?: boolean }): Agent | null {
    const current = this.agent(userId, agentId);
    if (!current) return null;
    const next = { ...current, ...patch };
    this.transaction(() => {
      if (next.isPrimary) this.run('UPDATE agents SET is_primary=0 WHERE user_id=?', userId);
      this.run(`UPDATE agents SET name=?,role=?,instructions=?,personality=?,color=?,shape=?,tools=?,is_primary=?,pinned=?,updated_at=? WHERE id=? AND user_id=?`,
        next.name, next.role, next.instructions, next.personality, next.color, next.shape, JSON.stringify(next.tools),
        next.isPrimary ? 1 : 0, next.pinned ? 1 : 0, now(), agentId, userId);
    });
    return this.agent(userId, agentId);
  }

  duplicateAgent(userId: string, agentId: string): Agent | null {
    const source = this.agent(userId, agentId);
    return source ? this.createAgent(userId, { ...source, name: `${source.name} — نسخة`, isPrimary: false }) : null;
  }

  archiveAgent(userId: string, agentId: string) {
    this.run('UPDATE agents SET archived=1,updated_at=? WHERE id=? AND user_id=?', now(), agentId, userId);
  }

  private insertConversation(userId: string, agentId: string, title: string, timestamp: string, conversationId = id('conv')) {
    this.run('INSERT INTO conversations (id,user_id,agent_id,title,created_at,updated_at,last_message_at,archived) VALUES (?,?,?,?,?,?,?,0)',
      conversationId, userId, agentId, title, timestamp, timestamp, timestamp);
    return conversationId;
  }

  private ensureDefaultConversation(userId: string, agentId: string, timestamp = now()) {
    const existing = this.one('SELECT * FROM conversations WHERE user_id=? AND agent_id=? AND archived=0 ORDER BY created_at DESC LIMIT 1', userId, agentId);
    if (existing) return fromConversation(existing);
    const conversationId = this.insertConversation(userId, agentId, 'محادثة جديدة', timestamp, `conv_${agentId}_default`);
    return this.conversation(userId, conversationId)!;
  }

  defaultConversation(userId: string, agentId: string): Conversation {
    return this.ensureDefaultConversation(userId, agentId);
  }

  freshConversation(userId: string, agentId: string): Conversation {
    this.run('UPDATE conversations SET archived=1,updated_at=? WHERE user_id=? AND agent_id=?', now(), userId, agentId);
    return this.createConversation(userId, agentId);
  }

  conversations(userId: string, agentId: string): Conversation[] {
    return this.all('SELECT * FROM conversations WHERE user_id=? AND agent_id=? AND archived=0 ORDER BY last_message_at DESC', userId, agentId).map(fromConversation);
  }

  conversationHistory(userId: string, agentId: string): Conversation[] {
    return this.all('SELECT * FROM conversations WHERE user_id=? AND agent_id=? ORDER BY last_message_at DESC', userId, agentId).map(fromConversation);
  }

  selectConversation(userId: string, agentId: string, conversationId: string): Conversation | null {
    const selected = this.conversation(userId, conversationId);
    if (!selected || selected.agentId !== agentId) return null;
    this.transaction(() => {
      this.run('UPDATE conversations SET archived=1,updated_at=? WHERE user_id=? AND agent_id=?', now(), userId, agentId);
      this.run('UPDATE conversations SET archived=0,updated_at=? WHERE id=? AND user_id=?', now(), conversationId, userId);
    });
    return this.conversation(userId, conversationId);
  }

  conversation(userId: string, conversationId: string): Conversation | null {
    const row = this.one('SELECT * FROM conversations WHERE id=? AND user_id=?', conversationId, userId);
    return row ? fromConversation(row) : null;
  }

  createConversation(userId: string, agentId: string, title = 'محادثة جديدة'): Conversation {
    const timestamp = now();
    const conversationId = this.insertConversation(userId, agentId, title.trim() || 'محادثة جديدة', timestamp);
    return this.conversation(userId, conversationId)!;
  }

  updateConversation(userId: string, conversationId: string, patch: { title?: string; archived?: boolean }): Conversation | null {
    const current = this.conversation(userId, conversationId);
    if (!current) return null;
    this.run('UPDATE conversations SET title=?,archived=?,updated_at=? WHERE id=? AND user_id=?',
      patch.title?.trim() || current.title, patch.archived === undefined ? (current.archived ? 1 : 0) : (patch.archived ? 1 : 0), now(), conversationId, userId);
    return this.conversation(userId, conversationId);
  }

  createTask(userId: string, agentId: string, goal: string, attachments: AttachmentInput[] = [], conversationId?: string, mode: Task['mode'] = 'task', replyTo?: string | null): Task {
    const taskId = id('task');
    const title = goal.trim().replace(/\s+/g, ' ').slice(0, 72) || 'مرفقات للمراجعة';
    const createdAt = now();
    const conversation = conversationId ? this.conversation(userId, conversationId) : this.defaultConversation(userId, agentId);
    if (!conversation || conversation.agentId !== agentId || conversation.archived) throw new Error('INVALID_CONVERSATION');
    this.transaction(() => {
      this.run('INSERT INTO tasks (id,user_id,agent_id,conversation_id,title,goal,status,mode,progress,current_step,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
        taskId, userId, agentId, conversation.id, title, goal, 'queued', mode, 0, 'في قائمة العمل', createdAt, createdAt);
      this.addMessage(userId, agentId, taskId, 'user', goal, conversation.id, replyTo);
      for (const file of attachments) this.addArtifact(userId, taskId, file.name, file.mimeType, file.base64, 'input');
    });
    return this.task(userId, taskId)!;
  }

  tasks(userId: string): Task[] {
    return this.all('SELECT * FROM tasks WHERE user_id=? ORDER BY created_at DESC LIMIT 100', userId).map(fromTask);
  }

  task(userId: string, taskId: string): Task | null {
    const row = this.one('SELECT * FROM tasks WHERE id=? AND user_id=?', taskId, userId);
    return row ? fromTask(row) : null;
  }

  taskById(taskId: string): (Task & { cancelRequested: boolean }) | null {
    const row = this.one('SELECT * FROM tasks WHERE id=?', taskId);
    return row ? { ...fromTask(row), cancelRequested: bool(row.cancel_requested) } : null;
  }

  updateTask(taskId: string, status: TaskStatus, currentStep: string, progress: number, result: string | null = null, error: string | null = null) {
    const completedAt = ['completed', 'failed', 'cancelled'].includes(status) ? now() : null;
    this.run('UPDATE tasks SET status=?,current_step=?,progress=?,result=COALESCE(?,result),error=?,updated_at=?,completed_at=COALESCE(completed_at,?) WHERE id=?',
      status, currentStep, Math.max(0, Math.min(100, progress)), result, error, now(), completedAt, taskId);
  }

  updateGoalAttempt(taskId: string, attempt: number) {
    this.run('UPDATE tasks SET goal_attempt=?,updated_at=? WHERE id=?', attempt, now(), taskId);
  }

  requestCancel(userId: string, taskId: string): Task | null {
    this.run("UPDATE tasks SET cancel_requested=1,updated_at=? WHERE id=? AND user_id=? AND status IN ('queued','running')", now(), taskId, userId);
    return this.task(userId, taskId);
  }

  event(taskId: string, kind: TaskEvent['kind'], title: string, detail = '', status: TaskEvent['status'] = 'done'): TaskEvent {
    const seq = this.one<{ n: number }>('SELECT COALESCE(MAX(seq),0)+1 AS n FROM task_events WHERE task_id=?', taskId)?.n ?? 1;
    const event = { id: id('evt'), taskId, seq, kind, title, detail, status, createdAt: now() };
    this.run('INSERT INTO task_events (id,task_id,seq,kind,title,detail,status,created_at) VALUES (?,?,?,?,?,?,?,?)',
      event.id, taskId, seq, kind, title, detail, status, event.createdAt);
    return event;
  }

  events(userId: string, taskId: string): TaskEvent[] {
    return this.all('SELECT * FROM task_events WHERE task_id=? AND task_id IN (SELECT id FROM tasks WHERE user_id=?) ORDER BY seq', taskId, userId).map(fromEvent);
  }

  addMessage(userId: string, agentId: string, taskId: string | null, role: 'user' | 'agent', content: string, conversationId?: string, replyTo?: string | null, citations?: Citation[]): Message {
    const messageId = id('msg');
    const createdAt = now();
    const task = taskId ? this.task(userId, taskId) : null;
    const conversation = conversationId ? this.conversation(userId, conversationId) : task ? this.conversation(userId, task.conversationId) : this.defaultConversation(userId, agentId);
    if (!conversation || conversation.agentId !== agentId) throw new Error('INVALID_CONVERSATION');
    const target = replyTo ? this.message(userId, replyTo) : null;
    if (replyTo && (!target || target.conversationId !== conversation.id)) throw new Error('INVALID_REPLY_TARGET');
    const storedCitations = citations?.length ? JSON.stringify(citations) : null;
    this.run('INSERT INTO messages (id,user_id,agent_id,task_id,conversation_id,role,content,reply_to,citations,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
      messageId, userId, agentId, taskId, conversation.id, role, content, target?.id ?? null, storedCitations, createdAt);
    const title = conversation.title === 'محادثة جديدة' && role === 'user' && content.trim()
      ? content.trim().replace(/\s+/g, ' ').slice(0, 60) : conversation.title;
    this.run('UPDATE conversations SET title=?,updated_at=?,last_message_at=? WHERE id=?', title, createdAt, createdAt, conversation.id);
    return { id: messageId, taskId, conversationId: conversation.id, agentId, role, content, replyTo: target?.id ?? null,
      ...(citations?.length ? { citations } : {}), createdAt };
  }

  /** Fetch a message only when it belongs to the signed-in user. */
  message(userId: string, messageId: string): Message | null {
    const row = this.one('SELECT * FROM messages WHERE id=? AND user_id=?', messageId, userId);
    return row ? fromMessage(row) : null;
  }

  /** Toggle the signed-in user's emoji reaction on their own message. */
  toggleReaction(userId: string, messageId: string, emoji: ReactionEmoji): { active: boolean } | null {
    const message = this.message(userId, messageId);
    if (!message) return null;
    const existing = this.one('SELECT id FROM reactions WHERE message_id=? AND user_id=? AND actor=? AND emoji=?', messageId, userId, 'user', emoji);
    if (existing) {
      this.run('DELETE FROM reactions WHERE id=?', String(existing.id));
      return { active: false };
    }
    this.run('INSERT INTO reactions (id,user_id,message_id,actor,emoji,created_at) VALUES (?,?,?,?,?,?)',
      id('reac'), userId, messageId, 'user', emoji, now());
    return { active: true };
  }

  /** Persist a real agent reaction produced by the model tool path, scoped to one conversation. */
  addAgentReaction(userId: string, agentId: string, conversationId: string, messageId: string, emoji: ReactionEmoji): { ok: true; messageId: string; emoji: ReactionEmoji } {
    const message = this.message(userId, messageId);
    if (!message || message.agentId !== agentId || message.conversationId !== conversationId) throw new Error('INVALID_REACTION_TARGET');
    this.run('INSERT OR IGNORE INTO reactions (id,user_id,message_id,actor,emoji,created_at) VALUES (?,?,?,?,?,?)',
      id('reac'), userId, messageId, 'agent', emoji, now());
    return { ok: true, messageId, emoji };
  }

  /** All reactions on messages of one conversation, used to decorate transcript rows. */
  reactionsForConversation(userId: string, conversationId: string): Reaction[] {
    return this.all(`SELECT r.* FROM reactions r JOIN messages m ON m.id=r.message_id
      WHERE r.user_id=? AND m.conversation_id=? AND m.user_id=?`, userId, conversationId, userId).map(fromReaction);
  }

  messages(userId: string, agentId: string, conversationId?: string): Message[] {
    const scope = conversationId ? 'AND conversation_id=?' : '';
    const params = conversationId ? [userId, agentId, conversationId] : [userId, agentId];
    return this.all(`SELECT * FROM (SELECT * FROM messages WHERE user_id=? AND agent_id=? ${scope} ORDER BY created_at DESC,id DESC LIMIT 200) ORDER BY created_at,id`, ...params).map(fromMessage);
  }

  taskMessages(userId: string, taskId: string): Message[] {
    return this.all('SELECT * FROM messages WHERE task_id=? AND user_id=? ORDER BY created_at', taskId, userId).map(fromMessage);
  }

  addArtifact(userId: string, taskId: string, name: string, mimeType: string, content: string, kind: Artifact['kind'] = 'output', encoding: Artifact['encoding'] = kind === 'input' ? 'base64' : 'text'): Artifact {
    const artifact = { id: id('artifact'), taskId, kind, name, mimeType, content, encoding, size: encoding === 'base64' ? Buffer.from(content, 'base64').length : Buffer.byteLength(content), createdAt: now() };
    this.run('INSERT INTO artifacts (id,user_id,task_id,name,mime_type,content,size,kind,encoding,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
      artifact.id, userId, taskId, name, mimeType, content, artifact.size, kind, encoding, artifact.createdAt);
    return artifact;
  }

  artifacts(userId: string, taskId: string): Artifact[] {
    return this.all('SELECT * FROM artifacts WHERE user_id=? AND task_id=? ORDER BY created_at', userId, taskId).map(fromArtifact);
  }

  artifact(userId: string, artifactId: string): Artifact | null {
    const row = this.one('SELECT * FROM artifacts WHERE id=? AND user_id=?', artifactId, userId);
    return row ? fromArtifact(row) : null;
  }

  memories(userId: string, agentId: string): Memory[] {
    return this.all('SELECT * FROM memories WHERE user_id=? AND agent_id=? ORDER BY created_at DESC LIMIT 50', userId, agentId).map(fromMemory);
  }

  addMemory(userId: string, agentId: string, content: string, source: Memory['source'] = 'manual'): Memory {
    const memory = { id: id('mem'), agentId, content, source, createdAt: now() };
    this.run('INSERT INTO memories (id,user_id,agent_id,content,source,created_at) VALUES (?,?,?,?,?,?)', memory.id, userId, agentId, content, source, memory.createdAt);
    return memory;
  }

  deleteMemory(userId: string, memoryId: string) {
    this.run('DELETE FROM memories WHERE id=? AND user_id=?', memoryId, userId);
  }
}
