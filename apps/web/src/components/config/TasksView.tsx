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
function when(t: Task): string {
  const time = relativeShort(t.updatedAt);
  return t.state === 'done' ? `اكتملت ${time}` : t.state === 'needs_input' ? `طُلب ردك ${time}` : `حُدثت ${time}`;
}
function TaskRow({ t, bot, showBot }: { t: Task; bot?: Bot; showBot: boolean }) {
  const open = () => { if (bot) { useStore.getState().selectBot(bot.id); useStore.getState().openMobileChat(); useConfigUI.getState().setView('chat'); } };
  return (
    <button type="button" className={`task-row is-${t.state}`} onClick={open} disabled={!bot} title={bot ? `فتح ${bot.name}` : undefined}>
      <span className={`task-row__check is-${t.state}`} aria-hidden>{t.state === 'done' ? <Glyph name="check_circle" size={18} /> : <span className="task-row__ring" />}</span>
      <span className="task-row__text"><span className="task-row__title">{t.title}</span>{t.note && <span className="task-row__note">{t.note}</span>}<span className="task-row__meta">{showBot && bot && <><BotAvatarFor bot={bot} size={14} /><span>{bot.name}</span><span aria-hidden>·</span></>}<span>{when(t)}</span></span></span>
      <span className={`task-chip is-${t.state}`}>{STATE_LABEL[t.state]}</span>
    </button>
  );
}
function useTasks(botId?: string): Task[] | null {
  const v = useVersion(botId ? `tasks:${botId}` : 'tasks');
  const [tasks, setTasks] = useState<Task[] | null>(null);
  useEffect(() => {
    let alive = true;
    (botId ? configApi.botTasks(botId) : configApi.tasks()).then((r) => { if (alive) setTasks(r.tasks); }).catch(() => { if (alive) setTasks([]); });
    return () => { alive = false; };
  }, [botId, v]);
  return tasks;
}
function sortTasks(list: Task[]) {
  const rank = { needs_input: 0, working: 1, done: 2 } as const;
  return [...list].sort((a, b) => rank[a.state] - rank[b.state] || b.updatedAt - a.updatedAt);
}
export function TasksView() {
  const bots = useStore((s) => s.bots);
  const tasks = useTasks();
  const [filter, setFilter] = useState<Filter>('open');
  const byId = useMemo(() => new Map(bots.map((b) => [b.id, b])), [bots]);
  const counts = useMemo(() => ({ open: tasks?.filter((t) => t.state !== 'done').length ?? 0, done: tasks?.filter((t) => t.state === 'done').length ?? 0 }), [tasks]);
  const shown = useMemo(() => sortTasks((tasks ?? []).filter((t) => filter === 'all' || (filter === 'done' ? t.state === 'done' : t.state !== 'done'))), [tasks, filter]);
  return (
    <main className="chat tasks-view">
      <header className="tasks-view__header"><MobileBackButton /><div className="tasks-view__title">المهام</div><div className="segmented" role="tablist" aria-label="تصفية المهام">
        {([['open', `قيد التنفيذ${counts.open ? ` ${counts.open}` : ''}`], ['done', 'المكتملة'], ['all', 'الكل']] as [Filter, string][]).map(([f, label]) => <button key={f} type="button" role="tab" aria-selected={filter === f} className={filter === f ? 'is-active' : ''} onClick={() => setFilter(f)}>{label}</button>)}
      </div></header>
      <div className="tasks-view__scroll"><div className="tasks-view__inner">
        {tasks === null ? <div className="cfg-empty">جارٍ التحميل…</div> : shown.length === 0 ? <div className="tasks-empty"><Glyph name="tasks" size={28} opacity={0.35} /><div className="tasks-empty__title">{filter === 'done' ? 'لا توجد مهام مكتملة بعد' : 'لا توجد مهام قيد التنفيذ'}</div><div className="tasks-empty__sub">اطلب من بوت مهمة متعددة الأجزاء، وسيظهر كل جزء في صف هنا لتتابع التقدم بسهولة.</div></div> : <div className="task-list">{shown.map((t) => <TaskRow key={t.id} t={t} bot={byId.get(t.botId)} showBot />)}</div>}
      </div></div>
    </main>
  );
}
export function TasksIsland() {
  const view = useConfigUI((s) => s.view);
  const tasks = useTasks();
  const waiting = tasks?.filter((t) => t.state === 'needs_input').length ?? 0;
  return <button type="button" className={`sidebar-island${view === 'tasks' ? ' is-active' : ''}`} onClick={() => useConfigUI.getState().setView(view === 'tasks' ? 'chat' : 'tasks')} title="المهام" aria-pressed={view === 'tasks'}><span className="sidebar-island__icon"><Glyph name="tasks" size={18} /></span><span className="sidebar-island__label">المهام</span>{waiting > 0 && <span className="sidebar-island__count" aria-label={`${waiting} بانتظارك`}>{waiting}</span>}</button>;
}
export function BotTasks({ bot }: { bot: Bot }) {
  const tasks = useTasks(bot.id);
  const sorted = useMemo(() => sortTasks(tasks ?? []), [tasks]);
  return <div className="details__sections"><section><div className="section-label section-label--row"><span>المهام</span><button type="button" className="link-btn link-btn--small" onClick={() => useConfigUI.getState().setView('tasks')}>عرض الكل</button></div>
    {tasks === null ? <div className="panel-card"><div className="panel-empty">جارٍ التحميل…</div></div> : sorted.length === 0 ? <div className="panel-card"><div className="panel-empty">لا توجد مهام بعد. اطلب من {bot.name} عدة أشياء معاً وستُتابع هنا.</div></div> : <div className="panel-card task-list task-list--compact">{sorted.map((t) => <TaskRow key={t.id} t={t} bot={bot} showBot={false} />)}</div>}
  </section></div>;
}
