import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Toolkit } from '@shared/types';
import { configApi } from '../../lib/configApi';
import { useConfigUI, type AppSection } from '../../configStore';
import { useStore } from '../../store';
import { useMobileLayout } from '../../lib/mobileLayout';
import { Icon } from '../Icon';
import { ToolkitLogo } from '../ToolkitLogo';
import { Glyph } from './glyphs';

const SECTIONS: { id: AppSection; label: string }[] = [
  { id: 'general', label: 'الواجهة' },
  { id: 'apps', label: 'التطبيقات المرتبطة' },
  { id: 'account', label: 'الحساب' },
];
export function AppSettings() {
  const section = useConfigUI((s) => s.appSettings);
  const close = useConfigUI((s) => s.closeAppSettings);
  const open = useConfigUI((s) => s.openAppSettings);
  const mobile = useMobileLayout();
  const menu = section === 'menu';
  const rootRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!section) return;
    if (!openerRef.current) openerRef.current = document.activeElement as HTMLElement | null;
    rootRef.current?.querySelector<HTMLElement>('.app-settings__section-back, .app-settings__back, .app-settings__simple-item')?.focus();
    const k = (e: KeyboardEvent) => {
      if (document.querySelector('.modal-root')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (useConfigUI.getState().appSettings !== 'menu') open('menu'); else close();
        return;
      }
      if (e.key !== 'Tab' || !rootRef.current) return;
      const items = [...rootRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])')]
        .filter(element => element.getClientRects().length > 0);
      if (!items.length) { e.preventDefault(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !rootRef.current.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !rootRef.current.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', k);
    return () => {
      window.removeEventListener('keydown', k);
      if (useConfigUI.getState().appSettings === null) { openerRef.current?.focus(); openerRef.current = null; }
    };
  }, [section, close, open, mobile]);
  if (!section) return null;
  return createPortal(
    <div ref={rootRef} className={`app-settings is-simple${mobile ? ' is-mobile' : ''}${menu ? ' is-menu' : ''}`} role="dialog" aria-modal="true" aria-label="الإعدادات">
      <div className="app-settings__sheet">
        {menu ? <div className="app-settings__simple-menu">
          <header className="app-settings__simple-header"><h1>الإعدادات</h1><button type="button" className="app-settings__back" onClick={close} aria-label="العودة إلى البوتات" title="العودة إلى البوتات"><Glyph name="arrow_right" size={18} /></button></header>
          <div className="app-settings__simple-list">{SECTIONS.map((item) => <button key={item.id} type="button" className="app-settings__simple-item" onClick={() => open(item.id)}><span className={`app-settings__simple-icon is-${item.id}`}><Glyph name={item.id === 'general' ? 'gear' : item.id === 'apps' ? 'spark' : 'doc'} size={20} /></span><span>{item.label}</span><Icon name="chev_right" size={16} opacity={0.48} /></button>)}</div>
        </div> : <div className="app-settings__main">
          <button type="button" className="app-settings__back app-settings__section-back" onClick={() => open('menu')} aria-label="العودة إلى الإعدادات" title="العودة إلى الإعدادات"><Glyph name="arrow_right" size={18} /></button>
          <div className="app-settings__page" key={section}>{section === 'general' && <GeneralSection />}{section === 'apps' && <AppsSection />}{section === 'account' && <AccountSection />}</div>
        </div>}
      </div>
    </div>, document.body,
  );
}
function PageHead({ title, sub }: { title: string; sub?: string }) {
  return <div className="app-settings__head"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>;
}
function GeneralSection() {
  const theme = useConfigUI((s) => s.theme);
  const setTheme = useConfigUI((s) => s.setTheme);
  return <><PageHead title="الواجهة" /><section className="cfg-section"><div className="cfg-section__label">المظهر</div><div className="cfg-seg" role="radiogroup" aria-label="المظهر">
    <button type="button" role="radio" aria-checked={theme === 'system'} className={theme === 'system' ? 'is-active' : ''} onClick={() => setTheme('system')}>النظام</button>
    <button type="button" role="radio" aria-checked={theme === 'light'} className={theme === 'light' ? 'is-active' : ''} onClick={() => setTheme('light')}>فاتح</button>
    <button type="button" role="radio" aria-checked={theme === 'dark'} className={theme === 'dark' ? 'is-active' : ''} onClick={() => setTheme('dark')}>داكن</button>
  </div></section></>;
}
function AppsSection() {
  const version = useStore((s) => s.connectionsVersion);
  const [apps, setApps] = useState<Toolkit[] | null>(null);
  useEffect(() => { configApi.connectedApps().then((r) => setApps(r.connectedApps ?? [])).catch(() => setApps([])); }, [version]);
  const openApps = () => { useConfigUI.getState().closeAppSettings(); useStore.getState().setModal('apps'); };
  return <><PageHead title="التطبيقات المرتبطة" /><section className="cfg-section"><div className="cfg-card"><div className="cfg-row"><div className="cfg-row__text"><div className="cfg-row__title">{apps === null ? 'جارٍ التحقق…' : apps.length ? `${apps.length} تطبيقات مرتبطة` : 'لا توجد تطبيقات مرتبطة'}</div></div><button type="button" className="cfg-btn cfg-btn--primary" onClick={openApps}>{apps?.length ? 'إدارة' : 'ربط'}</button></div>
    {apps?.map((a) => <div key={a.slug} className="cfg-row"><ToolkitLogo name={a.name} logo={a.logo} size={28} radius={7} /><div className="cfg-row__text"><div className="cfg-row__title">{a.name}</div>{a.description && <div className="cfg-row__sub">{a.description}</div>}</div><span className="cfg-chip">مرتبط</span></div>)}
  </div></section></>;
}
function AccountSection() {
  const user = useStore((s) => s.user);
  const [busy, setBusy] = useState(false);
  const initials = (user?.name ?? user?.email ?? '؟').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return <><PageHead title="الحساب" /><section className="cfg-section"><div className="cfg-card"><div className="cfg-row"><span className="account__initials">{initials}</span><div className="cfg-row__text"><div className="cfg-row__title">{user?.name}</div><div className="cfg-row__sub">{user?.email}</div></div><button type="button" className="cfg-btn cfg-btn--secondary" disabled={busy} onClick={async () => { setBusy(true); await configApi.logout().catch(() => {}); location.reload(); }}>{busy ? 'جارٍ تسجيل الخروج…' : 'تسجيل الخروج'}</button></div></div></section></>;
}
