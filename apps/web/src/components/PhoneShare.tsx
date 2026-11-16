import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

type ShareState = 'idle' | 'starting' | 'sharing' | 'capturing' | 'error';
type Point = { x: number; y: number };
type Selection = { start: Point; end: Point };

export function PhoneShare({ onCapture, onClose, returnFocus }: { onCapture: (file: File) => void; onClose: () => void; returnFocus?: HTMLElement | null }) {
  const [state, setState] = useState<ShareState>('idle');
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [cropping, setCropping] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const drawing = useRef(false);
  const previousFocus = useRef<HTMLElement | null>(returnFocus ?? document.activeElement as HTMLElement | null);

  const stop = () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };
  const close = () => { stop(); onClose(); };
  useEffect(() => {
    panelRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); return; }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const controls = Array.from(panelRef.current.querySelectorAll<HTMLElement>('button:not(:disabled),video[tabindex]'));
      if (!controls.length) return;
      const first = controls[0]; const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', keydown);
    return () => { window.removeEventListener('keydown', keydown); stop(); previousFocus.current?.focus(); };
  }, []);

  const start = async () => {
    setError(''); setState('starting');
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) throw new Error('مشاركة الشاشة غير مدعومة في هذا المتصفح. يمكنك إرفاق صورة بدلاً منها.');
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false });
      streamRef.current = stream;
      stream.getVideoTracks()[0]?.addEventListener('ended', () => { stop(); setState('idle'); setReady(false); setSelection(null); });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setState('sharing');
    } catch (e) {
      stop();
      setState('error');
      setError((e as Error).name === 'NotAllowedError' ? 'لم تتم مشاركة الشاشة. امنح الإذن عندما تكون مستعداً.' : (e as Error).message || 'تعذر بدء مشاركة الشاشة.');
    }
  };
  const point = (event: React.PointerEvent<HTMLDivElement>): Point => {
    const box = stageRef.current!.getBoundingClientRect();
    return { x: Math.max(0, Math.min(box.width, event.clientX - box.left)), y: Math.max(0, Math.min(box.height, event.clientY - box.top)) };
  };
  const capture = async (region?: Selection) => {
    const video = videoRef.current;
    if (!video?.videoWidth || state === 'capturing') return;
    setState('capturing'); setError('');
    try {
      const stage = stageRef.current!.getBoundingClientRect();
      let sx = 0, sy = 0, sw = video.videoWidth, sh = video.videoHeight;
      if (region) {
        sx = Math.min(region.start.x, region.end.x) / stage.width * video.videoWidth;
        sy = Math.min(region.start.y, region.end.y) / stage.height * video.videoHeight;
        sw = Math.abs(region.end.x - region.start.x) / stage.width * video.videoWidth;
        sh = Math.abs(region.end.y - region.start.y) / stage.height * video.videoHeight;
      }
      if (sw < 8 || sh < 8) throw new Error('حدد منطقة أكبر من الشاشة أولاً.');
      const scale = Math.min(1, 1920 / sw);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(sw * scale)); canvas.height = Math.max(1, Math.round(sh * scale));
      canvas.getContext('2d')!.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob || blob.size > 10 * 1024 * 1024) throw new Error('تعذر إنشاء صورة بالحجم المسموح.');
      onCapture(new File([blob], `لقطة-شاشة-${new Date().toISOString().replaceAll(':', '-')}.png`, { type: 'image/png' }));
      close();
    } catch (e) { setError((e as Error).message || 'تعذر التقاط الشاشة'); setState('sharing'); }
  };
  const bounds = selection && stageRef.current ? {
    left: `${Math.min(selection.start.x, selection.end.x) / stageRef.current.clientWidth * 100}%`,
    top: `${Math.min(selection.start.y, selection.end.y) / stageRef.current.clientHeight * 100}%`,
    width: `${Math.abs(selection.end.x - selection.start.x) / stageRef.current.clientWidth * 100}%`,
    height: `${Math.abs(selection.end.y - selection.start.y) / stageRef.current.clientHeight * 100}%`,
  } : undefined;

  return <div className="phone-share" role="dialog" aria-modal="true" aria-labelledby="phone-share-title">
    <button type="button" className="phone-share__scrim" onClick={close} aria-label="إغلاق مشاركة الشاشة" tabIndex={-1} />
    <div className="phone-share__panel" ref={panelRef}>
      <header className="phone-share__header"><div><h2 id="phone-share-title">مشاركة شاشة الجهاز</h2><p>التقط الشاشة كاملة أو حدد جزءاً منها لإرفاقه برسالتك.</p></div><button type="button" className="icon-btn" onClick={close} aria-label="إغلاق"><Icon name="close" /></button></header>
      <div className={`phone-share__stage${cropping ? ' is-cropping' : ''}`} ref={stageRef}
        onPointerDown={event => { if (!cropping) return; event.currentTarget.setPointerCapture(event.pointerId); drawing.current = true; const at = point(event); setSelection({ start: at, end: at }); }}
        onPointerMove={event => { if (!drawing.current || !selection) return; setSelection({ ...selection, end: point(event) }); }}
        onPointerUp={() => { drawing.current = false; }} onPointerCancel={() => { drawing.current = false; }}>
        <video ref={videoRef} muted playsInline autoPlay onLoadedMetadata={() => setReady(true)} aria-label="معاينة الشاشة المشتركة" tabIndex={state === 'sharing' ? 0 : -1} />
        {state !== 'sharing' && state !== 'capturing' && <div className="phone-share__empty"><Icon name="monitor" size={32} opacity={0.55} /><p>لن تبدأ المشاركة إلا بعد إذنك من نافذة النظام.</p><button type="button" className="btn btn--primary" onClick={start} disabled={state === 'starting'}>{state === 'starting' ? 'جارٍ طلب الإذن…' : 'اختيار الشاشة'}</button></div>}
        {selection && <span className="phone-share__selection" style={bounds} aria-hidden />}
      </div>
      {error && <div className="composer__error" role="alert">{error}</div>}
      {state === 'sharing' || state === 'capturing' ? <div className="phone-share__controls">
        <button type="button" className="btn btn--secondary" onClick={() => { setCropping(!cropping); setSelection(null); }} disabled={!ready || state === 'capturing'}>{cropping ? 'إلغاء التحديد' : 'تحديد منطقة'}</button>
        {cropping && selection ? <button type="button" className="btn btn--primary" onClick={() => void capture(selection)} disabled={state === 'capturing'}>استخدام المنطقة</button> : <button type="button" className="btn btn--primary" onClick={() => void capture()} disabled={!ready || cropping || state === 'capturing'}>{state === 'capturing' ? 'جارٍ الالتقاط…' : 'التقاط الشاشة'}</button>}
        <button type="button" className="btn btn--light" onClick={() => { stop(); setState('idle'); setReady(false); setSelection(null); setCropping(false); }}>إيقاف المشاركة</button>
      </div> : <p className="phone-share__privacy">تظل المشاركة على جهازك، ولا يصل إلى الوكيل إلا ما تلتقطه وترفقه. لا يسمح المتصفح بالتحكم بلمسات نظام الهاتف.</p>}
    </div>
  </div>;
}
