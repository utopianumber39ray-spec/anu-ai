import type { DatabaseSync, SQLOutputValue } from 'node:sqlite';
import type { Agent, Conversation, ConversationInput, Message } from '@anu/shared';

export const DEFAULT_CONVERSATION_TITLE = 'محادثة جديدة';
export const MAX_TITLE_LENGTH = 120;
export const MAX_CONVERSATIONS_PER_AGENT = 100;
export const EXPORT_MESSAGE_LIMIT = 5000;
export const LEGACY_MESSAGE_LIMIT = 200;

type Row = Record<string, SQLOutputValue>;

export interface ConversationStore {
  readonly db: DatabaseSync;
  agent(userId: string, agentId: string): Agent | null;
  conversation(userId: string, conversationId: string): Conversation | null;
  conversations(userId: string, agentId: string): Conversation[];
  createConversation(userId: string, agentId: string, title?: string): Conversation;
  updateConversation(userId: string, conversationId: string, patch: { title?: string; archived?: boolean }): Conversation | null;
  defaultConversation(userId: string, agentId: string): Conversation;
  messages(userId: string, agentId: string, conversationId?: string): Message[];
}

export interface ConversationUpdate {
  title?: string;
  archived?: boolean;
}

export type ExportFormat = 'text' | 'markdown';

export interface ConversationExport {
  conversationId: string;
  agentId: string;
  title: string;
  format: ExportFormat;
  contentType: string;
  filename: string;
  messageCount: number;
  exportedAt: string;
  content: string;
}

const text = (value: unknown) => String(value ?? '');

function fromMessage(row: Row): Message {
  return {
    id: text(row.id), taskId: row.task_id ? text(row.task_id) : null, conversationId: text(row.conversation_id),
    agentId: text(row.agent_id), role: text(row.role) as Message['role'], content: text(row.content), createdAt: text(row.created_at),
  };
}

function requireAgent(store: ConversationStore, userId: string, agentId: string): Agent {
  const agent = store.agent(userId, agentId);
  if (!agent) throw new Error('NOT_FOUND');
  return agent;
}

function validateTitle(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new Error('INVALID_TITLE');
  const title = value.normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!title || title.length > MAX_TITLE_LENGTH) throw new Error('INVALID_TITLE');
  return title;
}

function validateArchived(value: unknown): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'boolean') throw new Error('INVALID_ARCHIVED');
  return value;
}

function ownedConversation(store: ConversationStore, userId: string, conversationId: string, agentId?: string): Conversation | null {
  const conversation = store.conversation(userId, conversationId);
  if (!conversation || conversation.userId !== userId) return null;
  if (agentId && conversation.agentId !== agentId) return null;
  return conversation;
}

export function listConversations(store: ConversationStore, userId: string, agentId: string): Conversation[] {
  requireAgent(store, userId, agentId);
  return store.conversations(userId, agentId)
    .filter(conversation => conversation.userId === userId && !conversation.archived)
    .sort((left, right) => right.lastMessageAt.localeCompare(left.lastMessageAt));
}

export function createConversation(store: ConversationStore, userId: string, agentId: string, input: ConversationInput = {}): Conversation {
  requireAgent(store, userId, agentId);
  const title = validateTitle(input.title);
  const existing = store.conversations(userId, agentId).filter(conversation => !conversation.archived);
  if (existing.length >= MAX_CONVERSATIONS_PER_AGENT) throw new Error('TOO_MANY_CONVERSATIONS');
  return store.createConversation(userId, agentId, title);
}

export function getConversation(store: ConversationStore, userId: string, conversationId: string): Conversation | null {
  return ownedConversation(store, userId, conversationId);
}

export function updateConversation(store: ConversationStore, userId: string, conversationId: string, patch: ConversationUpdate = {}): Conversation | null {
  const title = validateTitle(patch.title);
  const archived = validateArchived(patch.archived);
  if (!ownedConversation(store, userId, conversationId)) return null;
  return store.updateConversation(userId, conversationId, { title, archived });
}

