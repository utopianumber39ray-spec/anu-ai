import { useEffect, useRef, useState } from 'react';
import type { Bot, ComputerState, Routine } from '@shared/types';
import { BotAvatarFor } from '../avatar/BotAvatar';
import { api } from '../lib/api';
import { botVars } from '../lib/colors';
import { relativeShort } from '../lib/time';
import { displayName, useSelectedBot, useStore } from '../store';
import { useConfigUI } from '../configStore';
import { Icon } from './Icon';
import { ConversationHistory } from './ConversationHistory';

const TABS = [
  { id: 'tasks', label: 'المهام' },
  { id: 'conversations', label: 'المحادثات' },
  { id: 'activity', label: 'النشاط' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export function computerStatusText(c: ComputerState | null): string {
  switch (c?.status) {
    case 'running': return 'مستيقظ';
    case 'starting': case 'resuming': return 'جارٍ الإيقاظ…';
    case 'creating': return 'جارٍ الإعداد…';
    case 'suspending': return 'جارٍ الانتقال إلى النوم…';
    case 'error': return 'تعذر الوصول';
    case 'absent': return 'غير مهيأ';
    default: return 'نائم';
  }
}

function RoutineRow({ routine }: { routine: Routine }) {
  const timing = routine.lastRunAt
    ? `آخر تنفيذ ${relativeShort(routine.lastRunAt)}`
    : routine.nextRunAt ? `التنفيذ التالي ${relativeShort(routine.nextRunAt)}` : 'بانتظار تحديد الموعد التالي';
  return <button type="button" className="panel-row panel-row--routine panel-row--link" onClick={() => { useConfigUI.getState().setView('tasks'); useStore.getState().set({ detailsOpen: false }); }} title={routine.prompt}>
    <span className="panel-row__icon"><Icon name="clock" opacity={0.52} /></span>
    <span className="panel-row__text"><span className="panel-row__title">{routine.name}</span><span className="panel-row__sub">{routine.enabled ? routine.description || routine.schedule : 'متوقفة مؤقتاً'} · {timing}</span></span>
    <span className={`status-dot${routine.enabled ? ' is-working' : ''}`} aria-label={routine.enabled ? 'مفعلة' : 'متوقفة'} />
  </button>;
}

function ComputerCard({ bot }: { bot: Bot }) {
  const computer = useStore(s => s.computer);
  const set = useStore(s => s.set);
  const [shot, setShot] = useState<string | null>(null);
  const [wakeError, setWakeError] = useState<string | null>(null);
  const running = computer?.status === 'running';
  useEffect(() => { if (running) setWakeError(null); }, [running]);
  useEffect(() => {
    setShot(null);
    if (!running) return;
    let alive = true;
    let url: string | null = null;
    const load = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await fetch(`/api/bots/${bot.id}/screenshot`, { credentials: 'include', cache: 'no-store' });
        if (!alive || res.status === 204) return;
        if (res.status === 200) {
          const blob = await res.blob();
          if (!alive) return;
          const next = URL.createObjectURL(blob);
          setShot(next);
          if (url) URL.revokeObjectURL(url);
          url = next;
        }
      } catch { /* keep last frame */ }
    };
    void load();
    const timer = setInterval(() => void load(), 4000);
    return () => { alive = false; clearInterval(timer); if (url) URL.revokeObjectURL(url); };
  }, [bot.id, running]);
  const busy = computer?.status === 'starting' || computer?.status === 'resuming' || computer?.status === 'creating';
  return <div className="panel-card">
    <div className="panel-row panel-row--computer" role="button" tabIndex={0} onClick={() => set({ viewerOpen: true })} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); set({ viewerOpen: true }); } }}>
      <span className="panel-row__text"><span className="panel-row__title">حاسوب البوت</span><span className="panel-row__meta">{computerStatusText(computer)}{computer?.error && computer.status === 'error' ? ` · ${computer.error}` : ''}</span></span>
      <span className={`computer-thumb${shot ? ' has-shot' : ''}`}>{shot ? <img src={shot} alt="شاشة البوت" /> : running || busy ? <span className="computer-thumb__awake"><span className={`status-dot ${busy ? 'is-attention' : 'is-working'}`} /></span> : <BotAvatarFor bot={bot} size={34} className="computer-thumb__face" />}</span>
    </div>
    {!running && !busy && computer?.status !== 'absent' && <button type="button" className="panel-row panel-row--action" onClick={() => { setWakeError(null); api.ensureComputer().catch(() => setWakeError('تعذر إيقاظ الحاسوب. أعد المحاولة.')); }}><Icon name="monitor" size={14} opacity={0.56} /> إيقاظ الحاسوب</button>}
    {wakeError && <div className="card__error" role="alert">{wakeError}</div>}
  </div>;
}

