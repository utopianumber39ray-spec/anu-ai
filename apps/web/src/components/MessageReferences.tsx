import { Children, cloneElement, isValidElement, useEffect, useState, type ReactNode } from 'react';
import type { Bot } from '@shared/types';
import { configApi } from '../lib/configApi';
import { extractReferences, type MessageReference } from '../lib/references';
import { sortedRows, useStore } from '../store';
import { AttachmentPreview, type PreviewFile } from './AttachmentPreview';
import { ReferenceIcon } from './ReferenceIcon';

function SiteIcon({ url, kind }: { url: string; kind: MessageReference['kind'] }) {
  const [attempt, setAttempt] = useState(0);
  const origin = new URL(url).origin;
  useEffect(() => setAttempt(0), [origin]);
  if (kind === 'github') return <ReferenceIcon kind="github" size={16} />;
  const source = attempt === 0 ? `${origin}/favicon.ico` : `https://www.google.com/s2/favicons?domain_url=${encodeURIComponent(origin)}&sz=32`;
  return attempt > 1 ? <ReferenceIcon kind="web" size={16} /> : <img className="inline-reference__favicon" src={source} alt="" width="16" height="16" loading="lazy" referrerPolicy="no-referrer" onError={() => setAttempt(value => value + 1)} />;
}

export function WebReference({ url, children }: { url: string; children: ReactNode; bot: Bot }) {
  const reference = extractReferences(url)[0];
  return <a className="inline-reference is-web" href={url} target="_blank" rel="noreferrer noopener" title={`فتح ${url} في متصفحك`} dir="ltr"><SiteIcon url={url} kind={reference?.kind ?? 'web'} /><span>{children}</span></a>;
}

function FileReference({ reference, bot, onPreview }: { reference: MessageReference; bot: Bot; onPreview: (file: PreviewFile) => void }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const open = async () => {
    if (busy || !reference.path) return;
    setBusy(true); setNotice('');
    try {
      if (reference.kind === 'folder') {
        setNotice('اطلب من الوكيل ملفاً محدداً داخل هذا المجلد لمعاينته.');
        return;
      }
      const requested = reference.path.replace(/^@/, '').replace(/^\.?\//, '');
      const attachment = sortedRows(useStore.getState().transcripts[bot.id]).flatMap(row => row.body.type === 'message' ? row.body.attachments ?? [] : [])
        .find(file => file.name === requested || file.name.endsWith(`/${requested}`) || file.name.split('/').at(-1) === reference.label);
      if (attachment) { onPreview(attachment); return; }
      const { files } = await configApi.files(bot.id);
      const file = files.find(item => !item.isDir && (item.name === requested || item.name.endsWith(`/${requested}`) || item.name.split('/').at(-1) === reference.label));
      if (!file) { setNotice('لم يظهر هذا الملف بعد. اطلب من الوكيل إرفاقه في المحادثة لمعاينته.'); return; }
      const { url } = await configApi.downloadFile(bot.id, file.name);
      const id = url.match(/\/api\/artifacts\/([^/]+)\/download/)?.[1];
      onPreview({ id, url: id ? undefined : url, name: file.name.split('/').at(-1) ?? reference.label, mimeType: file.mimeType, size: file.size });
    } catch {
      setNotice('تعذر فتح الملف. اطلب من الوكيل إرفاقه في المحادثة ثم أعد المحاولة.');
    } finally { setBusy(false); }
  };
  return <><button type="button" className="inline-reference is-file" onClick={() => void open()} disabled={busy} title={reference.kind === 'folder' ? 'مجلد في مساحة عمل البوت' : `معاينة ${reference.label}`} dir="ltr"><ReferenceIcon kind={reference.kind} name={reference.label} size={16} /><span>{reference.label}</span></button>{notice && <span className="inline-reference__notice" role="status">{notice}</span>}</>;
}

export function InlineText({ text, bot }: { text: string; bot: Bot }) {
  const [preview, setPreview] = useState<PreviewFile | null>(null);
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const reference of extractReferences(text)) {
    if (reference.start < cursor) continue;
    parts.push(text.slice(cursor, reference.start));
    const key = `${reference.start}-${reference.raw}`;
    parts.push(reference.url ? <WebReference key={key} url={reference.url} bot={bot}>{reference.raw}</WebReference> : <FileReference key={key} reference={reference} bot={bot} onPreview={setPreview} />);
    cursor = reference.end;
  }
  parts.push(text.slice(cursor));
  return <>{parts}{preview && <AttachmentPreview file={preview} onClose={() => setPreview(null)} />}</>;
}

export function inlineChildren(children: ReactNode, bot: Bot): ReactNode {
  return Children.map(children, child => {
    if (typeof child === 'string') return <InlineText text={child} bot={bot} />;
    if (isValidElement(child) && child.type === WebReference) return child;
    if (isValidElement<{ children?: ReactNode }>(child) && child.props.children) return cloneElement(child, { children: inlineChildren(child.props.children, bot) });
    return child;
  });
}
