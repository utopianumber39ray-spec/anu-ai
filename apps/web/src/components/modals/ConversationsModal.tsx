import { useCallback, useEffect, useState } from 'react';
import type { Bot } from '@shared/types';
import { api, type ConversationSummary } from '../../lib/api';
import { displayName, useStore } from '../../store';
import { Icon } from '../Icon';
import { Modal } from './Modal';

export function ConversationsModal({ bot }: { bot: Bot }) {
  const setModal = useStore((s) => s.setModal);
  const loadRows = useStore((s) => s.loadRows);
  const [items, setItems] = useState<ConversationSummary[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const close = useCallback(() => setModal(null), [setModal]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await api.conversations(bot.id);
      setItems(result.conversations);
    } catch (e) {
      setError((e as Error).message || 'Could not load conversations');
      setItems([]);
    }
  }, [bot.id]);
  useEffect(() => { void load(); }, [load]);

  const select = async (conversationId: string) => {
    if (busy) return;
    setBusy(conversationId); setError(null);
    try {
      await api.selectConversation(bot.id, conversationId);
      await loadRows(bot.id);
      close();
    } catch (e) {
      setError((e as Error).message || 'Could not open this conversation');
      setBusy(null);
    }
  };

  const fresh = async () => {
    if (busy) return;
    setBusy('new'); setError(null);
    try {
      await api.fresh(bot.id);
      await loadRows(bot.id);
      close();
    } catch (e) {
      setError((e as Error).message || 'Could not start a new conversation');
      setBusy(null);
    }
  };

  return (
    <Modal onClose={close} className="conversations-modal" label={`Conversations with ${displayName(bot)}`}>
      <div className="modal__header">
        <div className="modal__title">Conversations · {displayName(bot)}</div>
        <button type="button" className="modal__close" onClick={close} aria-label="Close conversations"><Icon name="close" size={14} opacity={0.68} /></button>
      </div>
      <div className="conversations-modal__body" aria-busy={items === null}>
        {error && <div className="cfg-error" role="alert">{error}</div>}
        {items === null ? <div className="cfg-empty">Loading conversations…</div> : items.length === 0 && !error ? (
          <div className="cfg-empty">No conversations yet.</div>
        ) : (
          <div className="conversation-list">
            {items.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                className={`conversation-row${conversation.active ? ' is-active' : ''}`}
                onClick={() => select(conversation.id)}
                disabled={!!busy}
                aria-label={`Open conversation ${conversation.title}`}
              >
                <span className="conversation-row__icon"><Icon name="chat_filled" size={17} opacity={0.56} /></span>
                <span className="conversation-row__text">
                  <span className="conversation-row__title">{conversation.title}</span>
                  <span className="conversation-row__date">{new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(conversation.lastMessageAt)}</span>
                </span>
                <span className="conversation-row__state">
                  {busy === conversation.id ? 'Opening…' : conversation.active ? 'Current' : <Icon name="chev_right" size={14} opacity={0.56} />}
                </span>
              </button>
            ))}
          </div>
        )}
        {error && <button type="button" className="btn btn--secondary btn--sm" onClick={() => { setItems(null); void load(); }} disabled={!!busy}>Retry</button>}
      </div>
      <div className="modal__footer">
        <button type="button" className="btn btn--primary btn--sm" onClick={fresh} disabled={!!busy}>
          <Icon name="plus" size={13} />{busy === 'new' ? 'Starting…' : 'New conversation'}
        </button>
      </div>
    </Modal>
  );
}
