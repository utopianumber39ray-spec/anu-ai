import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { ReferenceIcon } from './ReferenceIcon';
import { fileKind } from '../lib/references';

export interface PreviewFile { id?: string; url?: string; name: string; mimeType: string; size?: number }
type Content = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'image' | 'video' | 'audio' | 'pdf' | 'other'; url: string } | { kind: 'text'; text: string };

const textExtensions = new Set(['txt', 'md', 'csv', 'json', 'js', 'jsx', 'mjs', 'cjs', 'ts', 'tsx', 'py', 'css', 'html', 'xml', 'yaml', 'yml', 'toml', 'sql', 'sh', 'java', 'c', 'h', 'cpp', 'cs', 'go', 'rs', 'rb', 'php', 'log', 'ipynb']);
const canReadText = (file: PreviewFile) => file.mimeType.startsWith('text/') || /^(?:application\/(?:json|xml|yaml|sql))/.test(file.mimeType) || textExtensions.has(file.name.split('.').pop()?.toLowerCase() ?? '');
const fileType = (file: PreviewFile) => ({ python: 'ملف Python', excel: 'جدول بيانات', image: 'صورة', video: 'فيديو', audio: 'ملف صوتي', archive: 'أرشيف مضغوط', presentation: 'عرض تقديمي', document: 'مستند', code: 'ملف برمجي', folder: 'مجلد', web: 'صفحة ويب', github: 'GitHub', file: 'ملف' })[fileKind(file.name, file.mimeType)];

export function AttachmentPreview({ file, onClose }: { file: PreviewFile; onClose: () => void }) {
  const [content, setContent] = useState<Content>({ kind: 'loading' });
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(document.activeElement as HTMLElement | null);
  const downloadUrl = file.url ?? `/api/artifacts/${file.id}/download`;
  const url = `${downloadUrl}${downloadUrl.includes('?') ? '&' : '?'}inline=1`;
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  const close = useCallback(() => onCloseRef.current(), []);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); return; }
      if (event.key !== 'Tab') return;
      const controls = [...(panelRef.current?.querySelectorAll<HTMLElement>('button, a[href], audio, video, iframe') ?? [])];
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); previousFocus.current?.focus?.(); };
  }, [close]);
  useEffect(() => {
    let alive = true;
    setContent({ kind: 'loading' });
    const mediaKind = file.mimeType.startsWith('image/') ? 'image' : file.mimeType.startsWith('video/') ? 'video' : file.mimeType.startsWith('audio/') ? 'audio' : file.mimeType === 'application/pdf' ? 'pdf' : null;
    if (mediaKind) {
      setContent({ kind: mediaKind, url });
      return () => { alive = false; };
    }
    if (!canReadText(file)) {
      setContent({ kind: 'other', url });
      return () => { alive = false; };
    }
    fetch(url, { credentials: 'include' }).then(async response => {
      if (!response.ok) throw new Error('تعذر قراءة الملف');
      const text = await response.text();
      if (alive) setContent({ kind: 'text', text: text.slice(0, 500_000) });
    }).catch(error => { if (alive) setContent({ kind: 'error', message: error.message }); });
    return () => { alive = false; };
  }, [file.id, file.mimeType, url]);
  const mediaError = () => setContent({ kind: 'error', message: 'تعذر تشغيل الوسائط. يمكنك تنزيل الملف وفتحه على جهازك.' });
  return createPortal(<div className="artifact-preview" role="dialog" aria-modal="true" aria-label={`معاينة ${file.name}`}>
    <div className="modal-scrim" onMouseDown={close} />
    <div ref={panelRef} className="artifact-preview__panel">
      <header className="artifact-preview__header"><ReferenceIcon kind={fileKind(file.name, file.mimeType)} name={file.name} size={20} /><div className="artifact-preview__title"><b>{file.name}</b><small>{fileType(file)}</small></div><a className="btn btn--secondary btn--sm" href={downloadUrl} download={file.name} aria-label={`تنزيل ${file.name}`}><Icon name="arrow_down" size={14} />تنزيل</a><button type="button" className="icon-btn icon-btn--plain" onClick={close} aria-label="إغلاق المعاينة" autoFocus><Icon name="close" size={16} /></button></header>
      <div className={`artifact-preview__content is-${content.kind}`}>
        {content.kind === 'loading' && <div className="artifact-preview__empty" role="status">جارٍ فتح الملف…</div>}
        {content.kind === 'error' && <div className="artifact-preview__empty" role="alert"><b>تعذر فتح الملف</b><span>{content.message}</span><a className="btn btn--secondary" href={downloadUrl} download={file.name}>تنزيله بدلاً من ذلك</a></div>}
        {content.kind === 'image' && <img src={content.url} alt={file.name} onError={mediaError} />}
        {content.kind === 'video' && <video src={content.url} controls playsInline preload="metadata" aria-label={file.name} onError={mediaError} />}
        {content.kind === 'audio' && <div className="artifact-preview__player"><ReferenceIcon kind="audio" name={file.name} size={36} /><b>{file.name}</b><audio src={content.url} controls preload="metadata" aria-label={`تشغيل ${file.name}`} onError={mediaError} /></div>}
        {content.kind === 'pdf' && <iframe src={content.url} title={file.name} />}
        {content.kind === 'text' && <pre className="artifact-preview__code" dir="auto" aria-label={`محتوى ${file.name}`}>{content.text}</pre>}
        {content.kind === 'other' && <div className="artifact-preview__empty"><ReferenceIcon kind={fileKind(file.name, file.mimeType)} name={file.name} size={32} /><b>لا تتوفر معاينة مدمجة لهذا النوع</b><span>نزّل الملف لفتحه بالتطبيق المناسب.</span><a className="btn btn--primary" href={downloadUrl} download={file.name}>تنزيل الملف</a></div>}
      </div>
    </div>
  </div>, document.body);
}
