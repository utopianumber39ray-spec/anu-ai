import { Fragment, memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Bot, LiveState, MessageBody, MessageReplyRef, Row } from '@shared/types';
import { REACTION_EMOJIS } from '@shared/types';
import { BotAvatar, BotAvatarFor } from '../avatar/BotAvatar';
import { clock, dividerLabel } from '../lib/time';
import { api } from '../lib/api';
import { useStore } from '../store';
import { ActivityLine } from './ActivityLine';
import { CardRow } from './cards/Cards';
import { Icon } from './Icon';
import { Markdown } from './Markdown';
import { AttachmentPreview, type PreviewFile } from './AttachmentPreview';
import { InlineText } from './MessageReferences';
import { ReferenceIcon } from './ReferenceIcon';
import { fileKind } from '../lib/references';

type Item = { kind: 'divider'; key: string; ts: number } | { kind: 'group'; key: string; side: 'left' | 'right'; from?: MessageBody['from']; rows: Row[] } | { kind: 'row'; key: string; row: Row };
const DIVIDER_GAP = 60 * 60 * 1000;
const GROUP_GAP = 5 * 60 * 1000;
function buildItems(rows: Row[]): Item[] {
  const items: Item[] = [];
  let prevTs = 0;
  for (const row of rows) {
    if (row.body.type === 'tool-call') continue;
    if (!prevTs || row.createdAt - prevTs > DIVIDER_GAP) items.push({ kind: 'divider', key: `d${row.seq}`, ts: row.createdAt });
    prevTs = row.createdAt;
    const last = items[items.length - 1];
    const b = row.body;
    if (b.type === 'message') {
      if (!b.text && !b.streaming && !b.attachments?.length) continue;
      const side = b.role === 'user' && (!b.from || b.from.kind === 'voice') ? 'right' : 'left';
      const sender = b.from ? `${b.from.kind}:${b.from.id}` : b.role;
      const lastRow = last?.kind === 'group' ? last.rows[last.rows.length - 1] : null;
      const lastBody = lastRow?.body as MessageBody | undefined;
      const lastSender = lastBody ? (lastBody.from ? `${lastBody.from.kind}:${lastBody.from.id}` : lastBody.role) : null;
      if (last?.kind === 'group' && lastSender === sender && row.createdAt - lastRow!.createdAt < GROUP_GAP) last.rows.push(row); else items.push({ kind: 'group', key: `g${row.seq}`, side, from: b.from, rows: [row] });
      continue;
    }
    items.push({ kind: 'row', key: `r${row.seq}`, row });
  }
  return items;
}
function cornerClass(i: number, n: number) { if (n < 2) return ''; if (i === 0) return ' is-first'; if (i === n - 1) return ' is-last'; return ' is-mid'; }

interface BubbleProps {
  row: Row;
  side: 'left' | 'right';
  pos: string;
  isNew: boolean;
  bot: Bot;
  onReply: (ref: MessageReplyRef) => void;
  onJump: (messageId: string) => void;
}

