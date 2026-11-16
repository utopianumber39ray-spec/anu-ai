import { Fragment, memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Bot, LiveState, MessageBody, Row, ToolCallBody } from '@shared/types';
import { BotAvatar, BotAvatarFor } from '../avatar/BotAvatar';
import { clock, dividerLabel } from '../lib/time';
import { useStore } from '../store';
import { ActivityLine } from './ActivityLine';
import { CardRow } from './cards/Cards';
import { Icon } from './Icon';
import { Markdown } from './Markdown';
import { AttachmentPreview, type PreviewFile } from './AttachmentPreview';
import { InlineText } from './MessageReferences';
import { ReferenceIcon } from './ReferenceIcon';
import { fileKind } from '../lib/references';

type Item = { kind: 'divider'; key: string; ts: number } | { kind: 'group'; key: string; side: 'left' | 'right'; from?: MessageBody['from']; rows: Row[] } | { kind: 'steps'; key: string; rows: Row[] } | { kind: 'row'; key: string; row: Row };
const DIVIDER_GAP = 60 * 60 * 1000;
const GROUP_GAP = 5 * 60 * 1000;
function buildItems(rows: Row[]): Item[] {
  const items: Item[] = [];
  let prevTs = 0;
  for (const row of rows) {
    if (!prevTs || row.createdAt - prevTs > DIVIDER_GAP) items.push({ kind: 'divider', key: `d${row.seq}`, ts: row.createdAt });
    prevTs = row.createdAt;
    const last = items[items.length - 1];
    const b = row.body;
    if (b.type === 'tool-call') { if (last?.kind === 'steps') last.rows.push(row); else items.push({ kind: 'steps', key: `s${row.seq}`, rows: [row] }); continue; }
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
const Bubble = memo(function Bubble({ row, side, pos, isNew, bot }: { row: Row; side: 'left' | 'right'; pos: string; isNew: boolean; bot: Bot }) {
  const b = row.body as MessageBody;
  const [preview, setPreview] = useState<PreviewFile | null>(null);
  return <><div className={`bubble-wrap is-${side}${isNew ? ' is-new' : ''}`} data-row-seq={row.seq}><div className={`bubble is-${side === 'right' ? 'user' : 'agent'}${pos}${b.streaming ? ' is-streaming' : ''}`}>
    {side === 'right' ? <div className="bubble__plain" dir="auto"><InlineText text={b.text} bot={bot} /></div> : <Markdown text={b.text || ' '} bot={bot} />}
    {b.attachments && b.attachments.length > 0 && <div className="bubble__attachments">{b.attachments.map((file) => file.mimeType.startsWith('image/') ? <button key={file.id} type="button" className="bubble__attachment-image" onClick={() => setPreview(file)} aria-label={`معاينة ${file.name}`}><img src={`/api/artifacts/${file.id}/download?inline=1`} alt={file.name} loading="lazy" /><span className="bubble__attachment-name">{file.name}</span></button> : <button key={file.id} type="button" className="bubble__attachment" onClick={() => setPreview(file)} aria-label={`معاينة ${file.name}`}><ReferenceIcon kind={fileKind(file.name, file.mimeType)} name={file.name} size={22} /><span className="bubble__attachment-name">{file.name}</span><span className="bubble__attachment-size">{file.size < 1024 ? `${file.size} بايت` : `${Math.ceil(file.size / 1024)} ك.ب`}</span></button>)}</div>}
    {b.citations && b.citations.length > 0 && <div className="bubble__cites">{b.citations.slice(0, 6).map((c, i) => { let host = c.url; try { host = new URL(c.url).hostname.replace(/^www\./, ''); } catch { /* keep */ } return <a key={i} className="cite-chip" href={c.url} target="_blank" rel="noreferrer noopener" title={c.title ?? c.url}>{host}</a>; })}</div>}
  </div><span className="bubble__time">{clock(row.createdAt)}</span></div>{preview && <AttachmentPreview file={preview} onClose={() => setPreview(null)} />}</>;
});
function SenderLabel({ from }: { from: NonNullable<MessageBody['from']> }) {
  const bot = useStore((s) => (from.kind === 'bot' ? s.bots.find((b) => b.id === from.id) : undefined));
  return <div className="sender-label">{bot ? <BotAvatarFor bot={bot} size={16} /> : from.kind === 'routine' ? <Icon name="clock" size={12} opacity={0.56} /> : from.kind === 'voice' ? <Icon name="voice_a" size={12} opacity={0.56} /> : <BotAvatar shape="hexa" color="gray" size={16} />}<span>{from.kind === 'routine' ? `مهمة مجدولة · ${from.name}` : from.kind === 'voice' ? 'سُئل في مكالمة صوتية' : `من ${from.name}`}</span></div>;
}
function Steps({ rows, hideRunning }: { rows: Row[]; hideRunning: boolean }) {
  const [open, setOpen] = useState(false);
  const calls = rows.map((r) => r.body as ToolCallBody);
  const visible = hideRunning ? calls.filter((c) => c.status !== 'running') : calls;
  if (!visible.length) return null;
  return <div className={`steps${open ? ' is-open' : ''}`}><button type="button" className="steps__toggle" onClick={() => setOpen(!open)} aria-expanded={open}>{visible.length} {visible.length === 1 ? 'خطوة' : 'خطوات'}<Icon name="chev_down" size={10} opacity={0.66} className="steps__chev" /></button>{open && <ul className="steps__list">{visible.map((c) => <li key={c.callId} className={`step is-${c.status}`}><span className="step__dot" /><span className="step__label">{c.label}</span>{c.summary && <span className="step__summary">{c.summary}</span>}{c.status === 'error' && <span className="step__summary">فشلت</span>}{c.status === 'denied' && <span className="step__summary">غير مسموحة</span>}{c.screenshot && <img className="step__shot" src={c.screenshot} alt="" />}</li>)}</ul>}</div>;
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
        case 'steps': return <Steps key={it.key} rows={it.rows} hideRunning={running} />;
        case 'row': return <SystemRow key={it.key} row={it.row} />;
        case 'group': return <div key={it.key} className={`group is-${it.side}`}>{it.from && <SenderLabel from={it.from} />}{it.rows.map((r, i) => <Fragment key={r.seq}><Bubble row={r} side={it.side} pos={cornerClass(i, it.rows.length)} isNew={r.seq === sentSeq} bot={bot} /></Fragment>)}</div>;
      }
    })}
    {showActivity && live && <ActivityLine bot={bot} live={live} rows={rows} />}
  </div></div>{showJump && <button type="button" className="jump-btn" onClick={jump} aria-label="الانتقال إلى الأسفل"><Icon name="arrow_down" size={16} /></button>}</div>;
}
function EmptyChat({ bot }: { bot: Bot }) {
  return <div className="empty-chat"><BotAvatarFor bot={bot} size={72} /><div className="empty-chat__title">{bot.name}</div><div className="empty-chat__sub">{bot.description || (bot.mode === 'teammate' ? 'بوت للفريق بأكمله. امنحه مهمة وسيتابعها حتى إنجازها.' : 'مساعدك الشخصي. امنحه مهمة وسيتابعها حتى إنجازها.')}</div></div>;
}