export function DetailsPanel({ closing = false }: { closing?: boolean }) {
  const bot = useSelectedBot();
  const [tab, setTab] = useState<TabId>('activity');
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  const onTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const current = TABS.findIndex((t) => t.id === tab);
    const rtl = document.dir === 'rtl';
    let next = current;
    if (e.key === 'ArrowRight') next = rtl ? current - 1 : current + 1;
    else if (e.key === 'ArrowLeft') next = rtl ? current + 1 : current - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = TABS.length - 1;
    else return;
    e.preventDefault();
    const id = TABS[Math.min(Math.max(next, 0), TABS.length - 1)].id;
    setTab(id);
    tabRefs.current[id]?.focus();
  };
  const routines = useStore(s => bot ? s.routines[bot.id] : undefined);
  const set = useStore(s => s.set);
  if (!bot) return null;
  return <aside className={`details${closing ? ' is-closing' : ''}`} style={botVars(bot.avatarColor)} aria-label="تفاصيل المحادثة">
    <div className="details__top"><button type="button" className="icon-btn icon-btn--bordered" onClick={() => set({ detailsOpen: false })} aria-label="إغلاق التفاصيل" title="العودة"><Icon name="arrow_right" size={17} opacity={0.8} /></button></div>
    <div className="details__scroll">
      <div className="details__identity"><div className="details__portrait"><BotAvatarFor bot={bot} size={64} /><button type="button" className="icon-btn icon-btn--bordered details__edit" onClick={() => useConfigUI.getState().openBotSettings(bot.id)} aria-label={`تعديل ${displayName(bot)}`} title="تعديل البوت"><Icon name="edit" size={15} opacity={0.7} /></button></div><div className="details__name" title={displayName(bot)}>{displayName(bot)}</div></div>
      <div className="details__tabs" role="tablist" aria-label="أقسام البروفايل" onKeyDown={onTabKeyDown}>
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => { tabRefs.current[t.id] = el; }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-controls={`panel-${t.id}`}
            aria-selected={tab === t.id}
            tabIndex={tab === t.id ? 0 : -1}
            className={tab === t.id ? 'is-active' : ''}
            onClick={() => setTab(t.id)}
          >{t.label}</button>
        ))}
      </div>
      <div className="details__sections" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0}>
        {tab === 'activity' && <>
          <section><div className="section-label">الحاسوب</div><ComputerCard bot={bot} /></section>
          <section><div className="section-label section-label--row"><span>المهام المجدولة</span></div>{routines?.length ? <div className="panel-card">{routines.map(routine => <RoutineRow key={routine.id} routine={routine} />)}</div> : <div className="panel-empty">اطلب من الوكيل في المحادثة جدولة مهمة، وستظهر هنا.</div>}</section>
        </>}
        {tab === 'tasks' && <section><div className="section-label section-label--row"><span>المهام المجدولة</span></div>{routines?.length ? <div className="panel-card">{routines.map(routine => <RoutineRow key={routine.id} routine={routine} />)}</div> : <div className="panel-empty">اطلب من الوكيل في المحادثة جدولة مهمة، وستظهر هنا.</div>}</section>}
        {tab === 'conversations' && <ConversationHistory bot={bot} />}
      </div>
    </div>
  </aside>;
}
