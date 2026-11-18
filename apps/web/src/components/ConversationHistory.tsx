import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Bot } from '@shared/types';
import { api, type ConversationSummary } from '../lib/api';
import { displayName, useStore } from '../store';
import { useMobileLayout } from '../lib/mobileLayout';
import { relativeShort } from '../lib/time';
import { Icon } from './Icon';

const PROFILE_LIMIT = 5;

export function ConversationHistory({ bot }: { bot: Bot }) {
  const set = useStore((s) => s.set);
  const loadRows = useStore((s) => s.loadRows);
  const mobile = useMobileLayout();
  const [items, setItems] = useState<ConversationSummary[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [allOpen, setAllOpen] = useState(false);
  const [allClosing, setAllClosing] = useState(false);
  const load = useCallback(async () => {
    setError(null);
    try { const result = await api.conversations(bot.id); setItems(result.conversations); }
    catch (e) { setError((e as Error).message || 'تعذر تحميل المحادثات'); setItems([]); }
  }, [bot.id]);
  useEffect(() => { setItems(null); void load(); }, [load]);
  const finish = async () => { await loadRows(bot.id); if (mobile) set({ detailsOpen: false }); };
  const select = async (conversationId: string) => {
    if (busy) return;
    setBusy(conversationId); setError(null);
    try { await api.selectConversation(bot.id, conversationId); await finish(); setAllOpen(false); }
    catch (e) { setError((e as Error).message || 'تعذر فتح هذه المحادثة'); setBusy(null); }
  };
  const fresh = async () => {
    if (busy) return;
    setBusy('new'); setError(null);
    try { await api.fresh(bot.id); await finish(); setAllOpen(false); }
    catch (e) { setError((e as Error).message || 'تعذر بدء محادثة جديدة'); setBusy(null); }
  };
  const row = (conversation: ConversationSummary) => <button key={conversation.id} type="button" className={`conversation-row${conversation.active ? ' is-active' : ''}`} onClick={() => void select(conversation.id)} disabled={!!busy} aria-label={`فتح محادثة ${conversation.title}`}>
    <span className="conversation-row__icon"><Icon name="chat_filled" size={17} opacity={0.56} /></span>
    <span className="conversation-row__text"><span className="conversation-row__title">{conversation.title}</span><span className="conversation-row__date">آخر نشاط {relativeShort(conversation.lastMessageAt)}</span></span>
    <span className="conversation-row__state">{busy === conversation.id ? 'جارٍ الفتح…' : conversation.active ? 'الحالية' : <Icon name="chev_right" size={14} opacity={0.56} />}</span>
  </button>;
  const list = <div className="profile-conversations__list" aria-busy={items === null}>
    {items === null ? <div className="cfg-empty">جارٍ تحميل المحادثات…</div> : items.length === 0 && !error ? <div className="cfg-empty">لا توجد محادثات بعد.</div> : items.map(row)}
  </div>;
  return <>
    <section className="profile-conversations" aria-label={`المحادثات مع ${displayName(bot)}`}>
      <div className="section-label section-label--row"><span>المحادثات</span><span className="conversation-head-actions"><button type="button" className="btn btn--secondary btn--sm" onClick={fresh} disabled={!!busy}><Icon name="plus" size={12} />محادثة جديدة</button><button type="button" className="btn btn--secondary btn--sm" onClick={() => setAllOpen(true)}>عرض الكل</button></span></div>
      {error && <div className="cfg-error" role="alert">{error}</div>}
      {items === null ? list : <div className="profile-conversations__list">{items.slice(0, PROFILE_LIMIT).map(row)}</div>}
      {items && items.length > PROFILE_LIMIT && <button type="button" className="link-btn link-btn--small" onClick={() => setAllOpen(true)}>عرض {items.length - PROFILE_LIMIT} محادثة أخرى</button>}
      {error && <button type="button" className="btn btn--secondary btn--sm" onClick={() => { setItems(null); void load(); }} disabled={!!busy}>إعادة المحاولة</button>}
    </section>
    {allOpen && createPortal(<div className={`conv-page${allClosing ? ' is-closing' : ''}`} role="dialog" aria-modal="true" aria-label="كل المحادثات">
      <header className="conv-page__header"><button type="button" className="icon-btn icon-btn--bordered" onClick={() => { setAllClosing(true); window.setTimeout(() => { setAllOpen(false); setAllClosing(false); }, 200); }} aria-label="إغلاق المحادثات" title="العودة"><Icon name="arrow_right" size={19} /></button><span className="conv-page__title">المحادثات</span></header>
      <div className="conv-page__body">
        {error && <div className="cfg-error" role="alert">{error}</div>}
        {list}
        <button type="button" className="btn btn--primary" onClick={fresh} disabled={!!busy}><Icon name="plus" size={12} />محادثة جديدة</button>
      </div>
    </div>, document.body)}
  </>;
}
