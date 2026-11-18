import { useCallback, useEffect, useState } from 'react';
import { api, type ConversationSummary } from '../lib/api';
import { displayName, useSelectedBot, useStore } from '../store';
import { useConfigUI } from '../configStore';
import { relativeShort } from '../lib/time';
import { Icon } from './Icon';

/** Dedicated full view for the conversations of the selected bot. */
export function ConversationsView() {
  const bot = useSelectedBot();
  const loadRows = useStore((s) => s.loadRows);
  const [items, setItems] = useState<ConversationSummary[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!bot) return;
    setError(null);
    try { const result = await api.conversations(bot.id); setItems(result.conversations); }
    catch (e) { setError((e as Error).message || 'تعذر تحميل المحادثات'); setItems([]); }
  }, [bot]);
  useEffect(() => { void load(); }, [load]);
  const back = () => { useStore.getState().closeMobileChat(); useConfigUI.getState().setView('chat'); };
  const select = async (id: string) => {
    if (!bot || busy) return;
    setBusy(id); setError(null);
    try { await api.selectConversation(bot.id, id); await loadRows(bot.id); back(); }
    catch (e) { setError((e as Error).message || 'تعذر فتح هذه المحادثة'); setBusy(null); }
  };
  const fresh = async () => {
    if (!bot || busy) return;
    setBusy('new'); setError(null);
    try { await api.fresh(bot.id); await loadRows(bot.id); back(); }
    catch (e) { setError((e as Error).message || 'تعذر بدء محادثة جديدة'); setBusy(null); }
  };
  return <main className="chat conversations-view">
    <header className="conversations-view__header">
      <button type="button" className="icon-btn icon-btn--bordered" onClick={back} aria-label="العودة إلى البوتات" title="العودة"><Icon name="arrow_right" size={19} /></button>
      <span className="conversations-view__title">المحادثات</span>
    </header>
    <div className="conversations-view__scroll">
      <div className="conversations-view__inner">
        {bot && <div className="conversations-view__sub">{displayName(bot)}</div>}
        {error && <div className="cfg-error" role="alert">{error}</div>}
        <div className="profile-conversations__list" aria-busy={items === null}>
          {items === null ? <div className="cfg-empty">جارٍ تحميل المحادثات…</div> : items?.length === 0 && !error ? <div className="cfg-empty">لا توجد محادثات بعد.</div> : items?.map((conversation) => <button key={conversation.id} type="button" className={`conversation-row${conversation.active ? ' is-active' : ''}`} onClick={() => void select(conversation.id)} disabled={!!busy} aria-label={`فتح محادثة ${conversation.title}`}>
            <span className="conversation-row__icon"><Icon name="chat_filled" size={17} opacity={0.56} /></span>
            <span className="conversation-row__text"><span className="conversation-row__title">{conversation.title}</span><span className="conversation-row__date">آخر نشاط {relativeShort(conversation.lastMessageAt)}</span></span>
            <span className="conversation-row__state">{busy === conversation.id ? 'جارٍ الفتح…' : conversation.active ? 'الحالية' : <Icon name="chev_right" size={14} opacity={0.56} />}</span>
          </button>)}
        </div>
        <button type="button" className="btn btn--primary" onClick={fresh} disabled={!!busy}><Icon name="plus" size={12} />محادثة جديدة</button>
      </div>
    </div>
  </main>;
}
