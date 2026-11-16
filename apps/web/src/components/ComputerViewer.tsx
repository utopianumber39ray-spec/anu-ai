import { useEffect, useRef, useState } from 'react';
import type RFBType from '@novnc/novnc';
import { BotAvatarFor } from '../avatar/BotAvatar';
import { api } from '../lib/api';
import { botVars } from '../lib/colors';
import { useSelectedBot, useStore } from '../store';
import { computerStatusText } from './DetailsPanel';
import { Icon } from './Icon';

type Mode = 'watch' | 'control';
type Conn = 'connecting' | 'connected' | 'disconnected' | 'error';
export function ComputerViewer() {
  const bot = useSelectedBot();
  const computer = useStore((s) => s.computer);
  const set = useStore((s) => s.set);
  const screenRef = useRef<HTMLDivElement>(null);
  const rfbRef = useRef<RFBType | null>(null);
  const [mode, setMode] = useState<Mode>('watch');
  const [conn, setConn] = useState<Conn>('connecting');
  const [attempt, setAttempt] = useState(0);
  const running = computer?.status === 'running';
  const close = () => set({ viewerOpen: false });
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && mode === 'watch') { e.preventDefault(); close(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [mode]);
  useEffect(() => {
    if (!bot || !running || !screenRef.current) return;
    let disposed = false;
    let rfb: RFBType | null = null;
    setConn('connecting');
    (async () => {
      const { default: RFB } = await import('@novnc/novnc');
      if (disposed || !screenRef.current) return;
      const proto = location.protocol === 'https:' ? 'wss' : 'ws';
      rfb = new RFB(screenRef.current, `${proto}://${location.host}/api/bots/${bot.id}/screen?mode=${mode}`, { shared: true });
      rfb.viewOnly = mode === 'watch'; rfb.scaleViewport = true; rfb.resizeSession = false; rfb.background = 'transparent'; rfb.focusOnClick = mode === 'control';
      rfb.addEventListener('connect', () => { if (!disposed) { setConn('connected'); if (mode === 'control') rfb?.focus(); } });
      rfb.addEventListener('disconnect', (e) => { if (!disposed) setConn((e as CustomEvent<{ clean: boolean }>).detail?.clean ? 'disconnected' : 'error'); });
      rfb.addEventListener('securityfailure', () => { if (!disposed) setConn('error'); });
      rfbRef.current = rfb;
    })().catch(() => setConn('error'));
    return () => { disposed = true; try { rfb?.disconnect(); } catch { /* already closed */ } rfbRef.current = null; if (screenRef.current) screenRef.current.innerHTML = ''; };
  }, [bot?.id, running, mode, attempt]);
  if (!bot) return null;
  const busy = computer?.status === 'starting' || computer?.status === 'resuming' || computer?.status === 'creating';
  return <div className="viewer" role="dialog" aria-modal="true" aria-label={`حاسوب ${bot.name}`} style={botVars(bot.avatarColor)}>
    <div className="viewer__scrim" onClick={mode === 'watch' ? close : undefined} />
    <div className="viewer__top"><div className="viewer__title"><BotAvatarFor bot={bot} size={24} /><span>حاسوب {bot.name}</span><span className="viewer__status">{computerStatusText(computer)}</span></div><button type="button" className="viewer__close" onClick={close} aria-label="إغلاق الحاسوب"><Icon name="close" color="#FFFFFF" /></button></div>
    <div className="viewer__stage">{running ? <><div ref={screenRef} className={`viewer__screen${mode === 'control' ? ' is-control' : ''}`} />{conn !== 'connected' && <div className="viewer__overlay">{conn === 'connecting' ? 'جارٍ الاتصال بالشاشة…' : <><span>{conn === 'error' ? 'تعذر الوصول إلى الشاشة.' : 'انقطع الاتصال.'}</span><button type="button" className="btn btn--light" onClick={() => setAttempt((n) => n + 1)}>إعادة الاتصال</button></>}</div>}</> : <div className="viewer__overlay viewer__overlay--asleep"><span className="viewer__sleep-face"><i /><i /></span><span>{busy ? computerStatusText(computer) : computer?.status === 'absent' ? 'الحاسوب السحابي غير مهيأ.' : 'الحاسوب نائم.'}</span>{!busy && computer?.status !== 'absent' && <button type="button" className="btn btn--light" onClick={() => api.ensureComputer().catch(() => {})}>إيقاظ الحاسوب</button>}{computer?.error && <span className="viewer__err">{computer.error}</span>}</div>}</div>
    {running && <div className={`viewer__bar${mode === 'control' ? ' is-control' : ''}`}>{mode === 'watch' ? <><span className="viewer__bar-text"><b>وضع المشاهدة</b> · تولّ التحكم لاستخدام الفأرة ولوحة المفاتيح</span><button type="button" className="btn btn--light" onClick={() => setMode('control')}>تولّي التحكم</button></> : <><span className="viewer__bar-text"><span className="viewer__live-dot" /> <b>أنت تتحكم الآن</b></span><button type="button" className="btn btn--light" onClick={() => setMode('watch')}>انتهيت</button></>}</div>}
  </div>;
}
