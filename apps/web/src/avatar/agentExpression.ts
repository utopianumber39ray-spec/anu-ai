// Maps what the agent is actually doing (LiveState + transcript rows) to one of
// the nine traced Frostling expressions. No randomness: every stage is derived
// from real state the UI already receives.
import type { ActivityKind, LiveState, Row } from '@shared/types';
import {
  AVATAR_EXPRESSION_NAMES,
  DEFAULT_AVATAR_EXPRESSIONS,
  type AvatarCharacter,
  type AvatarExpression,
} from './avatarVariants';

export type AgentStage =
  | 'idle'
  | 'thinking'
  | 'working'
  | 'tool'
  | 'waiting'
  | 'reacting'
  | 'speaking'
  | 'completed'
  | 'error';

/** Activity kinds where the agent is driving a tool rather than just thinking. */
const TOOL_ACTIVITIES: ReadonlySet<ActivityKind> = new Set<ActivityKind>([
  'searching_web',
  'reading_web',
  'browsing_web',
  'on_its_computer',
  'running_commands',
  'waiting_on_command',
  'messaging_named',
  'connecting_service',
]);

/** Slower, background work: still "working", but not a visible tool call. */
const WORK_ACTIVITIES: ReadonlySet<ActivityKind> = new Set<ActivityKind>([
  'working',
  'drafting_file',
  'remembering',
]);

/** Preferred expression for every non-idle stage, traced from the reference set. */
const STAGE_EXPRESSION: Record<Exclude<AgentStage, 'idle'>, AvatarExpression> = {
  thinking: 'curious',
  working: 'curious',
  tool: 'fierce',
  waiting: 'cozy',
  reacting: 'starry',
  speaking: 'wide-eyed',
  completed: 'wink',
  error: 'goofy',
};

/** Used only when the preferred expression is the character's own resting face. */
const STAGE_FALLBACK: Record<Exclude<AgentStage, 'idle'>, AvatarExpression> = {
  thinking: 'gentle',
  working: 'gentle',
  tool: 'wide-eyed',
  waiting: 'deadpan',
  reacting: 'wink',
  speaking: 'curious',
  completed: 'starry',
  error: 'fierce',
};

const EMPTY_ROWS: readonly Row[] = [];

function lastRow(rows: readonly Row[]): Row | undefined {
  let latest: Row | undefined;
  for (const row of rows) if (!latest || row.seq >= latest.seq) latest = row;
  return latest;
}

/**
 * Decide the agent's stage from real signals. `live` is authoritative while a
 * run is in flight; the newest transcript row supplies the short-lived states
 * (streaming answer, tool result, agent reaction, error) once it has stopped.
 */
export function detectStage(live: LiveState | null | undefined, rows?: readonly Row[]): AgentStage {
  if (live?.awaiting || live?.activity?.kind === 'waiting_for_you') return 'waiting';

  const latest = lastRow(rows ?? EMPTY_ROWS);
  const body = latest?.body;

  // A streaming assistant message means the answer is being formed right now.
  if (body?.type === 'message' && body.role === 'assistant' && body.streaming) return 'speaking';

  if (live?.isRunning) {
    const kind = live.activity?.kind;
    if (kind === 'thinking') return 'thinking';
    if (kind && TOOL_ACTIVITIES.has(kind)) return 'tool';
    if (kind && WORK_ACTIVITIES.has(kind)) return 'working';
    return 'working';
  }

  if (body) {
    if (body.type === 'tool-call') {
      if (body.status === 'error' || body.status === 'denied') return 'error';
      if (body.status === 'awaiting-approval') return 'waiting';
      if (body.status === 'done') return 'completed';
      if (body.status === 'running') return 'tool';
    }
    if (body.type === 'notice' && body.tone === 'error') return 'error';
    if (body.type === 'card' && body.status === 'pending') return 'waiting';
    if (body.type === 'message' && body.role === 'assistant' && body.reactions?.some((r) => r.byAgent)) return 'reacting';
  }

  return 'idle';
}

/** The expression a stage wears for a given character, always a traced face. */
export function expressionForStage(stage: AgentStage, character: AvatarCharacter): AvatarExpression {
  const resting = DEFAULT_AVATAR_EXPRESSIONS[character];
  if (stage === 'idle') return resting;
  const preferred = STAGE_EXPRESSION[stage];
  if (preferred !== resting) return preferred;
  const fallback = STAGE_FALLBACK[stage];
  if (fallback !== resting) return fallback;
  // Last resort: any traced face that is not this character's resting expression.
  return AVATAR_EXPRESSION_NAMES.find((name) => name !== resting) ?? resting;
}
