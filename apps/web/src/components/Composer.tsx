import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Bot } from '@shared/types';
import { api, type AttachmentInput } from '../lib/api';
import { displayName, useStore } from '../store';
import { Icon } from './Icon';
import { Menu } from './Menu';
import { endCall, isCallActive, startCall, useVoice } from '../voice/call';
import { useDictation } from '../voice/dictation';

const MAX_H = 200;
const MAX_FILES = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_BYTES = 25 * 1024 * 1024;
const drafts = new Map<string, string>();

interface PendingAttachment extends AttachmentInput { id: string; size: number }

function fileSize(size: number) {
  return size < 1024 ? `${size} B` : size < 1024 * 1024 ? `${Math.ceil(size / 1024)} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`;
}

async function readAttachment(file: File): Promise<PendingAttachment> {
  const mimeType = (file.type || 'application/octet-stream').toLowerCase();
  if (file.size === 0 || file.size > MAX_FILE_BYTES) throw new Error(`${file.name}: files must be between 1 byte and 10 MB`);
  if (['text/html', 'image/svg+xml'].includes(mimeType)) throw new Error(`${file.name}: this file type is not allowed`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let start = 0; start < bytes.length; start += 32768) {
    binary += String.fromCharCode(...bytes.subarray(start, Math.min(start + 32768, bytes.length)));
  }
  return { id: crypto.randomUUID(), name: file.name, mimeType, base64: btoa(binary), size: file.size };
}

