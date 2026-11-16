import { useEffect, useState } from 'react';
import type { Bot, ComputerState, Routine } from '@shared/types';
import { BotAvatarFor } from '../avatar/BotAvatar';
import { api } from '../lib/api';
import { botVars } from '../lib/colors';
import { relativeShort } from '../lib/time';
import { displayName, useSelectedBot, useStore } from '../store';
import { Icon } from './Icon';
import { MembersCard } from './MembersCard';
import { BotProfileSettings } from './config/BotSettingsModal';
import { ConversationHistory } from './ConversationHistory';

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

function RoutineRow({ routine, onOpen }: { routine: Routine; onOpen: () => void }) {
  const timing = routine.lastRunAt
    ? `آخر تنفيذ ${relativeShort(routine.lastRunAt)}`
    : routine.nextRunAt ? `التنفيذ التالي ${relativeShort(routine.nextRunAt)}` : 'بانتظار تحديد الموعد التالي';
  return <button type="button" className="panel-row panel-row--routine panel-row--link" onClick={onOpen} title={routine.prompt}>
    <span className="panel-row__icon"><Icon name="clock" opacity={0.52} /></span>
    <span className="panel-row__text"><span className="panel-row__title">{routine.name}</span><span className="panel-row__sub">{routine.enabled ? routine.description || routine.schedule : 'متوقفة مؤقتاً'} · {timing}</span></span>
    <span className={`status-dot${routine.enabled ? ' is-working' : ''}`} aria-label={routine.enabled ? 'مفعلة' : 'متوقفة'} />
  </button>;
}

function ComputerCard({ bot }: { bot: Bot }) {
  const computer = useStore(s => s.computer);
  const set = useStore(s => s.set);
  const [shot, setShot] = useState<string | null>(null);
  const running = computer?.status === 'running';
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
      <span className={`computer-thumb${shot ? ' has-shot' : ''}`}>{shot ? <img src={shot} alt="شاشة البوت" /> : running || busy ? <span className="computer-thumb__awake"><span className={`status-dot ${busy ? 'is-attention' : 'is-working'}`} /></span> : <><span className="computer-thumb__face"><i /><i /></span><span className="computer-thumb__z1">z</span><span className="computer-thumb__z2">z</span></>}</span>
    </div>
    {!running && !busy && <button type="button" className="panel-row panel-row--action" onClick={() => api.ensureComputer().catch(() => {})}><Icon name="monitor" size={14} opacity={0.56} /> إيقاظ الحاسوب</button>}
  </div>;
}

type ProfileTab = 'activity' | 'conversations' | 'settings';
const tabs: { id: ProfileTab; label: string }[] = [{ id: 'activity', label: 'النشاط' }, { id: 'conversations', label: 'المحادثات' }, { id: 'settings', label: 'الإعدادات' }];

export function DetailsPanel() {
  const bot = useSelectedBot();
  const routines = useStore(s => bot ? s.routines[bot.id] : undefined);
  const set = useStore(s => s.set);
  const [tab, setTab] = useState<ProfileTab>('activity');
  useEffect(() => {
    const listener = (event: Event) => {
      const next = (event as CustomEvent<ProfileTab>).detail;
      if (tabs.some(item => item.id === next)) setTab(next);
    };
    window.addEventListener('anu:profile-tab', listener);
    return () => window.removeEventListener('anu:profile-tab', listener);
  }, []);
  useEffect(() => { setTab('activity'); }, [bot?.id]);
  if (!bot) return null;
  return <aside className="details" style={botVars(bot.avatarColor)} aria-label="تفاصيل المحادثة">
    <div className="details__top"><button type="button" className="icon-btn icon-btn--bordered" onClick={() => set({ detailsOpen: false })} aria-label="إغلاق التفاصيل"><Icon name="close" opacity={0.92} /></button></div>
    <div className="details__scroll">
      <div className="details__identity"><div className="details__portrait"><BotAvatarFor bot={bot} size={64} /><button type="button" className="icon-btn icon-btn--bordered details__edit" onClick={() => setTab('settings')} aria-label={`تعديل ${displayName(bot)}`} title="تعديل البوت"><Icon name="edit" size={15} opacity={0.7} /></button></div><div className="details__name" title={displayName(bot)}>{displayName(bot)}</div></div>
      <div className="details__tabs"><div className="segmented" role="tablist" aria-label="أقسام بروفايل البوت">{tabs.map(item => <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? 'is-active' : ''} onClick={() => setTab(item.id)}>{item.label}</button>)}</div></div>
      {tab === 'activity' && <div className="details__sections">
        {bot.kind !== 'room' && <section><div className="section-label section-label--row"><span>المهام المجدولة</span><button type="button" className="link-btn link-btn--small" onClick={() => setTab('conversations')}>متابعة في المحادثة</button></div><div className="panel-card">{routines?.length ? routines.map(routine => <RoutineRow key={routine.id} routine={routine} onOpen={() => setTab('conversations')} />) : <div className="panel-empty">لا توجد مهام مجدولة. اطلب ذلك في المحادثة، مثلاً «أرسل لي ملخصاً كل يوم عمل في الثامنة صباحاً».</div>}</div></section>}
        {bot.kind !== 'room' && <section><div className="section-label">الحاسوب</div><ComputerCard bot={bot} /></section>}
        {bot.kind === 'room' && <section><div className="section-label">الأعضاء</div><MembersCard room={bot} /></section>}
      </div>}
      {tab === 'conversations' && <div className="details__sections"><ConversationHistory bot={bot} /></div>}
      {tab === 'settings' && <BotProfileSettings bot={bot} initialTab="general" onClose={() => set({ detailsOpen: false })} />}
    </div>
  </aside>;
}