const Bubble = memo(function Bubble({ row, side, pos, isNew, bot, onReply, onJump }: BubbleProps) {
  const b = row.body as MessageBody;
  const [preview, setPreview] = useState<PreviewFile | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const upsertRows = useStore((s) => s.upsertRows);
  const messageId = b.id;

  const react = async (emoji: string) => {
    if (!messageId || busy) return;
    setBusy(true); setActionError(null);
    try {
      const { row: updated } = await api.react(bot.id, messageId, emoji);
      upsertRows(bot.id, updated.generation, [updated]);
      setPickerOpen(false);
    } catch (e) { setActionError((e as Error).message || 'تعذر حفظ التفاعل'); }
    finally { setBusy(false); }
  };
  const reply = () => {
    if (!messageId) return;
    setPickerOpen(false);
    onReply({ id: messageId, role: b.role, text: b.text.slice(0, 240) });
  };

  return <>
    <div className={`bubble-wrap is-${side}${isNew ? ' is-new' : ''}`} data-row-seq={row.seq}>
      <div className={`bubble is-${side === 'right' ? 'user' : 'agent'}${pos}${b.streaming ? ' is-streaming' : ''}`}>
        {b.replyTo && <button type="button" className="bubble__reply" onClick={() => onJump(b.replyTo!.id)} aria-label={`الانتقال إلى الرسالة المشار إليها: ${b.replyTo.text}`}>
          <span className="bubble__reply-author">{b.replyTo.role === 'user' ? 'أنت' : bot.name}</span>
          <span className="bubble__reply-text">{b.replyTo.text}</span>
        </button>}
        {side === 'right' ? <div className="bubble__plain" dir="auto"><InlineText text={b.text} bot={bot} /></div> : <Markdown text={b.text || ' '} bot={bot} />}
        {b.attachments && b.attachments.length > 0 && <div className="bubble__attachments">{b.attachments.map((file) => file.mimeType.startsWith('image/') ? <button key={file.id} type="button" className="bubble__attachment-image" onClick={() => setPreview(file)} aria-label={`معاينة ${file.name}`}><img src={`/api/artifacts/${file.id}/download?inline=1`} alt={file.name} loading="lazy" /><span className="bubble__attachment-name">{file.name}</span></button> : <button key={file.id} type="button" className="bubble__attachment" onClick={() => setPreview(file)} aria-label={`معاينة ${file.name}`}><ReferenceIcon kind={fileKind(file.name, file.mimeType)} name={file.name} size={22} /><span className="bubble__attachment-name">{file.name}</span><span className="bubble__attachment-size">{file.size < 1024 ? `${file.size} بايت` : `${Math.ceil(file.size / 1024)} ك.ب`}</span></button>)}</div>}
        {b.citations && b.citations.length > 0 && <div className="bubble__cites">{b.citations.slice(0, 6).map((c, i) => { let host = c.url; try { host = new URL(c.url).hostname.replace(/^www\./, ''); } catch { /* keep */ } return <a key={i} className="cite-chip" href={c.url} target="_blank" rel="noreferrer noopener" title={c.title ?? c.url}>{host}</a>; })}</div>}
        {b.reactions && b.reactions.length > 0 && <div className="bubble__reactions" aria-label="التفاعلات">{b.reactions.map((reaction) => (
          <button key={reaction.emoji} type="button" className={`reaction-chip${reaction.mine ? ' is-mine' : ''}${reaction.byAgent ? ' is-agent' : ''}`}
            aria-pressed={reaction.mine} aria-label={`${reaction.emoji} ${reaction.count}${reaction.byAgent ? ' · تفاعل الوكيل' : ''}`}
            onClick={() => void react(reaction.emoji)} disabled={busy}>
            <span aria-hidden="true">{reaction.emoji}</span><span className="reaction-chip__count">{reaction.count}</span>
          </button>
        ))}</div>}
      </div>
      {messageId && <div className="bubble__tools">
        <div className="reaction-picker-anchor" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPickerOpen(false); }}>
          <button type="button" className="bubble__tool" aria-label="تفاعل مع الرسالة" aria-expanded={pickerOpen} onClick={() => setPickerOpen((open) => !open)} disabled={busy}><Icon name="smile" size={15} fillRule="evenodd" opacity={0.72} /></button>
          {pickerOpen && <div className="reaction-picker" role="group" aria-label="اختر تفاعلاً" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setPickerOpen(false); } }}>
            {REACTION_EMOJIS.map((emoji) => <button key={emoji} type="button" className="reaction-picker__emoji" aria-label={`تفاعل ${emoji}`} onClick={() => void react(emoji)} disabled={busy}>{emoji}</button>)}
            <button type="button" className="reaction-picker__close" aria-label="إغلاق التفاعلات" onClick={() => setPickerOpen(false)}><Icon name="close" size={12} /></button>
          </div>}
        </div>
        <button type="button" className="bubble__tool" aria-label="رد على الرسالة" onClick={reply}><Icon name="reply" size={15} opacity={0.72} /></button>
      </div>}
      <span className="bubble__time">{clock(row.createdAt)}</span>
    </div>
    {actionError && <div className="bubble__action-error" role="alert">{actionError} <button type="button" className="link-btn" onClick={() => setActionError(null)}>إغلاق</button></div>}
    {preview && <AttachmentPreview file={preview} onClose={() => setPreview(null)} />}
  </>;
});

