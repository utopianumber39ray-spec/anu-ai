import { useCallback, useEffect, useState } from 'react';
import type { Toolkit } from '@shared/types';
import { api, type AppsResponse } from '../../lib/api';
import { useStore } from '../../store';
import { Icon, type IconName } from '../Icon';
import { ToolkitLogo } from '../ToolkitLogo';
import { Modal } from './Modal';

const FILTERS: { label: string; category: string }[] = [
  { label: 'الإنتاجية', category: 'productivity' },
  { label: 'التواصل', category: 'communication' },
];
type View = { kind: 'all' } | { kind: 'category'; category: string };

function AppRow({ app }: { app: Toolkit }) {
  return (
    <div className="app-row" title={app.description}>
      <ToolkitLogo name={app.name} logo={app.logo} icon={app.icon as IconName | undefined} tile={app.tile} />
      <span className="app-row__text"><span className="app-row__name">{app.name}</span>{app.description && <span className="app-row__desc">{app.description}</span>}</span>
      <span className="app-row__connected is-static"><Icon name="check" size={12} opacity={0.56} />مدمج</span>
    </div>
  );
}

export function ConnectAppsModal() {
  const setModal = useStore((s) => s.setModal);
  const close = useCallback(() => setModal(null), [setModal]);
  const [view, setView] = useState<View>({ kind: 'all' });
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [data, setData] = useState<AppsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { const timer = setTimeout(() => setDebounced(search.trim()), 200); return () => clearTimeout(timer); }, [search]);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    const category = view.kind === 'category' ? view.category : '';
    api.apps(debounced, category)
      .then((result) => { if (alive) setData(result); })
      .catch((e: Error) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [debounced, view]);

  const apps = data?.apps ?? [];
  const activeCategory = view.kind === 'category' ? view.category : null;
  let body: React.ReactNode;
  if (error) body = <div className="apps-empty" role="alert">تعذر تحميل الإضافات. {error}</div>;
  else if (!data && loading) body = <div className="apps-empty" role="status">جارٍ تحميل الإضافات…</div>;
  else if (!apps.length) body = <div className="apps-empty" role="status">لا توجد إضافات تطابق «{debounced}».</div>;
  else body = <div className="app-grid">{apps.map((app) => <AppRow key={app.slug} app={app} />)}</div>;

  return (
    <Modal onClose={close} className="apps-modal" label="متجر الإضافات">
      <button type="button" className="modal__close apps-modal__close" onClick={close} aria-label="إغلاق" title="العودة"><Icon name="arrow_right" size={18} opacity={0.72} /></button>
      <div className="apps-modal__head">
        <div className="apps-modal__titlerow"><span className="apps-modal__title">متجر الإضافات</span></div>
        <div className="apps-modal__controls">
          <div className="apps-modal__searchrow">
            <label className="pill-input"><Icon name="search" size={14} opacity={0.56} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث في الإضافات" aria-label="البحث في الإضافات" dir="auto" /></label>
          </div>
          <div className="cat-pills">
            {FILTERS.map((filter) => <button key={filter.category} type="button" className={`cat-pill${activeCategory === filter.category ? ' is-active' : ''}`} onClick={() => setView(activeCategory === filter.category ? { kind: 'all' } : { kind: 'category', category: filter.category })}>{filter.label}</button>)}
          </div>
        </div>
      </div>
      <div className="apps-modal__body">{body}</div>
    </Modal>
  );
}
