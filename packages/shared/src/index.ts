export type AgentShape = 'orb' | 'pebble' | 'arch' | 'bloom' | 'cube' | 'spark';
export type AgentTool = 'notes' | 'planner' | 'calculator' | 'files' | 'web';
export type TaskStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
export type TaskEventStatus = 'active' | 'done' | 'error';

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
  shape: 'orb' | 'pebble' | 'arch' | 'bloom' | 'cube' | 'spark';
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

export interface Task {
  id: string;
  userId: string;
  agentId: string;
  title: string;
  goal: string;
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
  size: number;
  createdAt: string;
}

export interface AttachmentInput {
  name: string;
  mimeType: string;
  base64: string;
}

export interface Message {
  id: string;
  taskId: string | null;
  agentId: string;
  role: 'user' | 'agent';
  content: string;
  createdAt: string;
}

export interface Memory {
  id: string;
  agentId: string;
  content: string;
  createdAt: string;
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
}
