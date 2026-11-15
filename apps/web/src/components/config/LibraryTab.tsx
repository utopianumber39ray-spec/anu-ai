import { useCallback, useEffect, useState } from 'react';
import type { Bot, LibraryFile } from '@shared/types';
import { configApi, type LibraryListing } from '../../lib/configApi';
import { relativeShort } from '../../lib/time';
import { useStore } from '../../store';
import { Icon } from '../Icon';
import { Glyph } from './glyphs';
import { formatBytes } from './ui';

export function LibraryTab({ bot }: { bot: Bot }) {
  const awake = useStore((s) => s.computer?.status === 'running');
  const [path, setPath] = useState('');
  const [list, setList] = useState<LibraryListing | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyFile, setBusyFile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async (wake = false) => {
    setLoading(true); setError(null);
    try { setList(await configApi.files(bot.id, path, wake)); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, [bot.id, path]);
  useEffect(() => { setPath(''); setList(null); }, [bot.id]);
  useEffect(() => { load(); }, [load, awake]);
  const download = async (f: LibraryFile) => {
    const rel = path ? `${path}/${f.name}` : f.name;
    setBusyFile(f.name); setError(null);
    try {
      const { url } = await configApi.downloadFile(bot.id, rel);
      const a = document.createElement('a'); a.href = url; a.download = f.name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { setError(`تعذر تنزيل ${f.name}: ${(e as Error).message}`); } finally { setBusyFile(null); }
  };
  const crumbs = path ? path.split('/') : [];
  return (
    <div className="details__sections"><section>
      <div className="section-label section-label--row"><span className="lib-crumbs">{crumbs.length ? <><button type="button" className="link-btn link-btn--small" onClick={() => setPath('')}>الملفات</button>{crumbs.map((c, i) => <span key={i} className="lib-crumbs__part"><Icon name="chev_right" size={8} opacity={0.5} /><button type="button" className="link-btn link-btn--small" onClick={() => setPath(crumbs.slice(0, i + 1).join('/'))}>{c}</button></span>)}</> : 'الملفات'}</span><button type="button" className="link-btn link-btn--small" onClick={() => load()} disabled={loading} aria-label="تحديث الملفات" title="تحديث"><Icon name="refresh" size={12} opacity={0.7} style={loading ? { animation: 'cfg-spin 0.8s linear infinite' } : undefined} /></button></div>
      <div className="panel-card">
        {list?.status === 'asleep' ? <div className="lib-empty"><div>حاسوب {bot.name} نائم. أيقظه لرؤية الملفات المحفوظة.</div><button type="button" className="cfg-btn cfg-btn--secondary" onClick={() => load(true)} disabled={loading}>{loading ? 'جارٍ الإيقاظ…' : 'أيقظه واعرض الملفات'}</button></div>
          : !list && loading ? <div className="panel-empty">جارٍ البحث عن الملفات…</div>
            : list?.status === 'error' ? <div className="panel-empty">تعذر الوصول إلى الحاسوب. {list.error ? <span className="lib-err">{list.error}</span> : null}</div>
              : !list?.files.length ? <div className="panel-empty panel-empty--center">{path ? 'هذا المجلد فارغ.' : `تُحفظ هنا الملفات التي ينشئها ${bot.name}، مثل التقارير والملاحظات.`}</div>
                : list.files.map((f) => <div key={f.name} className={`lib-row${f.isDir ? ' is-dir' : ''}`}>
                  <button type="button" className="lib-row__main" onClick={() => (f.isDir ? setPath(path ? `${path}/${f.name}` : f.name) : download(f))} title={f.isDir ? `فتح ${f.name}` : `تنزيل ${f.name}`}><span className="lib-row__icon"><Glyph name={f.isDir ? 'folder' : 'doc'} size={16} opacity={0.6} /></span><span className="panel-row__text"><span className="panel-row__title">{f.name}</span><span className="panel-row__meta">{f.isDir ? 'مجلد' : formatBytes(f.size)} · {relativeShort(f.modifiedAt)}</span></span></button>
                  {f.isDir ? <Icon name="chev_right" size={12} opacity={0.5} /> : <button type="button" className="cfg-icon-btn" onClick={() => download(f)} disabled={busyFile === f.name} aria-label={`تنزيل ${f.name}`} title="تنزيل">{busyFile === f.name ? <span className="cfg-spinner" /> : <Glyph name="download" size={14} />}</button>}
                </div>)}
      </div>{error && <div className="cfg-error cfg-error--small">{error}</div>}
    </section></div>
  );
}
