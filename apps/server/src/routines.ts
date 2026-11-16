import type { Routine, RoutineInput, Task } from '@anu/shared';
import { id, now } from './db.js';
import type { Store } from './db.js';

export type RoutineSchedule = Routine['schedule'];

export interface RoutineDraft {
  name: string;
  prompt: string;
  schedule: RoutineSchedule;
  time: string;
  weekday: number;
  timezone: string;
  enabled: boolean;
}

export type RoutineRunner = (routine: Routine) => Task | null | void | Promise<Task | null | void>;

export interface RoutineSchedulerOptions {
  store: Store;
  run: RoutineRunner;
  intervalMs?: number;
  clock?: () => Date;
}

const NAME_MAX = 60;
const PROMPT_MAX = 2000;
const TIMEZONE_MAX = 64;
const DEFAULT_INTERVAL_MS = 30_000;
const MIN_INTERVAL_MS = 250;

type Row = Record<string, unknown>;
const text = (value: unknown) => String(value ?? '');
const bool = (value: unknown) => Number(value) === 1;

export function validateTimezone(timezone: string): string {
  const zone = String(timezone ?? '').trim();
  if (!zone || zone.length > TIMEZONE_MAX) throw new Error('INVALID_TIMEZONE');
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return zone;
  } catch {
    throw new Error('INVALID_TIMEZONE');
  }
}

export function validateTime(time: string): { hour: number; minute: number } {
  const value = String(time ?? '').trim();
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) throw new Error('INVALID_TIME');
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

export function validateWeekday(weekday: number, schedule: RoutineSchedule): number {
  if (schedule !== 'weekly') return 0;
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) throw new Error('INVALID_WEEKDAY');
  return weekday;
}

export function normalizeRoutineInput(input: RoutineInput): RoutineDraft {
  const body = (input ?? {}) as RoutineInput;
  const name = String(body.name ?? '').trim();
  const prompt = String(body.prompt ?? '').trim();
  if (!name || name.length > NAME_MAX) throw new Error('INVALID_ROUTINE_NAME');
  if (!prompt || prompt.length > PROMPT_MAX) throw new Error('INVALID_ROUTINE_PROMPT');
  if (!['once', 'hourly', 'daily', 'weekly'].includes(body.schedule)) throw new Error('INVALID_ROUTINE_SCHEDULE');
  if (body.enabled !== undefined && typeof body.enabled !== 'boolean') throw new Error('INVALID_ROUTINE_ENABLED');
  const schedule: RoutineSchedule = body.schedule;
  const clock = schedule === 'once' || schedule === 'hourly' ? { hour: 0, minute: 0 } : validateTime(body.time);
  const time = `${String(clock.hour).padStart(2, '0')}:${String(clock.minute).padStart(2, '0')}`;
  const weekday = validateWeekday(body.weekday ?? 0, schedule);
  const timezone = validateTimezone(body.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone);
  return { name, prompt, schedule, time, weekday, timezone, enabled: body.enabled ?? true };
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function zonedFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

interface CalendarDay { year: number; month: number; day: number; hour: number; minute: number }

function zonedDay(timeZone: string, at: Date): CalendarDay {
  const values: Record<string, number> = {};
  for (const part of zonedFormatter(timeZone).formatToParts(at)) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }
  const hour = values.hour === 24 ? 0 : values.hour;
  return { year: values.year, month: values.month, day: values.day, hour, minute: values.minute };
}

function zoneOffsetMs(timeZone: string, at: Date): number {
  const day = zonedDay(timeZone, at);
  const asUtc = Date.UTC(day.year, day.month - 1, day.day, day.hour, day.minute, 0);
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

function wallToInstant(timeZone: string, year: number, month: number, day: number, hour: number, minute: number): number {
  const wall = Date.UTC(year, month - 1, day, hour, minute, 0);
  let instant = wall - zoneOffsetMs(timeZone, new Date(wall));
  for (let attempt = 0; attempt < 4; attempt++) {
    const adjusted = wall - zoneOffsetMs(timeZone, new Date(instant));
    if (adjusted === instant) break;
    instant = adjusted;
  }
  return instant;
}

function shiftedDay(year: number, month: number, day: number, count: number): CalendarDay {
  const shifted = new Date(Date.UTC(year, month - 1, day + count));
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1, day: shifted.getUTCDate(), hour: 0, minute: 0 };
}

