import type { HostServices } from './host.js';
import type { Store } from './db.js';
import type { Memory, Message } from '@anu/shared';

export type LearnedMemoryFailure =
  | 'model_disabled'
  | 'nothing_to_learn'
  | 'invalid_output'
  | 'extraction_failed'
  | 'limit_reached';

export interface LearnedMemoryResult {
  added: Memory[];
  skipped: number;
  considered: number;
  reason?: LearnedMemoryFailure;
}

export interface LearnedMemoryOptions {
  store: Store;
  host: HostServices;
  userId: string;
  agentId: string;
  taskId?: string;
  conversationId?: string;
  signal?: AbortSignal;
}

export const learnedMemoryLimits = {
  maxInputMessages: 20,
  maxMessageChars: 400,
  maxTranscriptChars: 12_000,
  maxExistingMemories: 30,
  maxExistingChars: 4_000,
  maxMemoriesPerRun: 8,
  maxMemoryChars: 200,
  maxMemoriesPerAgent: 50,
  timeoutMs: 30_000,
};

const SYSTEM_PROMPT = `You maintain the long-term memory of a personal assistant app used by one person.
Read the RECENT CONVERSATION and extract only durable facts worth remembering for weeks:
- facts about the user (role, job, company, location, tools and accounts they use, important people)
- preferences and standing instructions (tone, formats, schedules, what to always or never do)
- lasting facts about ongoing projects
Skip: one-off requests, small talk, temporary states, anything the assistant said about itself, and passwords or secrets.
Skip anything already covered by EXISTING MEMORIES, even if worded differently.
Write each memory as one short standalone sentence in the same language as the conversation, under 200 characters, third person.
Return at most 8 memories, and an empty list when nothing qualifies.`;

const STOP_WORDS = new Set('a an the and or but of to in on at for with from by is are was were be been it its this that these those i me my you your they them their we our he she his her as about into than then so if not no do does did have has had will would can could should just also very really more most some any all user'.split(' '));

interface ChatResponse {
  choices?: { message?: { content?: unknown } }[];
}

interface MemoryProposal {
  texts: string[];
  skipped: number;
}

export async function extractLearnedMemories(options: LearnedMemoryOptions): Promise<LearnedMemoryResult> {
  const { store, host, userId, agentId } = options;
  const limits = learnedMemoryLimits;

  if (!host.modelEnabled) {
    return { added: [], skipped: 0, considered: 0, reason: 'model_disabled' };
  }

  const stored = store.memories(userId, agentId);
  if (stored.length >= limits.maxMemoriesPerAgent) {
    return { added: [], skipped: 0, considered: 0, reason: 'limit_reached' };
  }
  const existing = stored
    .slice(0, limits.maxExistingMemories)
    .map(memory => memory.content.normalize('NFC').slice(0, limits.maxMemoryChars));

  const conversation = buildConversationInput(store, options);
  if (!conversation) {
    return { added: [], skipped: 0, considered: 0, reason: 'nothing_to_learn' };
  }

  let proposal: MemoryProposal;
  try {
    proposal = await requestMemories(host, existing, conversation.text, options.signal);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const reason: LearnedMemoryFailure = message === 'MEMORY_MODEL_OUTPUT_INVALID' || message === 'MEMORY_UNSAFE_OUTPUT' ? 'invalid_output' : 'extraction_failed';
    console.warn(`ANU_MEMORY_LEARNING_FAILED ${userId} ${agentId} ${reason} ${message}`);
    return { added: [], skipped: 0, considered: conversation.considered, reason };
  }

  const added: Memory[] = [];
  for (const text of proposal.texts) {
    if (stored.length + added.length >= limits.maxMemoriesPerAgent) break;
    added.push(store.addMemory(userId, agentId, text, 'learned'));
  }
  return { added, skipped: proposal.skipped, considered: conversation.considered };
}

