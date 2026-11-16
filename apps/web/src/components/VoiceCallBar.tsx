import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BotAvatarFor } from '../avatar/BotAvatar';
import { botVars } from '../lib/colors';
import { sortedRows, useStore } from '../store';
import { callLevels, endCall, toggleMute, useVoice } from '../voice/call';
import { AttachmentPreview, type PreviewFile } from './AttachmentPreview';
import { Icon } from './Icon';

function MicGlyph({ off }: { off?: boolean }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />{off && <path d="M4 4l16 16" />}</svg>;
}
function HangUpGlyph() {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M12 9.5c-2.6 0-5.1.5-7.3 1.6-.7.3-1.2 1-1.2 1.8v2.3c0 .8.7 1.4 1.5 1.3l3-.4c.7-.1 1.2-.7 1.2-1.4v-1.6c1.8-.5 3.8-.5 5.6 0v1.6c0 .7.5 1.3 1.2 1.4l3 .4c.8.1 1.5-.5 1.5-1.3v-2.3c0-.8-.5-1.5-1.2-1.8-2.2-1.1-4.7-1.6-7.3-1.6Z" /></svg>;
}
const fmt = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function VoiceCallBar() {
  const v = useVoice();
  const bot = useStore(s => s.bots.find(b => b.id === v.botId));
  const transcript = useStore(s => v.botId ? s.transcripts[v.botId] : undefined);
  const [now, setNow] = useState(Date.now());
  const [expanded, setExpanded] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [preview, setPreview] = useState<PreviewFile | null>(null);
  const avatarRef = useRef<HTMLSpanElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const active = v.status === 'connecting' || v.status === 'live';
  const media = useMemo(() => sortedRows(transcript).flatMap(row => row.body.type === 'message' && row.body.role === 'assistant' ? row.body.attachments ?? [] : []).filter(file => /^(image|video|audio)\//.test(file.mimeType)), [transcript]);
  const latest = media[media.length - 1];
  const toolActive = useMemo(() => sortedRows(transcript).some(row => row.body.type === 'tool-call' && row.body.status === 'running' && /computer|screen/i.test(row.body.name)), [transcript]);
  useEffect(() => { setExpanded(false); setMediaOpen(false); }, [v.botId]);
  useEffect(() => { if (v.status !== 'live') return; const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, [v.status]);
  useEffect(() => { if (toolActive && v.status === 'live') useStore.getState().set({ viewerOpen: true }); }, [toolActive, v.status]);
  useEffect(() => {
    if (!active) return;
    let raf = 0; let out = 0; let mic = 0;
    const tick = () => {
      const levels = callLevels(); out = out * 0.7 + levels.out * 0.3; mic = mic * 0.7 + Math.min(1, levels.mic * 3) * 0.3;
      const el = avatarRef.current; if (el) { el.style.setProperty('--out', out.toFixed(3)); el.style.setProperty('--mic', mic.toFixed(3)); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);
  useLayoutEffect(() => { if (expanded && logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [expanded, v.captions]);
  if (v.status === 'idle' || v.status === 'ending' || !bot) return null;
  const working = v.working.length > 0;
  const status = v.status === 'connecting' ? 'جارٍ الاتصال…' : v.status === 'error' ? v.error ?? 'انتهت المكالمة' : v.speaking ? 'يتحدث' : v.listening ? 'يستمع' : working ? 'جارٍ العمل…' : v.thinking ? 'يفكر…' : v.muted ? 'الصوت مكتوم' : 'يستمع';
  const lines = v.captions.filter(c => c.text.trim());
  const last = lines.slice(-2);
  const task = working ? v.working[v.working.length - 1].request : '';
  return <>
    <div className={`vcall is-${v.status}${v.speaking ? ' is-speaking' : ''}${v.listening ? ' is-listening' : ''}${working ? ' is-working' : ''}`} style={botVars(bot.avatarColor)} role="region" aria-label={`مكالمة صوتية مع ${bot.name}`}>
      <div className="vcall__main"><span className="vcall__avatar" ref={avatarRef}><span className="vcall__halo" aria-hidden /><BotAvatarFor bot={bot} size={36} speaking={v.speaking} /></span><div className="vcall__info"><div className="vcall__title"><span className="vcall__name">{bot.name}</span>{v.status === 'live' && v.startedAt && <span className="vcall__time">{fmt(now - v.startedAt)}</span>}</div><div className={`vcall__status${working && !v.speaking && !v.listening ? ' vcall__shimmer' : ''}`} aria-live="polite">{status}{working && <span className="vcall__task" title={task}> · {task}</span>}</div></div><div className="vcall__actions">
        {active && latest && <button type="button" className={`vcall__btn${mediaOpen ? ' is-on' : ''}`} onClick={() => { setMediaOpen(!mediaOpen); setExpanded(false); }} aria-label="عرض وسائط الوكيل" aria-expanded={mediaOpen}><Icon name="image" size={16} /></button>}
        {active && <button type="button" className="vcall__btn" onClick={() => useStore.getState().set({ viewerOpen: true })} aria-label="عرض حاسوب الوكيل"><Icon name="monitor" size={16} /></button>}
        {active && <button type="button" className={`vcall__btn${v.muted ? ' is-on' : ''}`} onClick={toggleMute} aria-pressed={v.muted} aria-label={v.muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'} title={v.muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}><MicGlyph off={v.muted} /></button>}
        {active ? <button type="button" className="vcall__btn vcall__btn--end" onClick={endCall} aria-label="إنهاء المكالمة" title="إنهاء المكالمة"><HangUpGlyph /></button> : <button type="button" className="vcall__btn" onClick={() => useVoice.setState({ status: 'idle', botId: null, error: null })} aria-label="إغلاق">✕</button>}
      </div></div>
      {v.status === 'live' && !mediaOpen && (expanded ? <div className="vcall__log" ref={logRef}>{lines.length ? lines.map(c => <div key={c.id} className={`vcall__line is-${c.role}`}><b>{c.role === 'user' ? 'أنت' : bot.name}</b> {c.text}</div>) : <div className="vcall__line is-empty">لم يُقل شيء بعد.</div>}<button type="button" className="vcall__toggle" onClick={() => setExpanded(false)}>إخفاء النص</button></div> : <button type="button" className="vcall__captions" onClick={() => setExpanded(true)} title="عرض النص الكامل">{last.length ? last.map(c => <span key={c.id} className={`vcall__caption is-${c.role}${c.final ? '' : ' is-partial'}`}>{c.text}</span>) : <span className="vcall__caption is-empty">{v.muted ? 'الصوت مكتوم.' : `ألقِ التحية على ${bot.name}.`}</span>}</button>)}
      {v.status === 'live' && mediaOpen && <div className="vcall__media">{latest ? latest.mimeType.startsWith('image/') ? <button type="button" onClick={() => setPreview(latest)} aria-label={`فتح ${latest.name}`}><img src={`/api/artifacts/${latest.id}/download?inline=1`} alt={latest.name} /></button> : latest.mimeType.startsWith('video/') ? <video src={`/api/artifacts/${latest.id}/download?inline=1`} controls playsInline aria-label={latest.name} /> : <audio src={`/api/artifacts/${latest.id}/download?inline=1`} controls aria-label={latest.name} /> : <span className="vcall__media-empty">لم يرسل الوكيل وسائط بعد.</span>}</div>}
    </div>
    {preview && <AttachmentPreview file={preview} onClose={() => setPreview(null)} />}
  </>;
}