function SenderLabel({ from }: { from: NonNullable<MessageBody['from']> }) {
  const bot = useStore((s) => (from.kind === 'bot' ? s.bots.find((b) => b.id === from.id) : undefined));
  return <div className="sender-label">{bot ? <BotAvatarFor bot={bot} size={16} /> : from.kind === 'routine' ? <Icon name="clock" size={12} opacity={0.56} /> : from.kind === 'voice' ? <Icon name="voice_a" size={12} opacity={0.56} /> : <BotAvatar shape="hexa" color="gray" size={16} />}<span>{from.kind === 'routine' ? `مهمة مجدولة · ${from.name}` : from.kind === 'voice' ? 'سُئل في مكالمة صوتية' : `من ${from.name}`}</span></div>;
}
function SystemRow({ row }: { row: Row }) {
  const b = row.body;
  if (b.type === 'event') return <div className="system-event">{b.text}</div>;
  if (b.type === 'notice') return <div className={`notice is-${b.tone ?? 'info'}`}>{b.text}</div>;
  if (b.type === 'card') return <CardRow row={row} />;
  return null;
}
interface Props { bot: Bot; rows: Row[]; live: LiveState | undefined; loaded: boolean; sentSeq: number | null }
export function Transcript({ bot, rows, live, loaded, sentSeq }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const [showJump, setShowJump] = useState(false);
  const items = useMemo(() => buildItems(rows), [rows]);
  const setReplyTo = useStore((s) => s.setReplyTo);
  const seqById = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of rows) if (row.body.type === 'message' && row.body.id) map.set(row.body.id, row.seq);
    return map;
  }, [rows]);
  const jumpToMessage = useCallback((messageId: string) => {
    const seq = seqById.get(messageId);
    const el = seq === undefined ? null : scrollRef.current?.querySelector(`[data-row-seq="${seq}"]`);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [seqById]);
  const running = !!live?.isRunning;
  const waiting = !running && (!!live?.awaiting || live?.activity?.kind === 'waiting_for_you');
  const last = rows[rows.length - 1];
  const streamingNow = last?.body.type === 'message' && last.body.role === 'assistant' && !!last.body.streaming;
  const showActivity = (running && !streamingNow) || waiting;
  useLayoutEffect(() => { const el = scrollRef.current; if (el && stick.current) el.scrollTop = el.scrollHeight; });
  useLayoutEffect(() => { stick.current = true; const el = scrollRef.current; if (el) el.scrollTop = el.scrollHeight; }, [bot.id]);
  const onScroll = () => { const el = scrollRef.current!; const dist = el.scrollHeight - el.scrollTop - el.clientHeight; stick.current = dist < 40; setShowJump(dist > 200); };
  const jump = () => { const el = scrollRef.current!; el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); };
  return <div className="transcript-wrap"><div className="transcript" ref={scrollRef} onScroll={onScroll}><div className="transcript__col">
    {loaded && rows.length === 0 && <EmptyChat bot={bot} />}
    {items.map((it) => {
      switch (it.kind) {
        case 'divider': return <div key={it.key} className="divider">{dividerLabel(it.ts)}</div>;
        case 'row': return <SystemRow key={it.key} row={it.row} />;
        case 'group': return <div key={it.key} className={`group is-${it.side}`}>{it.from && <SenderLabel from={it.from} />}{it.rows.map((r, i) => <Fragment key={r.seq}><Bubble row={r} side={it.side} pos={cornerClass(i, it.rows.length)} isNew={r.seq === sentSeq} bot={bot} onReply={setReplyTo} onJump={jumpToMessage} /></Fragment>)}</div>;
      }
    })}
    {showActivity && live && <ActivityLine bot={bot} live={live} rows={rows} />}
  </div></div>{showJump && <button type="button" className="jump-btn" onClick={jump} aria-label="الانتقال إلى الأسفل"><Icon name="arrow_down" size={16} /></button>}</div>;
}
function EmptyChat({ bot }: { bot: Bot }) {
  return <div className="empty-chat"><BotAvatarFor bot={bot} size={72} /><div className="empty-chat__title">{bot.name}</div><div className="empty-chat__sub">{bot.description || (bot.mode === 'teammate' ? 'بوت للفريق بأكمله. امنحه مهمة وسيتابعها حتى إنجازها.' : 'مساعدك الشخصي. امنحه مهمة وسيتابعها حتى إنجازها.')}</div></div>;
}
