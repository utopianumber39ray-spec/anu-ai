import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Toolkit } from '@shared/types';
import { configApi } from '../../lib/configApi';
import { useConfigUI, type AppSection } from '../../configStore';
import { useStore } from '../../store';
import { useMobileLayout } from '../../lib/mobileLayout';
import { Icon } from '../Icon';
import { ToolkitLogo } from '../ToolkitLogo';
import { Glyph, type GlyphName } from './glyphs';

type SectionId = Exclude<AppSection, 'menu'>;
const SECTIONS: { id: SectionId; label: string; description: string; glyph: GlyphName }[] = [
  { id: 'general', label: 'الواجهة', description: 'المظهر وحجم النص وطريقة العرض', glyph: 'gear' },
  { id: 'apps', label: 'التطبيقات المرتبطة', description: 'ربط خدماتك وإدارتها من مكان واحد', glyph: 'spark' },
  { id: 'account', label: 'الحساب', description: 'ملفك الشخصي والجلسة الحالية', glyph: 'user' },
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
          <header className="app-settings__simple-header">
            <div className="app-settings__simple-heading">
              <span className="app-settings__eyebrow">مساحة العمل</span>
              <h1>الإعدادات</h1>
              <p>اضبط الواجهة، التطبيقات المرتبطة، وحسابك من مكان واحد.</p>
            </div>
            <button type="button" className="app-settings__back" onClick={close} aria-label="العودة إلى البوتات" title="العودة إلى البوتات"><Glyph name="arrow_right" size={18} /></button>
          </header>
          <nav className="app-settings__simple-list" aria-label="أقسام الإعدادات">
            {SECTIONS.map((item) => <button key={item.id} type="button" className="app-settings__simple-item" aria-label={item.label} onClick={() => open(item.id)}>
              <span className="app-settings__item-glyph" aria-hidden="true"><Glyph name={item.glyph} size={19} /></span>
              <span className="app-settings__item-copy" aria-hidden="true"><b>{item.label}</b><small>{item.description}</small></span>
              <Icon name="chev_right" size={16} opacity={0.5} />
            </button>)}
          </nav>
          <footer className="app-settings__footer"><span>ANU</span><span>مساعدك الشخصي · إصدار 1.0</span></footer>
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
const THEMES: { value: 'system' | 'light' | 'dark'; label: string }[] = [
  { value: 'system', label: 'النظام' },
  { value: 'light', label: 'فاتح' },
  { value: 'dark', label: 'داكن' },
];
function ThemePreview({ variant }: { variant: 'system' | 'light' | 'dark' }) {
  return <span className={`theme-preview is-${variant}`} aria-hidden="true">
    <span className="theme-preview__top"><i /><i /><i /></span>
    <span className="theme-preview__body"><i /><i /><i /></span>
  </span>;
}
function GeneralSection() {
  const theme = useConfigUI((s) => s.theme);
  const setTheme = useConfigUI((s) => s.setTheme);
  return <>
    <PageHead title="الواجهة" sub="اختر المظهر الذي يناسبك؛ يُطبَّق فوراً على كل الشاشات." />
    <section className="cfg-section">
      <div className="cfg-section__label">المظهر</div>
      <div className="theme-picker" role="radiogroup" aria-label="المظهر">
        {THEMES.map((option) => <button key={option.value} type="button" role="radio" aria-checked={theme === option.value} aria-label={option.label} className={`theme-option${theme === option.value ? ' is-active' : ''}`} onClick={() => setTheme(option.value)}>
          <ThemePreview variant={option.value} />
          <span className="theme-option__label" aria-hidden="true">{option.label}</span>
          <span className="theme-option__check" aria-hidden="true"><Glyph name="check_circle" size={16} /></span>
        </button>)}
      </div>
    </section>
  </>;
}
function AppsSection() {
  const version = useStore((s) => s.connectionsVersion);
  const [apps, setApps] = useState<Toolkit[] | null>(null);
  useEffect(() => { configApi.connectedApps().then((r) => setApps(r.connectedApps ?? [])).catch(() => setApps([])); }, [version]);
  const openApps = () => { useConfigUI.getState().closeAppSettings(); useStore.getState().setModal('apps'); };
  return <>
    <PageHead title="التطبيقات المرتبطة" sub="اسمح لوكلائك بالعمل مع خدماتك المفضلة." />
    <section className="cfg-section">
      <div className="cfg-card">
        <div className="cfg-row"><div className="cfg-row__text"><div className="cfg-row__title">{apps === null ? 'جارٍ التحقق…' : apps.length ? `${apps.length} تطبيقات مرتبطة` : 'لا توجد تطبيقات مرتبطة'}</div><div className="cfg-row__sub">راجع الصلاحيات وأضف خدمات جديدة.</div></div><button type="button" className="cfg-btn cfg-btn--primary" onClick={openApps}>{apps?.length ? 'إدارة' : 'ربط'}</button></div>
        {apps?.map((a) => <div key={a.slug} className="cfg-row"><ToolkitLogo name={a.name} logo={a.logo} size={28} radius={7} /><div className="cfg-row__text"><div className="cfg-row__title">{a.name}</div>{a.description && <div className="cfg-row__sub">{a.description}</div>}</div><span className="cfg-chip">مرتبط</span></div>)}
        {apps?.length === 0 && <div className="app-settings__empty"><Glyph name="spark" size={26} /><span>لم تربط أي تطبيق بعد.</span><small>ابدأ بربط خدمة لتتمكن من إدارة مهامك من المحادثة.</small></div>}
      </div>
    </section>
  </>;
}
function AccountSection() {
  const user = useStore((s) => s.user);
  const [busy, setBusy] = useState(false);
  const initials = (user?.name ?? user?.email ?? '؟').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return <>
    <PageHead title="الحساب" sub="هويتك وجلستك الحالية في ANU." />
    <section className="cfg-section"><div className="cfg-card"><div className="cfg-row app-settings__account-row"><span className="account__initials">{initials}</span><div className="cfg-row__text"><div className="cfg-row__title">{user?.name}</div><div className="cfg-row__sub">{user?.email}</div></div></div></div><div className="app-settings__logout-row"><button type="button" className="cfg-btn cfg-btn--secondary app-settings__logout" disabled={busy} onClick={async () => { setBusy(true); await configApi.logout().catch(() => {}); location.reload(); }}>{busy ? 'جارٍ تسجيل الخروج…' : 'تسجيل الخروج'}</button></div></section>
  </>;
}
