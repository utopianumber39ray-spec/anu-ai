import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Toolkit } from '@shared/types';
import { BotAvatarFor } from '../../avatar/BotAvatar';
import { configApi, type ComputerDetails } from '../../lib/configApi';
import { relativeShort } from '../../lib/time';
import { useConfigUI, type AppSection, type Theme } from '../../configStore';
import { useStore } from '../../store';
import { useMobileLayout } from '../../lib/mobileLayout';
import { computerStatusText } from '../DetailsPanel';
import { Icon } from '../Icon';
import { ToolkitLogo } from '../ToolkitLogo';
import { Glyph } from './glyphs';
import { ConfirmButton, Switch } from './ui';

const SECTIONS: { id: AppSection; label: string }[] = [
  { id: 'general', label: 'عام' }, { id: 'computer', label: 'الحاسوب' }, { id: 'permissions', label: 'الأذونات' },
  { id: 'apps', label: 'التطبيقات المرتبطة' }, { id: 'account', label: 'الحساب' },
];
export function AppSettings() {
  const section = useConfigUI((s) => s.appSettings);
  const close = useConfigUI((s) => s.closeAppSettings);
  const open = useConfigUI((s) => s.openAppSettings);
  const mobile = useMobileLayout();
  const menu = mobile && section === 'menu';
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('.modal-root')) return;
      e.preventDefault();
      if (mobile && useConfigUI.getState().appSettings !== 'menu') open('menu'); else close();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [close, open, mobile]);
  if (!section) return null;
  return createPortal(
    <div className={`app-settings${mobile ? ' is-mobile' : ''}${menu ? ' is-menu' : ''}`} role="dialog" aria-modal="true" aria-label="الإعدادات">
      {(!mobile || menu) && <aside className="app-settings__nav">
        <button type="button" className="app-settings__back" onClick={close}><Glyph name="arrow_left" size={14} /> العودة إلى البوتات</button>
        <div className="app-settings__heading">الإعدادات</div>
        {SECTIONS.map((s) => <button key={s.id} type="button" className={`cfg-nav__item${section === s.id ? ' is-active' : ''}`} onClick={() => open(s.id)} aria-current={section === s.id || undefined}>{s.label}{mobile && <Icon name="chev_right" size={14} opacity={0.56} />}</button>)}
        {mobile && <button type="button" className="app-settings__close icon-btn" onClick={close} aria-label="إغلاق الإعدادات" title="إغلاق (Esc)"><Icon name="close" opacity={0.8} /></button>}
      </aside>}
      {!menu && section !== 'menu' && <div className="app-settings__main">
        {mobile && <button type="button" className="app-settings__back app-settings__section-back" onClick={() => open('menu')}><Glyph name="arrow_left" size={14} /> الإعدادات</button>}
        <button type="button" className="app-settings__close icon-btn" onClick={close} aria-label="إغلاق الإعدادات" title="إغلاق (Esc)"><Icon name="close" opacity={0.8} /></button>
        <div className="app-settings__page">{section === 'general' && <GeneralSection />}{section === 'computer' && <ComputerSection />}{section === 'permissions' && <PermissionsSection />}{section === 'apps' && <AppsSection />}{section === 'account' && <AccountSection />}</div>
      </div>}
    </div>, document.body,
  );
}
function PageHead({ title, sub }: { title: string; sub?: string }) {
  return <div className="app-settings__head"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>;
}
function ThemeTile({ value, label, current, onPick }: { value: Theme; label: string; current: Theme; onPick: (t: Theme) => void }) {
  return <button type="button" role="radio" aria-checked={current === value} className={`theme-tile${current === value ? ' is-active' : ''}`} onClick={() => onPick(value)}><span className={`theme-tile__art is-${value}`} aria-hidden><span className="theme-tile__side" /><span className="theme-tile__pane"><i /><i /><b /></span></span><span className="theme-tile__label">{label}</span></button>;
}
function GeneralSection() {
  const theme = useConfigUI((s) => s.theme);
  const setTheme = useConfigUI((s) => s.setTheme);
  const bubbleEnabled = useConfigUI((s) => s.bubbleEnabled);
  const setBubbleEnabled = useConfigUI((s) => s.setBubbleEnabled);
  return <><PageHead title="عام" /><section className="cfg-section"><div className="cfg-section__label">المظهر</div><div className="theme-tiles" role="radiogroup" aria-label="المظهر"><ThemeTile value="system" label="النظام" current={theme} onPick={setTheme} /><ThemeTile value="light" label="فاتح" current={theme} onPick={setTheme} /><ThemeTile value="dark" label="داكن" current={theme} onPick={setTheme} /></div><div className="cfg-field__hint">خيار النظام يتبع إعداد المظهر الفاتح أو الداكن في جهازك.</div></section><section className="cfg-section"><div className="cfg-section__label">الوصول السريع</div><div className="cfg-card"><div className="cfg-row"><div className="cfg-row__text"><div className="cfg-row__title">فقاعة الوكيل</div><div className="cfg-row__sub">تظهر على الهاتف بعد الرجوع إلى قائمة البوتات، وتفتح المحادثة أو تسجل رسالة صوتية.</div></div><Switch on={bubbleEnabled} onChange={setBubbleEnabled} label="تفعيل فقاعة الوكيل" /></div></div><div className="cfg-field__hint">هذه فقاعة داخل صفحة الويب. الظهور فوق تطبيقات الهاتف الأخرى يتطلب تطبيقاً أصلياً وإذن النظام.</div></section></>;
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
    <PageHead title="الحاسوب" sub="تتشارك بوتاتك حاسوباً سحابياً واحداً، ويعمل كل بوت على شاشته الخاصة." />
    <section className="cfg-section"><div className="cfg-card"><div className="cfg-row"><span className={`computer-status-dot is-${running ? 'on' : transitioning ? 'busy' : 'off'}`} aria-hidden /><div className="cfg-row__text"><div className="cfg-row__title">حاسوب البوتات · {computerStatusText(computer ?? null)}</div><div className="cfg-row__sub">{details ? `ينام بعد ${details.hibernation.idleMinutes} دقيقة من عدم النشاط عندما لا يشاهده أحد، ويعمل تلقائياً عندما تكون لدى أحد البوتات مهمة.` : 'جارٍ التحقق…'}</div></div>
      {running || status === 'suspending' ? <button type="button" className="cfg-btn cfg-btn--secondary" disabled={!running || !!busy} onClick={() => act('sleep')}>{busy === 'sleep' || status === 'suspending' ? 'جارٍ النوم…' : 'إسبات'}</button> : <button type="button" className="cfg-btn cfg-btn--primary" disabled={transitioning || !!busy} onClick={() => act('wake')}>{busy === 'wake' || transitioning ? 'جارٍ الإيقاظ…' : 'إيقاظ'}</button>}
    </div>{computer?.error && status === 'error' && <div className="cfg-error cfg-error--inset">{computer.error}</div>}{note && <div className="cfg-error cfg-error--inset">{note}</div>}</div></section>
    <section className="cfg-section"><div className="cfg-section__label">الشاشات المستخدمة</div><div className="cfg-card">
      {!details ? <div className="cfg-empty cfg-empty--flat">جارٍ التحميل…</div> : details.screens.length === 0 ? <div className="cfg-empty cfg-empty--flat">لم يستخدم أي بوت الحاسوب بعد.</div> : details.screens.map((s) => {
        const bot = byId.get(s.botId);
        return <div key={s.botId} className="cfg-row">{bot ? <BotAvatarFor bot={bot} size={28} /> : <span className="cfg-row__ph" />}<div className="cfg-row__text"><div className="cfg-row__title">{bot?.name ?? 'بوت محذوف'}</div><div className="cfg-row__sub">{screenLabel(s.screenId)} · آخر استخدام {relativeShort(s.lastUsedAt)}</div></div><ConfirmButton className="cfg-btn cfg-btn--secondary" confirmLabel="إعادة ضبط الشاشة" disabled={!running} title={running ? 'يغلق كل النوافذ المفتوحة على هذه الشاشة' : 'أيقظ الحاسوب أولاً'} onConfirm={async () => { try { await configApi.resetScreen(s.botId); setNote(null); load(); } catch (e) { setNote((e as Error).message); } }}>إعادة ضبط</ConfirmButton></div>;
      })}
    </div><div className="cfg-field__hint">تغلق إعادة الضبط كل النوافذ على شاشة البوت لتبدأ نظيفة في المرة التالية. يمكن لأربعة بوتات استخدام شاشات مستقلة في الوقت نفسه.</div></section>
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
  return <><PageHead title="الأذونات" sub="الإجراءات التي يمكن للبوتات تنفيذها دون سؤالك أولاً. احذف أي إذن ليعود إلى طلب موافقتك." /><section className="cfg-section"><div className="cfg-card">
    {policies === null ? <div className="cfg-empty cfg-empty--flat">جارٍ التحميل…</div> : policies.length === 0 ? <div className="cfg-empty cfg-empty--flat">لا يوجد شيء هنا بعد. عندما تختار «السماح دائماً» في طلب موافقة، سيظهر هنا.</div> : policies.map((p) => {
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
  return <><PageHead title="التطبيقات المرتبطة" sub="تطبيقات يمكن للبوتات استخدامها لصالحك، مثل البريد والتقويم والمستندات." /><section className="cfg-section"><div className="cfg-card"><div className="cfg-row"><div className="cfg-row__text"><div className="cfg-row__title">{apps === null ? 'جارٍ التحقق…' : apps.length ? `${apps.length} تطبيقات مرتبطة` : 'لا توجد تطبيقات مرتبطة بعد'}</div><div className="cfg-row__sub">تسأل البوتات قبل تنفيذ أي إجراء يغير البيانات في أحد التطبيقات.</div></div><button type="button" className="cfg-btn cfg-btn--primary" onClick={openApps}>{apps?.length ? 'إدارة التطبيقات' : 'ربط التطبيقات'}</button></div>
    {apps?.map((a) => <div key={a.slug} className="cfg-row"><ToolkitLogo name={a.name} logo={a.logo} size={28} radius={7} /><div className="cfg-row__text"><div className="cfg-row__title">{a.name}</div>{a.description && <div className="cfg-row__sub">{a.description}</div>}</div><span className="cfg-chip">مرتبط</span></div>)}
  </div></section></>;
}
function AccountSection() {
  const user = useStore((s) => s.user);
  const [busy, setBusy] = useState(false);
  const initials = (user?.name ?? user?.email ?? '؟').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return <><PageHead title="الحساب" /><section className="cfg-section"><div className="cfg-card"><div className="cfg-row"><span className="account__initials">{initials}</span><div className="cfg-row__text"><div className="cfg-row__title">{user?.name}</div><div className="cfg-row__sub">{user?.email}</div></div><button type="button" className="cfg-btn cfg-btn--secondary" disabled={busy} onClick={async () => { setBusy(true); await configApi.logout().catch(() => {}); location.reload(); }}>{busy ? 'جارٍ تسجيل الخروج…' : 'تسجيل الخروج'}</button></div></div></section></>;
}
