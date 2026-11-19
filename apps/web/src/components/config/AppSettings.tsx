import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Toolkit } from '@shared/types';
import { BotAvatarFor } from '../../avatar/BotAvatar';
import { configApi, type ComputerDetails } from '../../lib/configApi';
import { useConfigUI, type AppSection } from '../../configStore';
import { useStore } from '../../store';
import { useMobileLayout } from '../../lib/mobileLayout';
import { computerStatusText } from '../DetailsPanel';
import { Icon } from '../Icon';
import { ToolkitLogo } from '../ToolkitLogo';
import { Glyph } from './glyphs';
import { ConfirmButton } from './ui';

const SECTIONS: { id: AppSection; label: string }[] = [
  { id: 'general', label: 'الواجهة' }, { id: 'computer', label: 'الحاسوب' }, { id: 'permissions', label: 'الأذونات' },
  { id: 'apps', label: 'التطبيقات المرتبطة' }, { id: 'account', label: 'الحساب' },
];
export function AppSettings() {
  const section = useConfigUI((s) => s.appSettings);
  const close = useConfigUI((s) => s.closeAppSettings);
  const open = useConfigUI((s) => s.openAppSettings);
  const mobile = useMobileLayout();
  const menu = mobile && section === 'menu';
  const rootRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!section) return;
    if (!openerRef.current) openerRef.current = document.activeElement as HTMLElement | null;
    rootRef.current?.querySelector<HTMLElement>('.app-settings__section-back, .app-settings__back, .cfg-nav__item.is-active')?.focus();
    const k = (e: KeyboardEvent) => {
      if (document.querySelector('.modal-root')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (mobile && useConfigUI.getState().appSettings !== 'menu') open('menu'); else close();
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
    <div ref={rootRef} className={`app-settings${mobile ? ' is-mobile' : ''}${menu ? ' is-menu' : ''}`} role="dialog" aria-modal="true" aria-label="الإعدادات">
      {(!mobile || menu) && <aside className="app-settings__nav">
        <button type="button" className="app-settings__back" onClick={close} aria-label="العودة إلى البوتات" title="العودة إلى البوتات"><Glyph name="arrow_right" size={18} /></button>
        <div className="app-settings__heading">الإعدادات</div>
        {SECTIONS.map((s) => <button key={s.id} type="button" className={`cfg-nav__item${section === s.id ? ' is-active' : ''}`} onClick={() => open(s.id)} aria-current={section === s.id || undefined}>{s.label}{mobile && <Icon name="chev_right" size={14} opacity={0.56} />}</button>)}
      </aside>}
      {!menu && section !== 'menu' && <div className="app-settings__main">
        {mobile && <button type="button" className="app-settings__back app-settings__section-back" onClick={() => open('menu')} aria-label="العودة إلى الإعدادات" title="العودة إلى الإعدادات"><Glyph name="arrow_right" size={18} /></button>}
        <div className="app-settings__page" key={section}>{section === 'general' && <GeneralSection />}{section === 'computer' && <ComputerSection />}{section === 'permissions' && <PermissionsSection />}{section === 'apps' && <AppsSection />}{section === 'account' && <AccountSection />}</div>
      </div>}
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
const screenLabel = (id: string) => (id === 'default' ? 'الشاشة الرئيسية' : `الشاشة ${Number(id.replace('screen-', '')) - 98 || id}`);
function ComputerSection() {
  const computer = useStore((s) => s.computer);
  const bots = useStore((s) => s.bots);
  const [details, setDetails] = useState<ComputerDetails | null>(null);
  const [busy, setBusy] = useState<'wake' | 'sleep' | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const load = useCallback(() => { configApi.computerDetails().then(setDetails).catch(() => {}); }, []);
  useEffect(() => { load(); }, [load, computer?.status, computer?.screens.length]);
  const status = computer?.status ?? details?.computer.status;
  const running = status === 'running';
  const transitioning = status === 'starting' || status === 'resuming' || status === 'creating' || status === 'suspending';
  const act = async (kind: 'wake' | 'sleep') => { setBusy(kind); setNote(null); try { kind === 'wake' ? await configApi.wake() : await configApi.sleep(); } catch (e) { setNote((e as Error).message); } finally { setBusy(null); } };
  const byId = new Map(bots.map((b) => [b.id, b]));
  return <>
    <PageHead title="الحاسوب" />
    <section className="cfg-section"><div className="cfg-card"><div className="cfg-row"><span className={`computer-status-dot is-${running ? 'on' : transitioning ? 'busy' : 'off'}`} aria-hidden /><div className="cfg-row__text"><div className="cfg-row__title">{computerStatusText(computer ?? null)}</div></div>
      {status === 'absent' ? <span className="cfg-chip">غير مهيأ</span> : running || status === 'suspending' ? <button type="button" className="cfg-btn cfg-btn--secondary" disabled={!running || !!busy} onClick={() => act('sleep')}>{busy === 'sleep' || status === 'suspending' ? 'جارٍ…' : 'إسبات'}</button> : <button type="button" className="cfg-btn cfg-btn--primary" disabled={transitioning || !!busy} onClick={() => act('wake')}>{busy === 'wake' || transitioning ? 'جارٍ…' : 'إيقاظ'}</button>}
    </div>{computer?.error && status === 'error' && <div className="cfg-error cfg-error--inset">{computer.error}</div>}{note && <div className="cfg-error cfg-error--inset">{note}</div>}</div></section>
    {details && details.screens.length > 0 && <section className="cfg-section"><div className="cfg-section__label">الشاشات المستخدمة</div><div className="cfg-card">
      {details.screens.map((s) => {
        const bot = byId.get(s.botId);
        return <div key={s.botId} className="cfg-row">{bot ? <BotAvatarFor bot={bot} size={28} /> : <span className="cfg-row__ph" />}<div className="cfg-row__text"><div className="cfg-row__title">{bot?.name ?? 'بوت محذوف'}</div><div className="cfg-row__sub">{screenLabel(s.screenId)}</div></div><ConfirmButton className="cfg-btn cfg-btn--secondary" confirmLabel="إعادة ضبط الشاشة" disabled={!running} onConfirm={async () => { try { await configApi.resetScreen(s.botId); setNote(null); load(); } catch (e) { setNote((e as Error).message); } }}>إعادة ضبط</ConfirmButton></div>;
      })}
    </div></section>}
  </>;
}
function humanizeTool(slug: string): { app: string; action: string } {
  const parts = slug.split(/[_:]/).filter(Boolean);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  return parts.length < 2 ? { app: cap(slug), action: '' } : { app: cap(parts[0]), action: cap(parts.slice(1).join(' ')) };
}
function PermissionsSection() {
  const [policies, setPolicies] = useState<{ tool: string; mode: string }[] | null>(null);
  const load = useCallback(() => { configApi.policies().then((r) => setPolicies(r.policies)).catch(() => setPolicies([])); }, []);
  useEffect(() => { load(); }, [load]);
  return <><PageHead title="الأذونات" /><section className="cfg-section"><div className="cfg-card">
    {policies === null ? <div className="cfg-empty cfg-empty--flat">جارٍ التحميل…</div> : policies.length === 0 ? <div className="cfg-empty cfg-empty--flat">لا توجد أذونات محفوظة.</div> : policies.map((p) => {
      const h = humanizeTool(p.tool);
      return <div key={p.tool} className="cfg-row"><div className="cfg-row__text"><div className="cfg-row__title">{h.app}{h.action ? ` · ${h.action}` : ''}</div><div className="cfg-row__sub">{p.mode === 'always_allow' ? 'مسموح دائماً' : p.mode === 'blocked' ? 'غير مسموح أبداً' : 'يسأل أولاً'} · <code className="cfg-code">{p.tool}</code></div></div><button type="button" className="cfg-btn cfg-btn--secondary" onClick={() => configApi.deletePolicy(p.tool).then(load).catch(() => {})}>السؤال مجدداً</button></div>;
    })}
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