function weekdayOn(year: number, month: number, day: number): number {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function nextRunAt(schedule: RoutineSchedule, time: string, weekday: number, timezone: string, from: Date = new Date(), delayMinutes = 60): string {
  const zone = validateTimezone(timezone);
  const origin = from.getTime();
  if (schedule === 'once') {
    if (!Number.isInteger(delayMinutes) || delayMinutes < 1 || delayMinutes > 525600) throw new Error('INVALID_DELAY_MINUTES');
    return new Date(origin + delayMinutes * 60_000).toISOString();
  }
  if (schedule === 'hourly') return new Date(origin + 60 * 60_000).toISOString();
  const clock = validateTime(time);
  const target = validateWeekday(weekday, schedule);
  const base = zonedDay(zone, from);
  for (let offset = 0; offset < 8; offset++) {
    const date = shiftedDay(base.year, base.month, base.day, offset);
    if (schedule === 'weekly' && weekdayOn(date.year, date.month, date.day) !== target) continue;
    const instant = wallToInstant(zone, date.year, date.month, date.day, clock.hour, clock.minute);
    if (instant > origin) return new Date(instant).toISOString();
  }
  throw new Error('INVALID_SCHEDULE');
}

function fromRoutine(row: Row): Routine {
  return {
    id: text(row.id), userId: text(row.user_id), agentId: text(row.agent_id),
    name: text(row.name), prompt: text(row.prompt), schedule: text(row.schedule) as RoutineSchedule,
    time: text(row.time), weekday: Number(row.weekday), timezone: text(row.timezone),
    enabled: bool(row.enabled), lastRunAt: row.last_run_at ? text(row.last_run_at) : null,
    nextRunAt: row.next_run_at ? text(row.next_run_at) : null, createdAt: text(row.created_at), updatedAt: text(row.updated_at),
  };
}

export function listRoutines(store: Store, userId: string, agentId?: string): Routine[] {
  const rows = agentId
    ? store.db.prepare('SELECT * FROM routines WHERE user_id=? AND agent_id=? ORDER BY created_at DESC').all(userId, agentId)
    : store.db.prepare('SELECT * FROM routines WHERE user_id=? ORDER BY created_at DESC').all(userId);
  return (rows as Row[]).map(fromRoutine);
}

export function getRoutine(store: Store, userId: string, routineId: string): Routine | null {
  const row = store.db.prepare('SELECT * FROM routines WHERE id=? AND user_id=?').get(routineId, userId) as Row | undefined;
  return row ? fromRoutine(row) : null;
}

export function createRoutine(store: Store, userId: string, agentId: string, input: RoutineInput): Routine {
  const draft = normalizeRoutineInput(input);
  if (!store.agent(userId, agentId)) throw new Error('AGENT_NOT_FOUND');
  const stamp = now();
  const routine: Routine = {
    id: id('rtn'), userId, agentId, ...draft, lastRunAt: null,
    nextRunAt: draft.enabled ? nextRunAt(draft.schedule, draft.time, draft.weekday, draft.timezone, new Date(stamp), input.delayMinutes) : null,
    createdAt: stamp, updatedAt: stamp,
  };
  store.db.prepare(`INSERT INTO routines (id,user_id,agent_id,name,prompt,schedule,time,weekday,timezone,enabled,last_run_at,next_run_at,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,NULL,?,?,?)`)
    .run(routine.id, routine.userId, routine.agentId, routine.name, routine.prompt, routine.schedule,
      routine.time, routine.weekday, routine.timezone, draft.enabled ? 1 : 0, routine.nextRunAt ?? '', stamp, stamp);
  return routine;
}

export function updateRoutine(store: Store, userId: string, routineId: string, patch: Partial<RoutineInput>): Routine | null {
  const current = getRoutine(store, userId, routineId);
  if (!current) return null;
  const draft = normalizeRoutineInput({
    name: patch.name ?? current.name,
    prompt: patch.prompt ?? current.prompt,
    schedule: patch.schedule ?? current.schedule,
    time: patch.time ?? current.time,
    weekday: patch.weekday ?? current.weekday,
    timezone: patch.timezone ?? current.timezone,
    delayMinutes: patch.delayMinutes,
    enabled: patch.enabled ?? current.enabled,
  });
  const scheduleKeys: (keyof RoutineInput)[] = ['schedule', 'time', 'weekday', 'timezone', 'delayMinutes'];
  const scheduleTouched = scheduleKeys.some(key => patch[key] !== undefined);
  const reEnable = draft.enabled && !current.enabled;
  if (reEnable && draft.schedule === 'once' && patch.delayMinutes === undefined) throw new Error('ROUTINE_SCHEDULE_REQUIRED');
  const reschedule = scheduleTouched || reEnable;
  const nextRun = reschedule && draft.enabled ? nextRunAt(draft.schedule, draft.time, draft.weekday, draft.timezone, new Date(), patch.delayMinutes) : current.nextRunAt;
  const stamp = now();
  store.db.prepare('UPDATE routines SET name=?,prompt=?,schedule=?,time=?,weekday=?,timezone=?,enabled=?,next_run_at=?,updated_at=? WHERE id=? AND user_id=?')
    .run(draft.name, draft.prompt, draft.schedule, draft.time, draft.weekday, draft.timezone,
      draft.enabled ? 1 : 0, nextRun ?? '', stamp, current.id, userId);
  return { ...current, ...draft, nextRunAt: nextRun, updatedAt: stamp };
}

export function setRoutineEnabled(store: Store, userId: string, routineId: string, enabled: boolean): Routine | null {
  return updateRoutine(store, userId, routineId, { enabled });
}

export function deleteRoutine(store: Store, userId: string, routineId: string): boolean {
  const result = store.db.prepare('DELETE FROM routines WHERE id=? AND user_id=?').run(routineId, userId);
  return Number(result.changes) > 0;
}

export function runRoutine(store: Store, userId: string, routineId: string, run: RoutineRunner): Task | null {
  const routine = getRoutine(store, userId, routineId);
  if (!routine) return null;
  const stamp = now();
  store.db.prepare('UPDATE routines SET last_run_at=?, updated_at=? WHERE id=? AND user_id=?').run(stamp, stamp, routine.id, userId);
  const outcome = run(routine);
  if (outcome && typeof outcome === 'object' && 'then' in outcome) {
    void (outcome as Promise<Task | null | void>).catch(error => console.error('ANU_ROUTINE_RUN_ERROR', routine.id, error));
    return null;
  }
  return (outcome as Task | null | undefined) ?? null;
}

export function dueRoutines(store: Store, at: Date = new Date()): Routine[] {
  return (store.db.prepare('SELECT * FROM routines WHERE enabled=1 AND next_run_at<=? ORDER BY next_run_at').all(at.toISOString()) as Row[]).map(fromRoutine);
}

export class RoutineScheduler {
  private readonly store: Store;
  private readonly run: RoutineRunner;
  private readonly intervalMs: number;
  private readonly clock: () => Date;
  private readonly claimed = new Set<string>();
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(options: RoutineSchedulerOptions) {
    this.store = options.store;
    this.run = options.run;
    this.intervalMs = Math.max(MIN_INTERVAL_MS, options.intervalMs ?? DEFAULT_INTERVAL_MS);
    this.clock = options.clock ?? (() => new Date());
  }

  get polling(): boolean {
    return this.timer !== null;
  }

  start(): this {
    if (this.timer) return this;
    this.timer = setInterval(() => this.tick(), this.intervalMs);
    this.timer.unref?.();
    this.tick();
    return this;
  }

  stop(): this {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    return this;
  }

  tick(): number {
    const at = this.clock();
    let dispatched = 0;
    for (const routine of dueRoutines(this.store, at)) {
      if (this.claimed.has(routine.id)) continue;
      const stamp = now();
      const nextRun = routine.schedule === 'once' ? null : nextRunAt(routine.schedule, routine.time, routine.weekday, routine.timezone, at);
      const claim = this.store.db.prepare('UPDATE routines SET enabled=?, last_run_at=?, next_run_at=?, updated_at=? WHERE id=? AND enabled=1 AND next_run_at=?')
        .run(routine.schedule === 'once' ? 0 : 1, stamp, nextRun ?? '', stamp, routine.id, routine.nextRunAt);
      if (Number(claim.changes) !== 1) continue;
      this.claimed.add(routine.id);
      try {
        const outcome = this.run(routine);
        if (outcome && typeof outcome === 'object' && 'then' in outcome) {
          void (outcome as Promise<unknown>).catch(error => console.error('ANU_ROUTINE_RUN_ERROR', routine.id, error));
        }
        dispatched += 1;
      } catch (error) {
        console.error('ANU_ROUTINE_RUN_ERROR', routine.id, error);
      } finally {
        this.claimed.delete(routine.id);
      }
    }
    return dispatched;
  }
}

export function startRoutineScheduler(options: RoutineSchedulerOptions): RoutineScheduler {
  return new RoutineScheduler(options).start();
}