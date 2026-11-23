export type AgentShape = 'orb' | 'pebble' | 'arch' | 'bloom' | 'cube' | 'spark'
  | 'circle' | 'triangle' | 'diamond' | 'pentagon' | 'octagon' | 'semicircle' | 'trapezoid'
  | 'parallelogram' | 'ring' | 'cross' | 'prism' | 'hourglass'
  | 'rounded' | 'hex' | 'oval' | 'capsule' | 'shield' | 'crystal' | 'kite'
  | 'hexa' | 'flurry' | 'sprig' | 'stella' | 'wisp' | 'rime' | 'cairn' | 'gem' | 'lynx';
export type AgentTool = 'notes' | 'planner' | 'calculator' | 'files' | 'web';
export type TaskStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
export type TaskEventStatus = 'active' | 'done' | 'error';

/** Emoji accepted for real message reactions (user picker and agent tool share this list). */
export const REACTION_EMOJIS = ['👍', '❤️', '😂', '🎉', '😮', '😢', '🙏', '👏', '🔥', '✅'] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export interface User {
  id: string;
  name: string;
  createdAt: string;
}

export interface Agent {
  id: string;
  userId: string;
  name: string;
  role: string;
  instructions: string;
  personality: string;
  color: string;
  shape: AgentShape;
  tools: string[];
  isPrimary: boolean;
  pinned: boolean;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AgentInput {
  name: string;
  role: string;
  instructions: string;
  personality: string;
  color: string;
  shape: string;
  tools: string[];
  isPrimary?: boolean;
}

export interface Conversation {
  id: string;
  userId: string;
  agentId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string;
  archived: boolean;
}

export interface ConversationInput {
  title?: string;
}

export interface Task {
  id: string;
  userId: string;
  agentId: string;
  conversationId: string;
  title: string;
  goal: string;
  mode: 'task' | 'goal';
  goalAttempt: number;
  maxGoalAttempts: number;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  currentStep: string;
  result: string | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface TaskEvent {
  id: string;
  taskId: string;
  seq: number;
  kind: 'step' | 'tool' | 'file' | 'message' | 'error';
  title: string;
  detail: string;
  status: 'active' | 'done' | 'error';
  createdAt: string;
}

export interface Artifact {
  id: string;
  taskId: string;
  kind: 'input' | 'output';
  name: string;
  mimeType: string;
  content: string;
  encoding: 'text' | 'base64';
  size: number;
  createdAt: string;
}

export interface AttachmentInput {
  name: string;
  mimeType: string;
  base64: string;
}

export interface Citation {
  url: string;
  title?: string;
}

export interface Message {
  id: string;
  taskId: string | null;
  conversationId: string;
  agentId: string;
  role: 'user' | 'agent';
  content: string;
  /** Message id this message is a reply to, or null for a normal message. */
  replyTo?: string | null;
  /** Source chips attached to an agent answer; optional for older messages. */
  citations?: Citation[];
  createdAt: string;
}

export interface Reaction {
  id: string;
  userId: string;
  messageId: string;
  actor: 'user' | 'agent';
  emoji: ReactionEmoji;
  createdAt: string;
}

export interface Memory {
  id: string;
  agentId: string;
  content: string;
  source: 'manual' | 'learned';
  createdAt: string;
}

export interface Skill {
  id: string;
  agentId: string;
  name: string;
  description: string;
  instructions: string;
  createdAt: string;
  updatedAt: string;
}

export interface SkillInput {
  name: string;
  description: string;
  instructions: string;
}

export interface Routine {
  id: string;
  userId: string;
  agentId: string;
  name: string;
  prompt: string;
  schedule: 'once' | 'hourly' | 'daily' | 'weekly';
  time: string;
  weekday: number;
  timezone: string;
  enabled: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RoutineInput {
  name: string;
  prompt: string;
  schedule: 'once' | 'hourly' | 'daily' | 'weekly';
  time: string;
  weekday?: number;
  timezone?: string;
  delayMinutes?: number;
  enabled?: boolean;
}

export interface SearchResults {
  agents: Agent[];
  conversations: Conversation[];
  messages: Message[];
  tasks: Task[];
}

export interface Settings {
  theme: 'light' | 'dark' | 'system';
  language: 'ar' | 'en';
  haptics: boolean;
  reducedMotion: boolean;
}

export interface Bootstrap {
  user: { id: string; name: string };
  agents: Agent[];
  tasks: Task[];
  settings: Settings;
  runtime: { mode: string; model: string };
}

export interface TaskDetail extends Task {
  events: TaskEvent[];
  artifacts: Artifact[];
  attachments: Artifact[];
  messages: Message[];
}

export interface TaskInput {
  agentId: string;
  goal: string;
  attachments: AttachmentInput[];
  conversationId?: string;
}
