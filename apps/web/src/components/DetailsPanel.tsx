import { useEffect, useState } from 'react';
import type { Bot, ComputerState, Routine } from '@shared/types';
import { BotAvatarFor } from '../avatar/BotAvatar';
import { api } from '../lib/api';
import { botVars } from '../lib/colors';
import { displayName, useSelectedBot, useStore } from '../store';
import { Icon } from './Icon';
import { VoiceSettings } from './VoiceSettings';
import { MembersCard } from './MembersCard';
import { useConfigUI } from '../configStore';
import { Glyph } from './config/glyphs';
import { LibraryTab } from './config/LibraryTab';
import { BotTasks } from './config/TasksView';

export function computerStatusText(c: ComputerState | null): string {
  switch (c?.status) {
    case 'running': return 'مستيقظ';
    case 'starting': case 'resuming': return 'جارٍ الإيقاظ…';
    case 'creating': return 'جارٍ الإعداد…';
    case 'suspending': return 'جارٍ الانتقال إلى النوم…';
    case 'error': return 'تعذر الوصول';
    default: return 'نائم';
  }
}
function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`toggle${on ? ' is-on' : ''}`} onClick={() => onChange(!on)}><span className="toggle__knob" /></button>;
}
function RoutineRow({ r }: { r: Routine }) {
  const [enabled, setEnabled] = useState(r.enabled);
  useEffect(() => setEnabled(r.enabled), [r.enabled]);
  const toggle = async (v: boolean) => { setEnabled(v); try { await api.setRoutine(r.id, v); } catch { setEnabled(!v); } };
  return <div className="panel-row panel-row--routine" title={r.prompt}><span className="panel-row__icon"><Icon name="clock" opacity={0.52} /></span><span className="panel-row__text"><span className="panel-row__title">{r.name}</span><span className="panel-row__sub">{enabled ? r.description || r.schedule : 'متوقفة مؤقتاً'}</span></span><Toggle on={enabled} onChange={toggle} label={`${r.name} ${enabled ? 'مفعلة' : 'متوقفة'}`} /></div>;
}
function ComputerCard({ bot }: { bot: Bot }) {
  const computer = useStore((s) => s.computer);
  const set = useStore((s) => s.set);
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
        if (!alive) return;
        if (res.status === 204) { setShot(null); return; }
        if (res.status === 200) { const blob = await res.blob(); if (!alive) return; const next = URL.createObjectURL(blob); setShot(next); if (url) URL.revokeObjectURL(url); url = next; }
      } catch { /* keep last frame */ }
    };
    load();
    const t = setInterval(load, 4000);
    return () => { alive = false; clearInterval(t); if (url) URL.revokeObjectURL(url); };
  }, [bot.id, running]);
  const busy = computer?.status === 'starting' || computer?.status === 'resuming' || computer?.status === 'creating';
  return <div className="panel-card">
    <div className="panel-row panel-row--computer" role="button" tabIndex={0} onClick={() => set({ viewerOpen: true })} onKeyDown={(e) => { if (e.key === 'Enter') set({ viewerOpen: true }); }}>
      <span className="panel-row__text"><span className="panel-row__title">حاسوب البوت</span><span className="panel-row__meta">{computerStatusText(computer)}{computer?.error && computer.status === 'error' ? ` · ${computer.error}` : ''}</span></span>
      <span className={`computer-thumb${shot ? ' has-shot' : ''}`}>{shot ? <img src={shot} alt="شاشة البوت" /> : running || busy ? <span className="computer-thumb__awake"><span className={`status-dot ${busy ? 'is-attention' : 'is-working'}`} /></span> : <><span className="computer-thumb__face"><i /><i /></span><span className="computer-thumb__z1">z</span><span className="computer-thumb__z2">z</span></>}</span>
    </div>
    {!running && !busy && <button type="button" className="panel-row panel-row--action" onClick={() => api.ensureComputer().catch(() => {})}><Icon name="monitor" size={14} opacity={0.56} /> إيقاظ الحاسوب</button>}
  </div>;
}
export function DetailsPanel() {
  const bot = useSelectedBot();
  const routines = useStore((s) => (bot ? s.routines[bot.id] : undefined));
  const set = useStore((s) => s.set);
  const [tab, setTab] = useState<'activity' | 'tasks' | 'library'>('activity');
  if (!bot) return null;
  return (
    <aside className="details" style={botVars(bot.avatarColor)} aria-label="تفاصيل المحادثة">
      <div className="details__top"><button type="button" className="icon-btn icon-btn--bordered details__gear" onClick={() => useConfigUI.getState().openBotSettings(bot.id)} aria-label="إعدادات البوت" title="إعدادات البوت"><Glyph name="gear" size={16} opacity={0.7} /></button><button type="button" className="icon-btn icon-btn--bordered" onClick={() => set({ detailsOpen: false })} aria-label="إغلاق التفاصيل"><Icon name="close" opacity={0.92} /></button></div>
      <div className="details__scroll">
        <div className="details__identity"><BotAvatarFor bot={bot} size={64} /><div className="details__name" title={displayName(bot)}>{displayName(bot)}</div></div>
        <div className="details__tabs"><div className="segmented"><button type="button" className={tab === 'activity' ? 'is-active' : ''} onClick={() => setTab('activity')}>النشاط</button><button type="button" className={tab === 'tasks' ? 'is-active' : ''} onClick={() => setTab('tasks')}>المهام</button><button type="button" className={tab === 'library' ? 'is-active' : ''} onClick={() => setTab('library')}>المكتبة</button></div></div>
        {tab === 'activity' ? <div className="details__sections">
          <section><div className="section-label section-label--row"><span>المهام المجدولة</span><button type="button" className="link-btn link-btn--small" onClick={() => useConfigUI.getState().openBotSettings(bot.id, 'routines')}>إدارة</button></div><div className="panel-card">{routines?.length ? routines.map((r) => <RoutineRow key={r.id} r={r} />) : <div className="panel-empty">لا توجد مهام مجدولة. اطلب ذلك في المحادثة، مثلاً «أرسل لي ملخصاً كل يوم عمل في الثامنة صباحاً».</div>}</div></section>
          {bot.kind === 'room' && <section><div className="section-label">الأعضاء</div><MembersCard room={bot} /></section>}
          {bot.kind !== 'room' && <><section><div className="section-label">الحاسوب</div><ComputerCard bot={bot} /></section><section><div className="section-label">المحادثة الصوتية</div><VoiceSettings bot={bot} /></section></>}
        </div> : tab === 'tasks' ? <BotTasks bot={bot} /> : <LibraryTab bot={bot} />}
      </div>
    </aside>
  );
}
