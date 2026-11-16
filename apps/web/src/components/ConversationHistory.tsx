import { useCallback, useEffect, useState } from 'react';
import type { Bot } from '@shared/types';
import { api, type ConversationSummary } from '../lib/api';
import { displayName, useStore } from '../store';
import { useMobileLayout } from '../lib/mobileLayout';
import { relativeShort } from '../lib/time';
import { Icon } from './Icon';

export function ConversationHistory({ bot }: { bot: Bot }) {
  const set = useStore(s => s.set);
  const loadRows = useStore(s => s.loadRows);
  const mobile = useMobileLayout();
  const [items, setItems] = useState<ConversationSummary[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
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
    try { await api.selectConversation(bot.id, conversationId); await finish(); }
    catch (e) { setError((e as Error).message || 'تعذر فتح هذه المحادثة'); setBusy(null); }
  };
  const fresh = async () => {
    if (busy) return;
    setBusy('new'); setError(null);
    try { await api.fresh(bot.id); await finish(); }
    catch (e) { setError((e as Error).message || 'تعذر بدء محادثة جديدة'); setBusy(null); }
  };
  return <section className="profile-conversations" aria-label={`المحادثات مع ${displayName(bot)}`}>
    <div className="section-label section-label--row"><span>محادثاتك مع {displayName(bot)}</span><button type="button" className="btn btn--secondary btn--sm" onClick={fresh} disabled={!!busy}><Icon name="plus" size={12} />محادثة جديدة</button></div>
    <p className="profile-conversations__intro">اختر محادثة لمتابعتها، أو ابدأ واحدة جديدة. تبقى رسائلك السابقة محفوظة هنا.</p>
    {error && <div className="cfg-error" role="alert">{error}</div>}
    <div className="profile-conversations__list" aria-busy={items === null}>
      {items === null ? <div className="cfg-empty">جارٍ تحميل المحادثات…</div> : items.length === 0 && !error ? <div className="cfg-empty">لا توجد محادثات بعد.</div> : items.map(conversation => <button key={conversation.id} type="button" className={`conversation-row${conversation.active ? ' is-active' : ''}`} onClick={() => void select(conversation.id)} disabled={!!busy} aria-label={`فتح محادثة ${conversation.title}`}>
        <span className="conversation-row__icon"><Icon name="chat_filled" size={17} opacity={0.56} /></span>
        <span className="conversation-row__text"><span className="conversation-row__title">{conversation.title}</span><span className="conversation-row__date">آخر نشاط {relativeShort(conversation.lastMessageAt)}</span></span>
        <span className="conversation-row__state">{busy === conversation.id ? 'جارٍ الفتح…' : conversation.active ? 'الحالية' : <Icon name="chev_right" size={14} opacity={0.56} />}</span>
      </button>)}
    </div>
    {error && <button type="button" className="btn btn--secondary btn--sm" onClick={() => { setItems(null); void load(); }} disabled={!!busy}>إعادة المحاولة</button>}
  </section>;
}
