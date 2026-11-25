import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Bot } from '@shared/types';
import { api, type AttachmentInput } from '../lib/api';
import { displayName, useStore } from '../store';
import { useConfigUI } from '../configStore';
import { fileBase64 } from '../lib/fileEncoding';
import { fileKind } from '../lib/references';
import { Icon } from './Icon';
import { ReferenceIcon } from './ReferenceIcon';
import { Menu } from './Menu';
import { useDictation } from '../voice/dictation';

const MAX_H = 200;
const MAX_FILES = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_BYTES = 25 * 1024 * 1024;
const drafts = new Map<string, string>();
interface PendingAttachment extends AttachmentInput { id: string; size: number; previewUrl?: string }

/** An explicit goal may target another bot with @name; regular messages never route. */
export function goalMention(text: string, bots: Bot[]): { goal: string; bot?: Bot } {
  const match = /^\/goal\s+@(\S+)(?:\s+([\s\S]*))?$/.exec(text.trim());
  if (!match) return { goal: text };
  const name = match[1].replace(/[،,:؛]+$/g, '').toLocaleLowerCase();
  const bot = bots.find(candidate => candidate.name.toLocaleLowerCase() === name || candidate.label?.toLocaleLowerCase() === name);
  return bot ? { goal: `/goal ${match[2] ?? ''}`.trim(), bot } : { goal: text };
}

function fileSize(size: number) {
  return size < 1024 ? `${size} بايت` : size < 1024 * 1024 ? `${Math.ceil(size / 1024)} ك.ب` : `${(size / 1024 / 1024).toFixed(1)} م.ب`;
}

async function readAttachment(file: File): Promise<PendingAttachment> {
  const mimeType = (file.type || 'application/octet-stream').toLowerCase();
  if (file.size === 0 || file.size > MAX_FILE_BYTES) throw new Error(`${file.name}: يجب أن يكون حجم الملف بين بايت واحد و10 م.ب`);
  if (['text/html', 'image/svg+xml'].includes(mimeType)) throw new Error(`${file.name}: نوع الملف غير مسموح`);
  // A lightweight object URL gives a reliable local thumbnail; the base64 stays
  // only for upload. Data-URI thumbnails of large images can fail to decode.
  const previewUrl = mimeType.startsWith('image/') ? URL.createObjectURL(file) : undefined;
  return { id: crypto.randomUUID(), name: file.name, mimeType, base64: await fileBase64(file), size: file.size, previewUrl };
}

