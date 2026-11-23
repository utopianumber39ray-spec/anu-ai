import { useCallback, useEffect, useState } from 'react';
import { api, type ConversationSummary } from '../lib/api';
import { displayName, useSelectedBot, useStore } from '../store';
import { useConfigUI } from '../configStore';
import { relativeShort } from '../lib/time';
import { BotAvatarFor } from '../avatar/BotAvatar';
import { Icon } from './Icon';

type Row = ConversationSummary & { botId: string };

/** Dedicated full view for conversations, either one bot or all bots. */
export function ConversationsView() {
  const bot = useSelectedBot();
  const bots = useStore((s) => s.bots);
  const loadRows = useStore((s) => s.loadRows);
  const scope = useConfigUI((s) => s.conversationsScope);
  const [filter, setFilter] = useState<string | null>(null);
  const [items, setItems] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const all = scope === 'all';
  const targets = all ? (filter ? bots.filter((b) => b.id === filter) : bots) : (bot ? [bot] : []);
  const targetKey = targets.map((b) => b.id).join(',');
  const load = useCallback(async () => {
    setError(null);
    const ids = targetKey.split(',').filter(Boolean);
    if (!ids.length) { setItems([]); return; }
    try {
      const lists = await Promise.all(ids.map(async (id) => ({ id, result: await api.conversations(id) })));
      setItems(lists.flatMap(({ id, result }) => result.conversations.map((c) => ({ ...c, botId: id }))));
    } catch (e) { setError((e as Error).message || 'تعذر تحميل المحادثات'); setItems([]); }
  }, [targetKey]);
  useEffect(() => { void load(); }, [load]);
  const back = () => { useStore.getState().closeMobileChat(); useConfigUI.getState().setView('chat'); };
  const select = async (row: Row) => {
    if (busy) return;
    setBusy(row.id); setError(null);
    try {
      await api.selectConversation(row.botId, row.id);
      await loadRows(row.botId);
      useStore.getState().selectBot(row.botId);
      back();
    } catch (e) { setError((e as Error).message || 'تعذر فتح هذه المحادثة'); setBusy(null); }
  };
  const fresh = async () => {
    const target = filter ?? bot?.id ?? bots[0]?.id;
    if (!target || busy) return;
    setBusy('new'); setError(null);
    try {
      await api.fresh(target);
      await loadRows(target);
      useStore.getState().selectBot(target);
      // Open the fresh conversation directly (incl. on mobile, where `back`
      // would just return to the bot list instead of showing the new chat).
      useConfigUI.getState().setView('chat');
      useStore.getState().openMobileChat();
    } catch (e) { setError((e as Error).message || 'تعذر بدء محادثة جديدة'); setBusy(null); }
  };
  return <main className="chat conversations-view">
    <header className="conversations-view__header">
      <button type="button" className="icon-btn icon-btn--bordered" onClick={back} aria-label="العودة إلى البوتات" title="العودة"><Icon name="arrow_right" size={19} /></button>
      <span className="conversations-view__title">المحادثات</span>
    </header>
    <div className="conversations-view__scroll">
      <div className="conversations-view__inner">
        {all && <div className="conversations-view__bots">
          <button type="button" className={`conversation-bot${!filter ? ' is-active' : ''}`} onClick={() => setFilter(null)}>الكل</button>
          {bots.map((b) => <button key={b.id} type="button" className={`conversation-bot${filter === b.id ? ' is-active' : ''}`} onClick={() => setFilter(b.id)}><BotAvatarFor bot={b} size={22} /><span>{displayName(b)}</span></button>)}
        </div>}
        {error && <div className="cfg-error" role="alert">{error}</div>}
        <div className="profile-conversations__list" aria-busy={items === null}>
          {items === null ? <div className="cfg-empty" role="status">جارٍ تحميل المحادثات…</div> : items.length === 0 && !error ? <div className="cfg-empty" role="status">لا توجد محادثات بعد.</div> : items.map((conversation) => {
            const owner = bots.find((b) => b.id === conversation.botId);
            return <button key={`${conversation.botId}:${conversation.id}`} type="button" className={`conversation-row${conversation.active ? ' is-active' : ''}`} onClick={() => void select(conversation)} disabled={!!busy} aria-label={`فتح محادثة ${conversation.title}`}>
              <span className="conversation-row__icon">{all && owner ? <BotAvatarFor bot={owner} size={24} /> : <Icon name="chat_filled" size={17} opacity={0.56} />}</span>
              <span className="conversation-row__text"><span className="conversation-row__title">{conversation.title}</span><span className="conversation-row__date">{all && owner ? `${displayName(owner)} · ` : ''}آخر نشاط {relativeShort(conversation.lastMessageAt)}</span></span>
              <span className="conversation-row__state">{busy === conversation.id ? 'جارٍ الفتح…' : conversation.active ? 'الحالية' : <Icon name="chev_right" size={14} opacity={0.56} />}</span>
            </button>;
          })}
        </div>
        <button type="button" className="btn btn--primary" onClick={fresh} disabled={!!busy}><Icon name="plus" size={12} />محادثة جديدة</button>
      </div>
    </div>
  </main>;
}