export function Composer({ bot, running, onSent }: { bot: Bot; running: boolean; onSent?: (seq: number) => void }) {
  const [text, setText] = useState(() => drafts.get(bot.id) ?? '');
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [sending, setSending] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const setModal = useStore((s) => s.setModal);
  const upsertRows = useStore((s) => s.upsertRows);
  const loadRows = useStore((s) => s.loadRows);

  // Per-bot drafts.
  useEffect(() => { setText(drafts.get(bot.id) ?? ''); setAttachments([]); setError(null); setMenu(false); ref.current?.focus(); }, [bot.id]);
  useEffect(() => { drafts.set(bot.id, text); }, [bot.id, text]);

  // Auto-grow.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.min(el.scrollHeight, MAX_H)}px`;
    el.style.overflowY = el.scrollHeight > MAX_H ? 'auto' : 'hidden';
  }, [text]);

  // ⌘I focuses the prompt.
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') { e.preventDefault(); ref.current?.focus(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const chooseFiles = async (selected: File[]) => {
    if (!selected.length || adding || sending) return;
    setAdding(true); setError(null);
    try {
      if (attachments.length + selected.length > MAX_FILES) throw new Error('You can attach up to 10 files');
      const next: PendingAttachment[] = [];
      let total = attachments.reduce((sum, file) => sum + file.size, 0);
      for (const file of selected) {
        const attachment = await readAttachment(file);
        total += attachment.size;
        if (total > MAX_TOTAL_BYTES) throw new Error('Attachments can be up to 25 MB in total');
        next.push(attachment);
      }
      setAttachments((current) => [...current, ...next]);
    } catch (e) {
      setError((e as Error).message || 'Could not attach this file');
    } finally {
      setAdding(false);
      if (filesRef.current) filesRef.current.value = '';
      if (photosRef.current) photosRef.current.value = '';
      if (cameraRef.current) cameraRef.current.value = '';
    }
  };

  const send = async () => {
    const t = text.trim();
    if ((!t && !attachments.length) || sending || adding) return;
    const outgoing = attachments.map(({ name, mimeType, base64 }) => ({ name, mimeType, base64 }));
    setSending(true); setError(null);
    try {
      const { row } = await api.send(bot.id, t, outgoing);
      upsertRows(bot.id, row.generation, [row]);
      onSent?.(row.seq);
      setText('');
      setAttachments([]);
      drafts.delete(bot.id);
    } catch (e) {
      setError((e as Error).message || 'Message failed to send');
    } finally {
      setSending(false);
      ref.current?.focus();
    }
  };

  const stop = () => api.interrupt(bot.id).catch((e) => setError(e.message));
  const fresh = () => api.fresh(bot.id).then(() => loadRows(bot.id)).catch((e) => setError(e.message));

  // Dictation: insert the transcript at the cursor.
  const insertText = (t: string) => {
    const el = ref.current;
    setText((cur) => {
      const start = el && document.activeElement === el ? el.selectionStart : cur.length;
      const end = el && document.activeElement === el ? el.selectionEnd : cur.length;
      const before = cur.slice(0, start);
      const after = cur.slice(end);
      const pre = before && !/\s$/.test(before) ? ' ' : '';
      const post = after && !/^\s/.test(after) ? ' ' : '';
      requestAnimationFrame(() => { if (el) { const pos = before.length + pre.length + t.length; el.focus(); el.setSelectionRange(pos, pos); } });
      return before + pre + t + post + after;
    });
  };
  const dictation = useDictation(insertText, setError, bot.voiceLanguage);
  const inCall = useVoice((s) => isCallActive(s) && s.botId === bot.id);

  const hasContent = text.trim().length > 0 || attachments.length > 0;
  const multiline = text.includes('\n') || (ref.current?.scrollHeight ?? 0) > 30;

  return (
    <div className="composer-area">
      {error && <div className="composer__error" role="alert">{error} <button type="button" className="link-btn" onClick={() => setError(null)}>Dismiss</button></div>}
      {attachments.length > 0 && (
        <div className="composer__attachments" aria-label="Attachments">
          {attachments.map((file) => (
            <div key={file.id} className="composer-attachment">
              {file.mimeType.startsWith('image/') ? <img src={`data:${file.mimeType};base64,${file.base64}`} alt="" /> : <Icon name="file" size={20} opacity={0.66} />}
              <span className="composer-attachment__text"><span>{file.name}</span><small>{fileSize(file.size)}</small></span>
              <button type="button" className="icon-btn icon-btn--plain" onClick={() => setAttachments((current) => current.filter((item) => item.id !== file.id))} aria-label={`Remove ${file.name}`} disabled={sending}><Icon name="close" size={12} /></button>
            </div>
          ))}
        </div>
      )}
      <div className={`composer${multiline ? ' is-multiline' : ''}`}>
        <input ref={filesRef} className="composer__file-input" type="file" multiple tabIndex={-1} aria-label="Choose files" onChange={(e) => { void chooseFiles(Array.from(e.target.files ?? [])); }} />
        <input ref={photosRef} className="composer__file-input" type="file" accept="image/*" multiple tabIndex={-1} aria-label="Choose photos" onChange={(e) => { void chooseFiles(Array.from(e.target.files ?? [])); }} />
        <input ref={cameraRef} className="composer__file-input" type="file" accept="image/*" capture="environment" tabIndex={-1} aria-label="Take a photo" onChange={(e) => { void chooseFiles(Array.from(e.target.files ?? [])); }} />
        <div className="composer__left">
          <span className="composer__plus-anchor">
            <button type="button" className="composer__btn" onClick={() => setMenu(!menu)} aria-label="More actions" aria-expanded={menu} aria-haspopup="menu" disabled={adding}>
              <Icon name="composer_plus" opacity={0.56} />
            </button>
            {menu && (
              <Menu
                placement="above"
                onClose={() => setMenu(false)}
                items={[
                  { label: 'Files', onSelect: () => filesRef.current?.click() },
                  { label: 'Photos', onSelect: () => photosRef.current?.click() },
                  { label: 'Take a photo', onSelect: () => cameraRef.current?.click() },
                  { label: 'Conversations', onSelect: () => setModal('conversations') },
                  { label: 'New conversation', onSelect: fresh },
                  { label: 'Connect apps', onSelect: () => setModal('apps') },
                ]}
              />
            )}
          </span>
          <textarea
            ref={ref}
            className="composer__input"
            rows={1}
            value={text}
            placeholder={adding ? 'Adding attachments…' : `Message ${displayName(bot)}`}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); }
            }}
            aria-label={`Message ${bot.name}`}
          />
        </div>
        <div className="composer__right">
          <button
            type="button"
            className={`composer__btn${dictation.state === 'recording' ? ' is-recording' : dictation.state === 'transcribing' ? ' is-transcribing' : ''}`}
            aria-label={dictation.state === 'recording' ? 'Stop dictation' : 'Dictate'}
            aria-pressed={dictation.state === 'recording'}
            title={dictation.state === 'recording' ? 'Release or click to stop · Esc cancels' : dictation.state === 'transcribing' ? 'Transcribing…' : 'Hold to dictate, or click to start'}
            disabled={dictation.state === 'transcribing'}
            onPointerDown={dictation.onPointerDown}
            onPointerUp={dictation.onPointerUp}
            onKeyDown={dictation.onKeyDown}
            onContextMenu={(e) => e.preventDefault()}
          >
            <Icon name="mic" opacity={0.56} />
          </button>
          {inCall && !hasContent ? (
            <button type="button" className="composer__cta is-in-call" onClick={endCall} aria-label="End voice call" title="End voice call">
              <Icon name="voice_a" size={16} />
            </button>
          ) : running && !hasContent ? (
            <button type="button" className="composer__cta" onClick={stop} aria-label="Stop" title="Stop">
              <Icon name="stop" size={14} />
            </button>
          ) : (
            <button
              type="button"
              className={`composer__cta${sending ? ' is-sending' : ''}`}
              onClick={hasContent ? send : () => startCall(bot.id)}
              disabled={(hasContent && (sending || adding)) || adding}
              aria-label={hasContent ? (sending ? 'Sending message' : 'Send') : `Start voice chat with ${bot.name}`}
              title={hasContent ? 'Send (Enter)' : 'Start voice chat'}
            >
              <Icon name={hasContent ? 'arrow_up' : 'voice_a'} size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
