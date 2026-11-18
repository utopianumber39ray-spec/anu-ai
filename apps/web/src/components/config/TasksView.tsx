import { useEffect, useMemo, useState } from 'react';
import type { Bot, Routine, Task } from '@shared/types';
import { BotAvatarFor } from '../../avatar/BotAvatar';
import { api } from '../../lib/api';
import { configApi } from '../../lib/configApi';
import { relativeShort } from '../../lib/time';
import { plainText } from '../../lib/plainText';
import { useConfigUI, useVersion } from '../../configStore';
import { useStore } from '../../store';
import { Glyph } from './glyphs';
import { Icon } from '../Icon';
import { ConfirmButton, nextRunLabel } from './ui';
import './ui';

type Filter = 'all' | 'open' | 'done';
const STATE_LABEL: Record<Task['state'], string> = { working: 'جارٍ العمل', needs_input: 'بانتظارك', done: 'مكتملة' };
function openBot(bot?: Bot) {
  if (!bot) return;
  useStore.getState().selectBot(bot.id);
  useStore.getState().openMobileChat();
  useConfigUI.getState().setView('chat');
}
function when(task: Task): string {
  const time = relativeShort(task.updatedAt);
  return task.state === 'done' ? `اكتملت ${time}` : task.state === 'needs_input' ? `طُلب ردك ${time}` : `حُدثت ${time}`;
}
function TaskRow({ task, bot }: { task: Task; bot?: Bot }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const open = async () => {
    if (!bot || busy) return;
    setBusy(true); setError('');
    try {
      if (task.conversationId) await api.selectConversation(bot.id, task.conversationId);
      openBot(bot);
      await useStore.getState().loadRows(bot.id);
    } catch { setError('تعذر فتح محادثة هذه المهمة. حاول مرة أخرى.'); }
    finally { setBusy(false); }
  };
  return <div className={`task-row is-${task.state}`}>
    <button type="button" className="task-row__main" onClick={() => void open()} disabled={!bot || busy} title={bot ? `فتح محادثة ${bot.name}` : undefined}>
      <span className={`task-row__check is-${task.state}`} aria-hidden>{task.state === 'done' ? <Glyph name="check_circle" size={18} /> : <span className="task-row__ring" />}</span>
      <span className="task-row__text"><span className="task-row__title">{task.title}</span>{task.note && <span className="task-row__note">{plainText(task.note)}</span>}<span className="task-row__meta">{bot && <><BotAvatarFor bot={bot} size={14} /><span>{bot.name}</span><span aria-hidden>·</span></>}{task.mode === 'goal' && <><span>هدف مستمر · المحاولة {task.goalAttempt ?? 1}/{task.maxGoalAttempts ?? 12}</span><span aria-hidden>·</span></>}<span>{busy ? 'جارٍ فتح المحادثة…' : when(task)}</span></span></span>
      <span className={`task-chip is-${task.state}`}>{STATE_LABEL[task.state]}</span>
    </button>
    {error && <div className="cfg-error" role="alert">{error}</div>}
  </div>;
}
function RoutineRow({ routine, bot }: { routine: Routine; bot?: Bot }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const bump = useConfigUI(s => s.bump);
  const update = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true); setError('');
    try { await action(); bump('routines'); await useStore.getState().loadRoutines(routine.botId); }
    catch { setError('تعذر تحديث المهمة المجدولة. حاول مرة أخرى.'); }
    finally { setBusy(false); }
  };
  return <div className="task-row routine-task-row">
    <button type="button" className="task-row__main" onClick={() => openBot(bot)} disabled={!bot || busy} title={routine.prompt}>
      <span className="task-row__check" aria-hidden><Icon name="clock" size={17} /></span>
      <span className="task-row__text"><span className="task-row__title">{routine.name}</span><span className="task-row__note">{routine.description}</span><span className="task-row__meta">{bot && <><BotAvatarFor bot={bot} size={14} /><span>{bot.name}</span><span aria-hidden>·</span></>}<span>{nextRunLabel(routine.nextRunAt, routine.timezone) || (routine.lastRunAt ? `آخر تنفيذ ${relativeShort(routine.lastRunAt)}` : 'بانتظار الموعد')}</span></span></span>
      <span className="task-chip">{routine.enabled ? 'مجدولة' : 'متوقفة'}</span>
    </button>
    <div className="task-row__actions">
      <button type="button" className="cfg-icon-btn" disabled={busy} onClick={() => void update(() => configApi.setRoutine(routine.id, !routine.enabled))} aria-label={routine.enabled ? `إيقاف ${routine.name} مؤقتاً` : `استئناف ${routine.name}`} title={routine.enabled ? 'إيقاف مؤقت' : 'استئناف'}>{routine.enabled ? <Icon name="stop" size={14} /> : <Glyph name="play" size={14} />}</button>
      <ConfirmButton className="cfg-icon-btn cfg-btn--ghost-danger" disabled={busy} title="حذف المهمة المجدولة" confirmLabel="تأكيد" onConfirm={() => update(() => configApi.deleteRoutine(routine.id))}><Glyph name="trash" size={14} /></ConfirmButton>
    </div>
    {error && <div className="cfg-error" role="alert">{error}</div>}
  </div>;
}
function useTasks(): Task[] | null {
  const version = useVersion('tasks');
  const [tasks, setTasks] = useState<Task[] | null>(null);
  useEffect(() => {
    let alive = true;
    configApi.tasks().then(result => { if (alive) setTasks(result.tasks); }).catch(() => { if (alive) setTasks([]); });
    return () => { alive = false; };
  }, [version]);
  return tasks;
}
function useRoutines(): Routine[] | null {
  const version = useVersion('routines');
  const [routines, setRoutines] = useState<Routine[] | null>(null);
  useEffect(() => {
    let alive = true;
    configApi.routines().then(result => { if (alive) setRoutines(result.routines); }).catch(() => { if (alive) setRoutines([]); });
    return () => { alive = false; };
  }, [version]);
  return routines;
}
function sortTasks(list: Task[]) {
  const rank = { needs_input: 0, working: 1, done: 2 } as const;
  return [...list].sort((a, b) => rank[a.state] - rank[b.state] || b.updatedAt - a.updatedAt);
}
export function TasksView() {
  const bots = useStore(s => s.bots);
  const tasks = useTasks();
  const routines = useRoutines();
  const [filter, setFilter] = useState<Filter>('open');
  const byId = useMemo(() => new Map(bots.map(bot => [bot.id, bot])), [bots]);
  const counts = useMemo(() => ({ open: tasks?.filter(task => task.state !== 'done').length ?? 0, done: tasks?.filter(task => task.state === 'done').length ?? 0 }), [tasks]);
  const shown = useMemo(() => sortTasks((tasks ?? []).filter(task => filter === 'all' || (filter === 'done' ? task.state === 'done' : task.state !== 'done'))), [tasks, filter]);
  return <main className="chat tasks-view">
    <header className="tasks-view__header"><button type="button" className="tasks-view__back icon-btn icon-btn--bordered" onClick={() => { useConfigUI.getState().setView('chat'); useStore.getState().closeMobileChat(); }} aria-label="العودة إلى البوتات" title="العودة إلى البوتات"><Icon name="arrow_right" size={19} /></button><div className="segmented" role="tablist" aria-label="تصفية المهام">{([['open', `قيد التنفيذ${counts.open ? ` ${counts.open}` : ''}`], ['done', 'المكتملة'], ['all', 'الكل']] as [Filter, string][]).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? 'is-active' : ''} onClick={() => setFilter(id)}>{label}</button>)}</div><div className="tasks-view__title"><Glyph name="bell" size={18} /> المهام</div></header>
    <div className="tasks-view__scroll"><div className="tasks-view__inner">
      <section className="routine-manager" aria-label="المهام المجدولة"><div className="cfg-page__head"><div><div className="cfg-page__title">المهام المجدولة</div><div className="cfg-page__sub">اطلب الجدولة من الوكيل في المحادثة؛ تظهر هنا مواعيدها واستمراريتها.</div></div></div>{routines === null ? <div className="cfg-empty">جارٍ تحميل المهام المجدولة…</div> : routines.length > 0 ? <div className="task-list">{routines.map(routine => <RoutineRow key={routine.id} routine={routine} bot={byId.get(routine.botId)} />)}</div> : <div className="cfg-empty">لا توجد مهام مجدولة. اطلب من وكيلك مثلاً: «ذكّرني بهذا كل يوم الساعة 9».</div>}</section>
      <section className="tasks-activity" aria-label="مهام المحادثة">
        <div className="cfg-page__head"><div><div className="cfg-page__title">مهام المحادثة</div><div className="cfg-page__sub">ما ينفّذه الوكلاء الآن وما اكتمل من مهام داخل محادثاتهم.</div></div></div>
        {tasks === null ? <div className="cfg-empty">جارٍ التحميل…</div> : shown.length === 0 ? <div className="tasks-empty"><Glyph name="bell" size={28} opacity={0.35} /><div className="tasks-empty__title">{filter === 'done' ? 'لا توجد مهام مكتملة بعد' : 'لا توجد مهام قيد التنفيذ'}</div><div className="tasks-empty__sub">اطلب المهمة من الوكيل في المحادثة. يظهر هنا ما انتهى منه وما يزال يعمل عليه.</div></div> : <div className="task-list">{shown.map(task => <TaskRow key={task.id} task={task} bot={byId.get(task.botId)} />)}</div>}
      </section>
    </div></div>
  </main>;
}
export function TasksIsland() {
  const view = useConfigUI(s => s.view);
  const tasks = useTasks();
  const waiting = tasks?.filter(task => task.state === 'needs_input').length ?? 0;
  return <button type="button" className={`sidebar-island${view === 'tasks' ? ' is-active' : ''}`} onClick={() => useConfigUI.getState().setView(view === 'tasks' ? 'chat' : 'tasks')} title="المهام" aria-pressed={view === 'tasks'}><span className="sidebar-island__icon"><Glyph name="bell" size={18} /></span><span className="sidebar-island__label">المهام</span>{waiting > 0 && <span className="sidebar-island__count" aria-label={`${waiting} بانتظارك`}>{waiting}</span>}</button>;
}
