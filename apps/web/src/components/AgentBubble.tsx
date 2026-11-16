import { useEffect, useRef, useState } from 'react';
import { BotAvatarFor } from '../avatar/BotAvatar';
import { useConfigUI } from '../configStore';
import { api } from '../lib/api';
import { fileBase64 } from '../lib/fileEncoding';
import { useMobileLayout } from '../lib/mobileLayout';
import { useSelectedBot, useStore } from '../store';
import { startCall } from '../voice/call';
import { Icon } from './Icon';

type BubbleState = 'idle' | 'starting' | 'recording' | 'sending' | 'sent' | 'error';
interface Recording {
  phase: 'starting' | 'recording' | 'closed';
  stream?: MediaStream;
  recorder?: MediaRecorder;
  context?: AudioContext;
  frame?: number;
  chunks: Blob[];
  peak: number;
  released: boolean;
  cancelled: boolean;
}

export function AgentBubble() {
  const mobile = useMobileLayout();
  const bot = useSelectedBot();
  const chatOpen = useStore(s => s.mobileChatOpen);
  const detailsOpen = useStore(s => s.detailsOpen);
  const modal = useStore(s => s.modal);
  const view = useConfigUI(s => s.view);
  const enabled = useConfigUI(s => s.bubbleEnabled);
  const [state, setState] = useState<BubbleState>('idle');
  const [error, setError] = useState('');
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recording = useRef<Recording | null>(null);
  const longPress = useRef(false);
  const stateRef = useRef<BubbleState>('idle');
  stateRef.current = state;

  const stopMedia = (session: Recording) => {
    session.phase = 'closed';
    if (session.frame) cancelAnimationFrame(session.frame);
    session.stream?.getTracks().forEach(track => track.stop());
    void session.context?.close().catch(() => {});
    recording.current = null;
  };
  const resetLater = (next: BubbleState, message = '') => {
    setState(next); setError(message);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => { setState('idle'); setError(''); }, next === 'error' ? 6000 : 2400);
  };
  const open = () => {
    if (!bot) return;
    useConfigUI.getState().setView('chat');
    useStore.getState().selectBot(bot.id);
    useStore.getState().set({ detailsOpen: false });
    useStore.getState().openMobileChat();
  };
  const sendRecording = async (session: Recording) => {
    if (!bot) return;
    const blob = new Blob(session.chunks, { type: session.recorder?.mimeType || 'audio/webm' });
    stopMedia(session);
    if (blob.size < 100) { resetLater('error', 'لم يُسجّل صوت واضح. أعد المحاولة.'); return; }
    setState('sending');
    try {
      const extension = blob.type.includes('ogg') ? 'ogg' : blob.type.includes('mp4') ? 'm4a' : 'webm';
      const { row } = await api.send(bot.id, 'رسالة صوتية', [{ name: `رسالة-صوتية.${extension}`, mimeType: blob.type.split(';')[0], base64: await fileBase64(blob) }]);
      useStore.getState().upsertRows(bot.id, row.generation, [row]);
      resetLater('sent');
    } catch (e) { resetLater('error', (e as Error).message || 'تعذر إرسال الرسالة الصوتية'); }
  };
  const beginRecording = async () => {
    if (!bot || recording.current || stateRef.current === 'sending') return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { resetLater('error', 'تسجيل الصوت غير مدعوم في هذا المتصفح.'); return; }
    const session: Recording = { phase: 'starting', chunks: [], peak: 0, released: false, cancelled: false };
    recording.current = session; setState('starting'); setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (session.cancelled || recording.current !== session) { stream.getTracks().forEach(track => track.stop()); return; }
      if (session.released) { stopMedia(session); if (bot) startCall(bot.id); return; }
      session.stream = stream;
      const context = new AudioContext();
      session.context = context;
      await context.resume();
      if (session.cancelled || recording.current !== session) { stopMedia(session); return; }
      if (session.released) { stopMedia(session); startCall(bot.id); return; }
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const listen = () => {
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) { const level = (sample - 128) / 128; sum += level * level; }
        session.peak = Math.max(session.peak, Math.sqrt(sum / samples.length));
        if (session.phase === 'recording') session.frame = requestAnimationFrame(listen);
      };
      const recorder = new MediaRecorder(stream);
      session.recorder = recorder;
      recorder.ondataavailable = event => { if (event.data.size) session.chunks.push(event.data); };
      recorder.onstop = () => {
        if (session.cancelled) { stopMedia(session); setState('idle'); return; }
        if (session.peak < 0.012) { stopMedia(session); setState('idle'); startCall(bot.id); }
        else void sendRecording(session);
      };
      recorder.onerror = () => { stopMedia(session); resetLater('error', 'تعذر تسجيل الصوت.'); };
      session.phase = 'recording'; recorder.start(200); setState('recording'); listen();
      if (session.released) recorder.stop();
    } catch (e) {
      stopMedia(session);
      resetLater('error', (e as Error).name === 'NotAllowedError' ? 'اسمح بالوصول إلى الميكروفون لتسجيل رسالة أو بدء مكالمة.' : 'تعذر فتح الميكروفون.');
    }
  };
  const startHold = () => {
    if (!bot || stateRef.current === 'sending' || recording.current || holdTimer.current) return;
    longPress.current = false;
    holdTimer.current = setTimeout(() => { holdTimer.current = null; longPress.current = true; void beginRecording(); }, 480);
  };
  const finishHold = (cancelled = false) => {
    if (holdTimer.current) { clearTimeout(holdTimer.current); holdTimer.current = null; }
    if (!longPress.current) { if (cancelled) longPress.current = false; return; }
    const session = recording.current;
    if (!session) return;
    session.released = true; session.cancelled = cancelled;
    if (cancelled) {
      if (session.recorder?.state === 'recording') session.recorder.stop(); else stopMedia(session);
      setState('idle'); longPress.current = false; return;
    }
    if (session.phase === 'recording' && session.recorder?.state === 'recording') session.recorder.stop();
  };

  useEffect(() => () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    const session = recording.current;
    if (session) { session.cancelled = true; if (session.recorder?.state === 'recording') session.recorder.stop(); else stopMedia(session); }
  }, []);
  useEffect(() => { if (chatOpen && recording.current) finishHold(true); }, [chatOpen]);

  if (!enabled || !mobile || !bot || chatOpen || detailsOpen || modal || view !== 'chat') return null;
  const label = state === 'recording' ? 'اترك الزر لإرسال الصوت، أو استمر بصمت لبدء مكالمة' : state === 'starting' ? 'جارٍ فتح الميكروفون' : state === 'sending' ? 'جارٍ إرسال الرسالة الصوتية' : state === 'sent' ? 'أُرسلت الرسالة الصوتية' : `فتح محادثة ${bot.name}. اضغط مطولاً للتحدث أو لبدء مكالمة`;
  return <div className={`agent-bubble-wrap is-${state}`}>
    {(state === 'sent' || state === 'error') && <div className={`agent-bubble__notice${state === 'error' ? ' is-error' : ''}`} role={state === 'error' ? 'alert' : 'status'}>{state === 'sent' ? 'أُرسل تسجيلك إلى المحادثة' : error}</div>}
    <button type="button" className="agent-bubble" aria-label={label} title="اضغط للمحادثة · مطولاً للرسالة الصوتية أو المكالمة" disabled={state === 'sending'}
      onPointerDown={event => { if (event.button !== 0) return; event.currentTarget.setPointerCapture(event.pointerId); startHold(); }}
      onPointerUp={() => finishHold()} onPointerCancel={() => finishHold(true)} onContextMenu={event => event.preventDefault()}
      onClick={event => { if (longPress.current) { event.preventDefault(); longPress.current = false; } else open(); }}
      onKeyDown={event => { if (event.code === 'Space' && !event.repeat) { event.preventDefault(); longPress.current = true; void beginRecording(); } }}
      onKeyUp={event => { if (event.code === 'Space') { event.preventDefault(); finishHold(); } }}>
      <BotAvatarFor bot={bot} size={42} speaking={state === 'recording'} />
      <span className="agent-bubble__action" aria-hidden><Icon name={state === 'sent' ? 'check' : state === 'recording' || state === 'starting' ? 'mic' : 'chat_filled'} size={13} /></span>
    </button>
  </div>;
}
