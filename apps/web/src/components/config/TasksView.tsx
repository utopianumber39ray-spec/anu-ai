import { useEffect, useMemo, useState } from 'react';
import type { Bot, Task } from '@shared/types';
import { BotAvatarFor } from '../../avatar/BotAvatar';
import { configApi } from '../../lib/configApi';
import { relativeShort } from '../../lib/time';
import { useConfigUI, useVersion } from '../../configStore';
import { useStore } from '../../store';
import { Glyph } from './glyphs';
import { MobileBackButton } from '../MobileBackButton';
import './ui';

type Filter = 'all' | 'open' | 'done';
const STATE_LABEL: Record<Task['state'], string> = { working: 'جارٍ العمل', needs_input: 'بانتظارك', done: 'مكتملة' };
function when(task: Task): string {
  const time = relativeShort(task.updatedAt);
  return task.state === 'done' ? `اكتملت ${time}` : task.state === 'needs_input' ? `طُلب ردك ${time}` : `حُدثت ${time}`;
}
function TaskRow({ task, bot }: { task: Task; bot?: Bot }) {
  const open = () => {
    if (!bot) return;
    useStore.getState().selectBot(bot.id);
    useStore.getState().openMobileChat();
    useConfigUI.getState().setView('chat');
  };
  return <button type="button" className={`task-row is-${task.state}`} onClick={open} disabled={!bot} title={bot ? `فتح محادثة ${bot.name}` : undefined}>
    <span className={`task-row__check is-${task.state}`} aria-hidden>{task.state === 'done' ? <Glyph name="check_circle" size={18} /> : <span className="task-row__ring" />}</span>
    <span className="task-row__text"><span className="task-row__title">{task.title}</span>{task.note && <span className="task-row__note">{task.note}</span>}<span className="task-row__meta">{bot && <><BotAvatarFor bot={bot} size={14} /><span>{bot.name}</span><span aria-hidden>·</span></>}{task.mode === 'goal' && <><span>هدف مستمر · المحاولة {task.goalAttempt ?? 1}/{task.maxGoalAttempts ?? 12}</span><span aria-hidden>·</span></>}<span>{when(task)}</span></span></span>
    <span className={`task-chip is-${task.state}`}>{STATE_LABEL[task.state]}</span>
  </button>;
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
function sortTasks(list: Task[]) {
  const rank = { needs_input: 0, working: 1, done: 2 } as const;
  return [...list].sort((a, b) => rank[a.state] - rank[b.state] || b.updatedAt - a.updatedAt);
}
export function TasksView() {
  const bots = useStore(s => s.bots);
  const tasks = useTasks();
  const [filter, setFilter] = useState<Filter>('open');
  const byId = useMemo(() => new Map(bots.map(bot => [bot.id, bot])), [bots]);
  const counts = useMemo(() => ({ open: tasks?.filter(task => task.state !== 'done').length ?? 0, done: tasks?.filter(task => task.state === 'done').length ?? 0 }), [tasks]);
  const shown = useMemo(() => sortTasks((tasks ?? []).filter(task => filter === 'all' || (filter === 'done' ? task.state === 'done' : task.state !== 'done'))), [tasks, filter]);
  return <main className="chat tasks-view">
    <header className="tasks-view__header"><MobileBackButton /><div className="tasks-view__title">المهام</div><div className="segmented" role="tablist" aria-label="تصفية المهام">{([['open', `قيد التنفيذ${counts.open ? ` ${counts.open}` : ''}`], ['done', 'المكتملة'], ['all', 'الكل']] as [Filter, string][]).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? 'is-active' : ''} onClick={() => setFilter(id)}>{label}</button>)}</div></header>
    <div className="tasks-view__scroll"><div className="tasks-view__inner">
      {tasks === null ? <div className="cfg-empty">جارٍ التحميل…</div> : shown.length === 0 ? <div className="tasks-empty"><Glyph name="tasks" size={28} opacity={0.35} /><div className="tasks-empty__title">{filter === 'done' ? 'لا توجد مهام مكتملة بعد' : 'لا توجد مهام قيد التنفيذ'}</div><div className="tasks-empty__sub">اطلب المهمة من الوكيل في المحادثة. يظهر هنا ما انتهى منه وما يزال يعمل عليه.</div></div> : <div className="task-list">{shown.map(task => <TaskRow key={task.id} task={task} bot={byId.get(task.botId)} />)}</div>}
    </div></div>
  </main>;
}
export function TasksIsland() {
  const view = useConfigUI(s => s.view);
  const tasks = useTasks();
  const waiting = tasks?.filter(task => task.state === 'needs_input').length ?? 0;
  return <button type="button" className={`sidebar-island${view === 'tasks' ? ' is-active' : ''}`} onClick={() => useConfigUI.getState().setView(view === 'tasks' ? 'chat' : 'tasks')} title="المهام" aria-pressed={view === 'tasks'}><span className="sidebar-island__icon"><Glyph name="tasks" size={18} /></span><span className="sidebar-island__label">المهام</span>{waiting > 0 && <span className="sidebar-island__count" aria-label={`${waiting} بانتظارك`}>{waiting}</span>}</button>;
}