function buildConversationInput(store: Store, options: LearnedMemoryOptions): { text: string; considered: number } | null {
  const limits = learnedMemoryLimits;
  const taskMessages = options.taskId ? store.taskMessages(options.userId, options.taskId) : [];
  const conversationMessages = store.messages(options.userId, options.agentId, options.conversationId);
  const unique = new Map<string, Message>();
  for (const message of [...taskMessages, ...conversationMessages]) {
    if (message.content.trim()) unique.set(message.id, message);
  }
  const ordered = [...unique.values()].sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  const recent = ordered.slice(-limits.maxInputMessages);
  if (!recent.some(message => message.role === 'user')) return null;

  const lines: string[] = [];
  let used = 0;
  for (const message of recent) {
    const content = message.content.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, limits.maxMessageChars);
    const line = `${message.role === 'user' ? 'User' : 'Assistant'}: ${content}`;
    if (used + line.length > limits.maxTranscriptChars) break;
    lines.push(line);
    used += line.length;
  }
  if (!lines.length) return null;
  return { text: lines.join('\n'), considered: recent.length };
}

async function requestMemories(host: HostServices, existing: string[], transcript: string, signal?: AbortSignal): Promise<MemoryProposal> {
  const limits = learnedMemoryLimits;
  const existingList = existing.join('\n').slice(0, limits.maxExistingChars);
  const callSignal = AbortSignal.any([...(signal ? [signal] : []), AbortSignal.timeout(limits.timeoutMs)]);
  const response = await host.call('model', {
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `EXISTING MEMORIES:\n${existingList || '(none)'}\n\nRECENT CONVERSATION:\n${transcript}` },
    ],
    tools: [],
  }, callSignal);

  const content = (response as ChatResponse)?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) throw new Error('MEMORY_MODEL_OUTPUT_INVALID');

  let parsed: unknown;
  try {
    parsed = parseStrictJson(content);
  } catch {
    throw new Error('MEMORY_MODEL_OUTPUT_INVALID');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('MEMORY_UNSAFE_OUTPUT');
  const raw = (parsed as { memories?: unknown }).memories;
  if (!Array.isArray(raw) || raw.length > limits.maxMemoriesPerRun) throw new Error('MEMORY_UNSAFE_OUTPUT');

  const texts: string[] = [];
  let skipped = 0;
  for (const item of raw) {
    if (texts.length >= limits.maxMemoriesPerRun) { skipped += 1; continue; }
    const text = normalizeMemory(item);
    if (!text) { skipped += 1; continue; }
    if (existing.some(candidate => similar(candidate, text)) || texts.some(candidate => similar(candidate, text))) { skipped += 1; continue; }
    texts.push(text);
  }
  return { texts, skipped };
}

function parseStrictJson(content: string): unknown {
  const fenced = content.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const raw = (fenced ? fenced[1] : content).trim();
  if (!raw.startsWith('{')) throw new Error('MEMORY_MODEL_OUTPUT_INVALID');
  return JSON.parse(raw);
}

function normalizeMemory(item: unknown): string | null {
  if (typeof item !== 'string') return null;
  const text = item
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .replace(/^[-*•]\s+/, '')
    .replace(/^"(.*)"$/, '$1')
    .replace(/[“”]/g, '')
    .trim();
  if (!text || !/\p{L}/u.test(text)) return null;
  if (/password|passphrase|secret|api[ _-]?key|private[ _-]?key|credential|access[ _-]?token|session[ _-]?token|bearer[ _-]?\S{4}/i.test(text)) return null;
  if (text.startsWith('{') || text.startsWith('[')) return null;
  const limit = learnedMemoryLimits.maxMemoryChars;
  if (text.length > limit) {
    const clipped = text.slice(0, limit);
    const breakAt = clipped.lastIndexOf(' ');
    return (breakAt > limit * 0.6 ? clipped.slice(0, breakAt) : clipped).trim();
  }
  return text;
}

function tokens(text: string): Set<string> {
  return new Set(text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(word => word.length > 1 && !STOP_WORDS.has(word)));
}

function similar(left: string, right: string): boolean {
  const a = tokens(left);
  const b = tokens(right);
  if (!a.size || !b.size) return left.toLowerCase() === right.toLowerCase();
  let shared = 0;
  for (const word of a) if (b.has(word)) shared++;
  const smaller = Math.min(a.size, b.size);
  const union = a.size + b.size - shared;
  return shared / union >= 0.7 || (shared / smaller >= 0.9 && smaller >= 3);
}