export function Composer({ bot, running, onSent }: { bot: Bot; running: boolean; onSent?: (seq: number) => void }) {
  const [text, setText] = useState(() => drafts.get(bot.id) ?? '');
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [removing, setRemoving] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [mention, setMention] = useState(false);
  const [mentionIndex, setMentionIndex] = useState(0);
  const bots = useStore(s => s.bots);
  const ref = useRef<HTMLTextAreaElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const upsertRows = useStore((s) => s.upsertRows);
  const replyTo = useStore((s) => s.replyTo);
  const setReplyTo = useStore((s) => s.setReplyTo);
  const [replyClosing, setReplyClosing] = useState(false);
  const attachmentsRef = useRef<PendingAttachment[]>([]);
  useEffect(() => { attachmentsRef.current = attachments; }, [attachments]);
  useEffect(() => {
    for (const file of attachmentsRef.current) if (file.previewUrl) URL.revokeObjectURL(file.previewUrl);
    setText(drafts.get(bot.id) ?? ''); setAttachments([]); setRemoving(new Set()); setError(null); setMenu(false); setMention(false); setReplyTo(null); ref.current?.focus();
  }, [bot.id, setReplyTo]);
  useEffect(() => () => {
    for (const file of attachmentsRef.current) if (file.previewUrl) URL.revokeObjectURL(file.previewUrl);
  }, []);
  useEffect(() => { drafts.set(bot.id, text); }, [bot.id, text]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.min(el.scrollHeight, MAX_H)}px`;
    el.style.overflowY = el.scrollHeight > MAX_H ? 'auto' : 'hidden';
  }, [text]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') { e.preventDefault(); ref.current?.focus(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const chooseFiles = async (selected: File[]) => {
    if (!selected.length || adding || sending) return;
    setAdding(true); setError(null);
    try {
      if (attachments.length + selected.length > MAX_FILES) throw new Error('يمكنك إرفاق 10 ملفات كحد أقصى');
      const next: PendingAttachment[] = [];
      let total = attachments.reduce((sum, file) => sum + file.size, 0);
      for (const file of selected) {
        const attachment = await readAttachment(file);
        total += attachment.size;
        if (total > MAX_TOTAL_BYTES) throw new Error('يمكن أن يصل مجموع المرفقات إلى 25 م.ب');
        next.push(attachment);
      }
      setAttachments((current) => [...current, ...next]);
    } catch (e) { setError((e as Error).message || 'تعذر إرفاق هذا الملف'); }
    finally {
      setAdding(false);
      if (filesRef.current) filesRef.current.value = '';
      if (photosRef.current) photosRef.current.value = '';
      if (cameraRef.current) cameraRef.current.value = '';
    }
  };

  const send = async () => {
    const value = text.trim();
    if ((!value && !attachments.length) || sending || adding) return;
    if (value === '/tasks') {
      useConfigUI.getState().setView('tasks');
      setText(''); drafts.delete(bot.id);
      return;
    }
    const outgoing = attachments.map(({ name, mimeType, base64 }) => ({ name, mimeType, base64 }));
    setSending(true); setError(null);
    try {
      const target = goalMention(value, bots);
      if (value.startsWith('/goal @') && !target.bot) throw new Error('اختر وكيلاً من قائمة @ بعد /goal');
      if (target.goal === '/goal') throw new Error('اكتب الهدف بعد اختيار الوكيل');
      const botId = target.bot?.id ?? bot.id;
      const { row } = await api.send(botId, target.goal, outgoing, target.bot ? undefined : replyTo?.id);
      upsertRows(botId, row.generation, [row]);
      if (target.bot) { useStore.getState().selectBot(botId); useStore.getState().openMobileChat(); }
      onSent?.(row.seq);
      for (const file of attachments) if (file.previewUrl) URL.revokeObjectURL(file.previewUrl);
      setText(''); setAttachments([]); setMention(false); drafts.delete(bot.id); setReplyTo(null); setReplyClosing(false);
    } catch (e) { setError((e as Error).message || 'تعذر إرسال الرسالة'); }
    finally { setSending(false); ref.current?.focus(); }
  };
  const stop = () => api.interrupt(bot.id).catch((e) => setError(e.message));
  const insertText = (value: string) => {
    const el = ref.current;
    setText((current) => {
      const start = el && document.activeElement === el ? el.selectionStart : current.length;
      const end = el && document.activeElement === el ? el.selectionEnd : current.length;
      const before = current.slice(0, start);
      const after = current.slice(end);
      const pre = before && !/\s$/.test(before) ? ' ' : '';
      const post = after && !/^\s/.test(after) ? ' ' : '';
      requestAnimationFrame(() => { if (el) { const pos = before.length + pre.length + value.length; el.focus(); el.setSelectionRange(pos, pos); } });
      return before + pre + value + post + after;
    });
  };
  const dictation = useDictation(insertText, setError, bot.voiceLanguage);
  const hasContent = text.trim().length > 0 || attachments.length > 0;
  const multiline = text.includes('\n') || (ref.current?.scrollHeight ?? 0) > 30;
  const mentionMatch = /^\/goal\s+@([^\s@]*)$/.exec(text);
  const mentionOptions = mention && mentionMatch ? bots.filter(candidate => `${candidate.name} ${candidate.label ?? ''}`.toLocaleLowerCase().includes(mentionMatch[1].toLocaleLowerCase())).slice(0, 5) : [];
  const chooseBot = (selected: Bot) => {
    setText(`/goal @${selected.name} `);
    setMention(false);
    ref.current?.focus();
  };

  return <div className="composer-area">
    {error && <div className="composer__error" role="alert">{error} <button type="button" className="link-btn" onClick={() => setError(null)}>إغلاق</button></div>}
    {replyTo && <div className={`composer__reply${replyClosing ? ' is-closing' : ''}`} role="status">
      <button type="button" className="composer__reply-cancel" onClick={() => { setReplyClosing(true); window.setTimeout(() => { setReplyTo(null); setReplyClosing(false); ref.current?.focus(); }, 200); }} aria-label="إلغاء الرد"><Icon name="close" size={12} /></button>
      <span className="composer__reply-body"><span className="composer__reply-author">{replyTo.role === 'user' ? 'أنت' : bot.name}</span><span className="composer__reply-text">{replyTo.text}</span></span>
      <Icon name="reply" size={14} opacity={0.7} />
    </div>}
    {mentionOptions.length > 0 && <div id="goal-agent-mentions" className="composer__mentions" role="listbox" aria-label="اختر وكيل الهدف">{mentionOptions.map(candidate => <button key={candidate.id} type="button" role="option" aria-selected="false" onClick={() => chooseBot(candidate)} onKeyDown={(event) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(event.key)) event.preventDefault();
      if (event.key === 'ArrowDown') { const index = (mentionOptions.indexOf(candidate) + 1) % mentionOptions.length; setMentionIndex(index); event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[index]?.focus(); }
      if (event.key === 'ArrowUp') { const index = (mentionOptions.indexOf(candidate) + mentionOptions.length - 1) % mentionOptions.length; setMentionIndex(index); event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[index]?.focus(); }
      if (event.key === 'Enter') chooseBot(candidate);
      if (event.key === 'Escape') { setMention(false); ref.current?.focus(); }
    }}><span>@{candidate.name}</span><small>هدف مستمر</small></button>)}</div>}
    {attachments.length > 0 && <div className="composer__attachments" aria-label="المرفقات">{attachments.map((file) => <div key={file.id} className={`composer-attachment${removing.has(file.id) ? ' is-removing' : ''}`}>
      {file.mimeType.startsWith('image/') ? <img src={file.previewUrl ?? `data:${file.mimeType};base64,${file.base64}`} alt="" /> : <ReferenceIcon kind={fileKind(file.name, file.mimeType)} name={file.name} size={32} />}
      <span className="composer-attachment__text"><span>{file.name}</span><small>{fileSize(file.size)}</small></span>
      <button type="button" className="icon-btn icon-btn--plain" onClick={() => { setRemoving((current) => new Set(current).add(file.id)); window.setTimeout(() => { if (file.previewUrl) URL.revokeObjectURL(file.previewUrl); setAttachments((current) => current.filter((item) => item.id !== file.id)); }, 180); }} aria-label={`إزالة ${file.name}`} disabled={sending}><Icon name="close" size={12} /></button>
    </div>)}</div>}
    <div className={`composer${multiline ? ' is-multiline' : ''}`}>
      <input ref={filesRef} className="composer__file-input" type="file" multiple tabIndex={-1} aria-label="اختيار الملفات" onChange={(e) => { void chooseFiles(Array.from(e.target.files ?? [])); }} />
      <input ref={photosRef} className="composer__file-input" type="file" accept="image/*" multiple tabIndex={-1} aria-label="اختيار الصور" onChange={(e) => { void chooseFiles(Array.from(e.target.files ?? [])); }} />
      <input ref={cameraRef} className="composer__file-input" type="file" accept="image/*" capture="environment" tabIndex={-1} aria-label="التقاط صورة" onChange={(e) => { void chooseFiles(Array.from(e.target.files ?? [])); }} />
      <div className="composer__left">
        <span className={`composer__plus-anchor${menu ? ' is-open' : ''}`}>
          <button type="button" className="composer__btn" onClick={() => setMenu(!menu)} aria-label="إضافة مرفق" aria-expanded={menu} aria-haspopup="menu" disabled={adding}><Icon name="composer_plus" opacity={0.56} /></button>
          {menu && <Menu placement="above" align="right" onClose={() => setMenu(false)} items={[
            { label: 'ملفات', icon: <Icon name="paperclip" size={17} />, onSelect: () => filesRef.current?.click() },
            { label: 'صور', icon: <Icon name="image" size={17} />, onSelect: () => photosRef.current?.click() },
            { label: 'التقاط صورة', icon: <Icon name="camera" size={17} />, onSelect: () => cameraRef.current?.click() },
          ]} />}
        </span>
        <textarea ref={ref} className="composer__input" rows={1} value={text} dir="auto" placeholder={adding ? 'جارٍ إضافة المرفقات…' : `راسل ${displayName(bot)}`} onChange={(e) => { setText(e.target.value); setMention(/^\/goal\s+@[^\s@]*$/.test(e.target.value)); setMentionIndex(0); }} onKeyDown={(e) => {
          if (e.key === 'Escape' && mention) { e.preventDefault(); setMention(false); return; }
          if (mentionOptions.length && ['ArrowDown', 'ArrowUp', 'Tab', 'Enter'].includes(e.key)) {
            e.preventDefault();
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { setMentionIndex(0); ref.current?.closest('.composer-area')?.querySelector<HTMLButtonElement>('.composer__mentions button')?.focus(); }
            else if (e.key === 'Tab' || e.key === 'Enter') chooseBot(mentionOptions[mentionIndex] ?? mentionOptions[0]);
            return;
          }
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); }
        }} aria-label={`راسل ${bot.name}`} role={mentionOptions.length ? 'combobox' : undefined} aria-autocomplete={mentionOptions.length ? 'list' : undefined} aria-controls={mentionOptions.length ? 'goal-agent-mentions' : undefined} aria-expanded={mentionOptions.length ? true : undefined} />
      </div>
      <div className="composer__right">
        {hasContent ? <button type="button" className={`composer__cta${sending ? ' is-sending' : ''}`} onClick={send} disabled={sending || adding} aria-label={sending ? 'جارٍ إرسال الرسالة' : 'إرسال'} title="إرسال (Enter)"><Icon name="arrow_up" size={16} /></button>
          : running ? <button type="button" className="composer__cta" onClick={stop} aria-label="إيقاف" title="إيقاف"><Icon name="stop" size={14} /></button>
            : <button type="button" className={`composer__btn${dictation.state === 'recording' ? ' is-recording' : dictation.state === 'transcribing' ? ' is-transcribing' : ''}`} aria-label={dictation.state === 'recording' ? 'إيقاف الإملاء' : 'إملاء صوتي'} aria-pressed={dictation.state === 'recording'} title={dictation.state === 'recording' ? 'اترك الزر أو انقر للإيقاف · Escape للإلغاء' : dictation.state === 'transcribing' ? 'جارٍ تحويل الصوت إلى نص…' : 'اضغط مطولاً للإملاء أو انقر للبدء'} disabled={dictation.state === 'transcribing'} onPointerDown={dictation.onPointerDown} onPointerUp={dictation.onPointerUp} onKeyDown={dictation.onKeyDown} onContextMenu={(e) => e.preventDefault()}><Icon name="mic" opacity={0.56} /></button>}
      </div>
    </div>
  </div>;
}