export function renameConversation(store: ConversationStore, userId: string, conversationId: string, title: unknown): Conversation | null {
  const validated = validateTitle(title);
  if (validated === undefined) throw new Error('INVALID_TITLE');
  return updateConversation(store, userId, conversationId, { title: validated });
}

export function archiveConversation(store: ConversationStore, userId: string, conversationId: string): Conversation | null {
  return updateConversation(store, userId, conversationId, { archived: true });
}

export function conversationMessages(store: ConversationStore, userId: string, conversationId: string, agentId?: string): Message[] | null {
  const conversation = ownedConversation(store, userId, conversationId, agentId);
  if (!conversation) return null;
  return store.messages(userId, conversation.agentId, conversation.id)
    .filter(message => message.conversationId === conversation.id)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
}

export function defaultConversation(store: ConversationStore, userId: string, agentId: string): Conversation {
  requireAgent(store, userId, agentId);
  return store.defaultConversation(userId, agentId);
}

export function defaultConversationMessages(store: ConversationStore, userId: string, agentId: string): Message[] {
  const conversation = defaultConversation(store, userId, agentId);
  return conversationMessages(store, userId, conversation.id, conversation.agentId) ?? [];
}

export function agentMessages(store: ConversationStore, userId: string, agentId: string): Message[] {
  requireAgent(store, userId, agentId);
  return store.messages(userId, agentId)
    .filter(message => message.agentId === agentId)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
    .slice(-LEGACY_MESSAGE_LIMIT);
}

export function suggestTitle(content: unknown): string {
  return text(content).normalize('NFC').trim().replace(/\s+/g, ' ').slice(0, 60);
}

export function exportConversation(store: ConversationStore, userId: string, conversationId: string, format: ExportFormat = 'markdown'): ConversationExport | null {
  const conversation = getConversation(store, userId, conversationId);
  if (!conversation) return null;
  if (format !== 'text' && format !== 'markdown') throw new Error('INVALID_FORMAT');
  const countRow = store.db.prepare('SELECT COUNT(*) AS n FROM messages WHERE user_id=? AND conversation_id=?').get(userId, conversation.id) as Row | undefined;
  const total = Number(countRow?.n ?? 0);
  if (total > EXPORT_MESSAGE_LIMIT) throw new Error('EXPORT_TOO_LARGE');
  const messages = store.db.prepare('SELECT * FROM messages WHERE user_id=? AND conversation_id=? ORDER BY created_at, id').all(userId, conversation.id).map(fromMessage);
  const agent = store.agent(userId, conversation.agentId);
  const agentName = agent?.name || 'أنو';
  const exportedAt = new Date().toISOString();
  const markdown = format === 'markdown';
  const lines: string[] = [];

  if (markdown) {
    lines.push(`# ${conversation.title}`, '');
    lines.push(`> ${agentName} · ${conversation.createdAt} — ${conversation.lastMessageAt}`, '>', `> تم التصدير في ${exportedAt}`, '');
  } else {
    lines.push(conversation.title, `${agentName} · ${conversation.createdAt} — ${conversation.lastMessageAt}`, `تم التصدير في ${exportedAt}`, '');
  }

  if (!messages.length) {
    lines.push(markdown ? '_لا توجد رسائل في هذه المحادثة بعد._' : 'لا توجد رسائل في هذه المحادثة بعد.');
  }
  for (const message of messages) {
    const speaker = message.role === 'user' ? 'أنت' : agentName;
    lines.push(markdown ? `## ${speaker} · ${message.createdAt}` : `${speaker} — ${message.createdAt}`, '');
    lines.push(message.content, '');
  }

  return {
    conversationId: conversation.id,
    agentId: conversation.agentId,
    title: conversation.title,
    format,
    contentType: markdown ? 'text/markdown; charset=utf-8' : 'text/plain; charset=utf-8',
    filename: exportFilename(conversation.title, markdown ? 'md' : 'txt'),
    messageCount: messages.length,
    exportedAt,
    content: `${lines.join('\n')}\n`,
  };
}

function exportFilename(title: string, extension: string): string {
  const base = title.normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().replace(/\s+/g, '-').slice(0, 80);
  return `${base || DEFAULT_CONVERSATION_TITLE}-export.${extension}`;
}