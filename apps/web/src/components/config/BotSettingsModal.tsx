import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AvatarColor, AvatarShape, Bot, Memory, Routine, Skill } from '@shared/types';
import { BotAvatar, BotAvatarFor, PICKER_SHAPES, SHAPE_LABELS } from '../../avatar/BotAvatar';
import { COLOR_LABELS, COLOR_ORDER, botVars, palette } from '../../lib/colors';
import { configApi, type BotSettingsBundle } from '../../lib/configApi';
import { useConfigUI, useVersion, type BotSettingsTab } from '../../configStore';
import { useStore } from '../../store';
import { Icon } from '../Icon';
import { Modal } from '../modals/Modal';
import { Glyph } from './glyphs';
import { ConfirmButton, Field, Segmented, Switch, nextRunLabel, shortDate } from './ui';

const EFFORTS: { value: Bot['effort']; label: string }[] = [{ value: 'low', label: 'منخفض' }, { value: 'medium', label: 'متوسط' }, { value: 'high', label: 'مرتفع' }, { value: 'xhigh', label: 'أقصى' }];
const EFFORT_HINT: Record<Bot['effort'], string> = {
  low: 'أسرع الردود، ومناسب للاستعلامات السريعة والدردشة.', medium: 'توازن جيد لمعظم الأعمال.',
  high: 'يفكر مدة أطول قبل التنفيذ، ويناسب الأعمال المعقدة متعددة الخطوات.', xhigh: 'أطول مدة تفكير وأبطأ استجابة، لأصعب المشكلات.',
};
export function BotSettingsModal() {
  const target = useConfigUI((s) => s.botSettings);
  const close = useConfigUI((s) => s.closeBotSettings);
  const setTab = (tab: BotSettingsTab) => target && useConfigUI.setState({ botSettings: { ...target, tab } });
  const bot = useStore((s) => s.bots.find((b) => b.id === target?.botId));
  const routines = useStore((s) => (target ? s.routines[target.botId] : undefined));
  const memVersion = useVersion(`memories:${target?.botId ?? ''}`);
  const [data, setData] = useState<BotSettingsBundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const onClose = useCallback(() => close(), [close]);
  const reload = useCallback(() => {
    if (!target) return;
    configApi.settings(target.botId).then((d) => { setData(d); setLoadError(null); }).catch((e) => setLoadError(e.message));
  }, [target?.botId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { reload(); }, [reload, memVersion]);
  useEffect(() => { if (target) useStore.getState().loadRoutines(target.botId).catch(() => {}); }, [target?.botId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (target && !bot && useStore.getState().bots.length) close(); }, [bot, target, close]);
  if (!target || !bot) return null;
  const tabs: { id: BotSettingsTab; label: string; count?: number }[] = [
    { id: 'general', label: 'عام' }, { id: 'skills', label: 'المهارات', count: data?.skills.length },
    { id: 'memories', label: 'الذكريات', count: data?.memories.length }, { id: 'routines', label: 'المهام المجدولة', count: (routines ?? data?.routines)?.length },
  ];
  return <Modal onClose={onClose} className="bot-settings" label={`إعدادات ${bot.name}`}>
    <div className="modal__header"><div className="bot-settings__title"><BotAvatarFor bot={bot} size={24} /><span className="modal__title">{bot.name}</span></div><button type="button" className="modal__close" onClick={onClose} aria-label="إغلاق"><Icon name="close" size={14} opacity={0.68} /></button></div>
    <div className="bot-settings__body" style={botVars(bot.avatarColor)}>
      <nav className="cfg-nav" aria-label="أقسام إعدادات البوت">{tabs.map((t) => <button key={t.id} type="button" className={`cfg-nav__item${target.tab === t.id ? ' is-active' : ''}`} onClick={() => setTab(t.id)} aria-current={target.tab === t.id || undefined}><span>{t.label}</span>{t.count ? <span className="cfg-nav__count">{t.count}</span> : null}</button>)}</nav>
      <div className="cfg-content">{loadError && <div className="cfg-error">تعذر تحميل الإعدادات: {loadError}</div>}{target.tab === 'general' && <GeneralTab bot={bot} onClose={onClose} />}{target.tab === 'skills' && <SkillsTab bot={bot} skills={data?.skills} onChange={reload} />}{target.tab === 'memories' && <MemoriesTab bot={bot} data={data} onChange={reload} />}{target.tab === 'routines' && <RoutinesTab bot={bot} routines={routines ?? data?.routines} />}</div>
    </div>
  </Modal>;
}

type Draft = Pick<Bot, 'name' | 'label' | 'description' | 'instructions' | 'avatarShape' | 'avatarColor' | 'effort' | 'mode'>;
const draftOf = (b: Bot): Draft => ({ name: b.name, label: b.label, description: b.description, instructions: b.instructions, avatarShape: b.avatarShape, avatarColor: b.avatarColor, effort: b.effort, mode: b.mode });
function GeneralTab({ bot, onClose }: { bot: Bot; onClose: () => void }) {
  const [draft, setDraft] = useState<Draft>(() => draftOf(bot));
  const [picker, setPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);
  useEffect(() => { setDraft(draftOf(bot)); }, [bot.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const base = draftOf(bot);
  const changed = (Object.keys(draft) as (keyof Draft)[]).filter((k) => draft[k] !== base[k]);
  const dirty = changed.length > 0;
  const nameOk = draft.name.trim().length > 0;
  const put = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const flash = (text: string, tone: 'ok' | 'error' = 'ok') => { setNote({ text, tone }); setTimeout(() => setNote(null), 2400); };
  const save = async () => {
    if (!dirty || !nameOk) return;
    setSaving(true);
    try {
      const patch: Partial<Draft> = {};
      for (const k of changed) (patch as Record<string, unknown>)[k] = k === 'name' ? draft.name.trim() : draft[k];
      const { bot: next } = await configApi.updateBot(bot.id, patch);
      useStore.setState((s) => ({ bots: s.bots.map((b) => (b.id === next.id ? next : b)) })); flash('تم الحفظ');
    } catch (e) { flash((e as Error).message, 'error'); } finally { setSaving(false); }
  };
  return <div className="cfg-page">
    <section className="cfg-section"><div className="cfg-look"><BotAvatar shape={draft.avatarShape} color={draft.avatarColor} size={72} /><div className="cfg-look__text"><div className="cfg-look__name">{draft.name || 'بوت جديد'}</div><button type="button" className="cfg-btn cfg-btn--secondary" onClick={() => setPicker(!picker)} aria-expanded={picker}>{picker ? 'تم' : 'تغيير المظهر'}</button></div></div>{picker && <LookPicker shape={draft.avatarShape} color={draft.avatarColor} onShape={(s) => put('avatarShape', s)} onColor={(c) => put('avatarColor', c)} />}</section>
    <section className="cfg-section cfg-grid">
      <Field label="الاسم" htmlFor="cfg-name"><input id="cfg-name" className="text-input" value={draft.name} maxLength={60} onChange={(e) => put('name', e.target.value)} aria-invalid={!nameOk} dir="auto" /></Field>
      <Field label="الوصف المختصر" htmlFor="cfg-label" hint="يظهر بجانب الاسم، مثل «البحث» أو «البريد»."><input id="cfg-label" className="text-input" value={draft.label} maxLength={60} placeholder="أضف وصفاً مختصراً" onChange={(e) => put('label', e.target.value)} dir="auto" /></Field>
    </section>
    <section className="cfg-section">
      <Field label="نبذة" htmlFor="cfg-about"><textarea id="cfg-about" className="text-input cfg-textarea" rows={2} value={draft.description} maxLength={500} placeholder="ما الغرض من هذا البوت؟" onChange={(e) => put('description', e.target.value)} dir="auto" /></Field>
      <Field label="التعليمات" htmlFor="cfg-instructions" hint={`إرشادات دائمة يتبعها ${draft.name || 'هذا البوت'}، مثل الأسلوب والأولويات وما يجب تجنبه. كما يتعلم من المحادثة والمهارات والذكريات.`}><textarea id="cfg-instructions" className="text-input cfg-textarea cfg-textarea--tall" rows={7} value={draft.instructions} maxLength={8000} placeholder="مثال: اجعل التحديثات في ثلاث نقاط. لا ترسل بريداً لأي شخص خارج الفريق دون سؤالي." onChange={(e) => put('instructions', e.target.value)} dir="auto" /></Field>
      <Field label="جهد التفكير" hint={EFFORT_HINT[draft.effort]}><Segmented label="جهد التفكير" value={draft.effort} options={EFFORTS} onChange={(v) => put('effort', v)} /></Field>
      <Field label="نوع الاستخدام"><Segmented label="نوع البوت" value={draft.mode} options={[{ value: 'personal', label: 'مساعد شخصي' }, { value: 'teammate', label: 'زميل في الفريق' }]} onChange={(v) => put('mode', v)} /></Field>
    </section>
    <div className={`cfg-savebar${dirty ? ' is-dirty' : ''}`}><span className={`cfg-savebar__note${note?.tone === 'error' ? ' is-error' : ''}`} role="status">{note?.text ?? (dirty ? 'تغييرات غير محفوظة' : '')}</span><button type="button" className="cfg-btn cfg-btn--secondary" disabled={!dirty || saving} onClick={() => setDraft(draftOf(bot))}>تجاهل</button><button type="button" className="cfg-btn cfg-btn--primary" disabled={!dirty || saving || !nameOk} onClick={save}>{saving ? 'جارٍ الحفظ…' : 'حفظ التغييرات'}</button></div>
    <section className="cfg-section"><div className="cfg-section__label">المحادثة</div><div className="cfg-card"><div className="cfg-row"><div className="cfg-row__text"><div className="cfg-row__title">محادثة جديدة</div><div className="cfg-row__sub">يمسح سجل المحادثة الحالي، وتبقى الذكريات والمهارات والمهام المجدولة.</div></div><ConfirmButton className="cfg-btn cfg-btn--secondary" confirmLabel="بدء محادثة جديدة" onConfirm={async () => { await configApi.fresh(bot.id); flash('بدأت محادثة جديدة'); }}>بدء محادثة</ConfirmButton></div>
      {!bot.isPrimary && <div className="cfg-row"><div className="cfg-row__text"><div className="cfg-row__title">جعله البوت الرئيسي</div><div className="cfg-row__sub">بوتك الأساسي الذي يبدأ بالتواصل وينسق عمل البوتات الأخرى.</div></div><button type="button" className="cfg-btn cfg-btn--secondary" onClick={() => configApi.makePrimary(bot.id).then(() => flash(`${bot.name} هو الآن بوتك الرئيسي`)).catch((e) => flash(e.message, 'error'))}>جعله رئيسياً</button></div>}
    </div></section>
    <section className="cfg-section"><div className="cfg-section__label">منطقة الخطر</div><div className="cfg-card"><div className="cfg-row"><div className="cfg-row__text"><div className="cfg-row__title">حذف {bot.name}</div><div className="cfg-row__sub">{bot.isPrimary ? 'اجعل بوتاً آخر رئيسياً أولاً.' : 'يحذف محادثاته وذكرياته ومهاراته ومهامه المجدولة نهائياً.'}</div></div><ConfirmButton disabled={bot.isPrimary} confirmLabel={`حذف ${bot.name}`} onConfirm={async () => {
      try { await configApi.deleteBot(bot.id); onClose(); const st = useStore.getState(); st.set({ bots: st.bots.filter((b) => b.id !== bot.id) }); st.loadBots().catch(() => {}); } catch (e) { flash((e as Error).message, 'error'); }
    }}>حذف…</ConfirmButton></div></div></section>
  </div>;
}

const SHAPE_ROWS = [PICKER_SHAPES.slice(0, 5), PICKER_SHAPES.slice(5)];
function LookPicker({ shape, color, onShape, onColor }: { shape: AvatarShape; color: AvatarColor; onShape: (s: AvatarShape) => void; onColor: (c: AvatarColor) => void }) {
  return <div className="cfg-picker"><div className="shape-grid" role="radiogroup" aria-label="شكل الشخصية">{SHAPE_ROWS.map((row, i) => <div key={i} className="shape-grid__row">{row.map((s) => <button key={s} type="button" role="radio" aria-checked={shape === s} aria-label={SHAPE_LABELS[s]} className="shape-cell" onClick={() => onShape(s)}><BotAvatar shape={s} color={color} size={34} ring={shape === s} /></button>)}</div>)}</div><div className="swatches" role="radiogroup" aria-label="لون الشخصية"><div className="swatches__row">{COLOR_ORDER.map((c) => <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={COLOR_LABELS[c]} className="swatch-cell" onClick={() => onColor(c)}><span className={`swatch${color === c ? ' is-selected' : ''}`} style={{ background: palette(c).fill }} /></button>)}</div></div></div>;
}
function SkillsTab({ bot, skills, onChange }: { bot: Bot; skills: Skill[] | undefined; onChange: () => void }) {
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  return <div className="cfg-page"><div className="cfg-page__head"><div><div className="cfg-page__title">المهارات</div><div className="cfg-page__sub">خطوات عمل يتبعها {bot.name} لوظائف محددة. اطلبها باسمها داخل المحادثة.</div></div>{editing !== 'new' && <button type="button" className="cfg-btn cfg-btn--primary" onClick={() => setEditing('new')}><Icon name="plus" size={12} /> مهارة جديدة</button>}</div>
    {editing === 'new' && <SkillEditor botId={bot.id} onDone={() => { setEditing(null); onChange(); }} />}
    {!skills ? <div className="cfg-empty">جارٍ التحميل…</div> : skills.length === 0 && editing !== 'new' ? <div className="cfg-empty">لا توجد مهارات بعد. اكتب طريقة العمل التي تفضلها، مثل «التحضير لمكالمة مبيعات»، وسيتبعها {bot.name} في كل مرة.</div> : <div className="cfg-list">{skills.map((s) => editing === s.id ? <SkillEditor key={s.id} botId={bot.id} skill={s} onDone={() => { setEditing(null); onChange(); }} /> : <div key={s.id} className="cfg-item"><span className="cfg-item__icon"><Glyph name="spark" size={14} /></span><div className="cfg-item__text"><div className="cfg-item__title">{s.name}</div><div className="cfg-item__sub">{s.description || s.body.split('\n')[0]}</div></div><div className="cfg-item__actions"><button type="button" className="cfg-icon-btn" onClick={() => setEditing(s.id)} aria-label={`تعديل ${s.name}`} title="تعديل"><Icon name="edit" size={14} /></button><ConfirmButton className="cfg-icon-btn" title="حذف" onConfirm={async () => { await configApi.deleteSkill(s.id); onChange(); }}><Glyph name="trash" size={14} /></ConfirmButton></div></div>)}</div>}
  </div>;
}
function SkillEditor({ botId, skill, onDone }: { botId: string; skill?: Skill; onDone: () => void }) {
  const [name, setName] = useState(skill?.name ?? '');
  const [description, setDescription] = useState(skill?.description ?? '');
  const [body, setBody] = useState(skill?.body ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const can = name.trim() && body.trim() && !busy;
  const save = async () => {
    if (!can) return;
    setBusy(true); setError(null);
    try { if (skill) await configApi.updateSkill(skill.id, { name, description, body }); else await configApi.createSkill(botId, { name, description, body }); onDone(); } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  return <form className="cfg-editor" onSubmit={(e) => { e.preventDefault(); save(); }}><input className="text-input" placeholder="اسم المهارة، مثل التقرير الأسبوعي" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} autoFocus aria-label="اسم المهارة" dir="auto" /><input className="text-input" placeholder="متى تستخدمها (اختياري)" value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} aria-label="وصف المهارة" dir="auto" /><textarea className="text-input cfg-textarea cfg-textarea--tall" rows={8} placeholder={'اكتب الخطوات التي يجب اتباعها:\n1. …\n2. …'} value={body} onChange={(e) => setBody(e.target.value)} aria-label="خطوات المهارة" dir="auto" />{error && <div className="cfg-error">{error}</div>}<div className="cfg-editor__actions"><button type="button" className="cfg-btn cfg-btn--secondary" onClick={onDone}>إلغاء</button><button type="submit" className="cfg-btn cfg-btn--primary" disabled={!can}>{busy ? 'جارٍ الحفظ…' : skill ? 'حفظ المهارة' : 'إضافة المهارة'}</button></div></form>;
}
function MemoriesTab({ bot, data, onChange }: { bot: Bot; data: BotSettingsBundle | null; onChange: () => void }) {
  const [q, setQ] = useState('');
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const memories = useMemo(() => (data?.memories ?? []).filter((m) => !hidden.has(m.id) && (!q || m.text.toLowerCase().includes(q.toLowerCase()))), [data, hidden, q]);
  const remove = async (m: Memory) => { setHidden((h) => new Set(h).add(m.id)); try { await configApi.deleteMemory(m.id); onChange(); } catch { setHidden((h) => { const n = new Set(h); n.delete(m.id); return n; }); } };
  const fill = data ? Math.min(100, Math.round((data.memory.historyChars / data.memory.compactAtChars) * 100)) : 0;
  return <div className="cfg-page"><div className="cfg-page__head"><div><div className="cfg-page__title">الذكريات</div><div className="cfg-page__sub">ما يتذكره {bot.name} عنك. يحفظ ما تشاركه، ويلتقط معلومات إضافية بعد هدوء المحادثة.</div></div></div>
    {(data?.memories.length ?? 0) > 6 && <input className="text-input" placeholder="البحث في الذكريات" value={q} onChange={(e) => setQ(e.target.value)} aria-label="البحث في الذكريات" dir="auto" />}
    {!data ? <div className="cfg-empty">جارٍ التحميل…</div> : memories.length === 0 ? <div className="cfg-empty">{q ? 'لا توجد ذكريات مطابقة.' : `لا يوجد شيء بعد. أخبر ${bot.name} عن نفسك أو تحدث معه وسيلتقط المعلومات.`}</div> : <div className="cfg-list">{memories.map((m) => <div key={m.id} className="cfg-item"><div className="cfg-item__text"><div className="cfg-item__body">{m.text}</div><div className="cfg-item__meta">{m.source === 'learned' ? <span className="cfg-chip">مكتسبة</span> : <span className="cfg-chip cfg-chip--muted">محفوظة من المحادثة</span>}<span>{shortDate(m.createdAt)}</span></div></div><div className="cfg-item__actions"><button type="button" className="cfg-icon-btn" onClick={() => remove(m)} aria-label="نسيان هذه الذكرى" title="نسيان"><Glyph name="trash" size={14} /></button></div></div>)}</div>}
    {data && <div className="cfg-meter" title="تُلخص الرسائل القديمة تلقائياً عند امتلاء الذاكرة."><div className="cfg-meter__label"><span>ذاكرة المحادثة</span><span>ممتلئة بنسبة {fill}%</span></div><div className="cfg-meter__track"><span style={{ width: `${Math.max(2, fill)}%` }} /></div><div className="cfg-field__hint">عند امتلائها، تُلخص الرسائل القديمة ليتمكن {bot.name} من مواصلة العمل.{data.memory.lastCompaction ? ` آخر تلخيص في ${shortDate(data.memory.lastCompaction.created_at)}.` : ''}</div></div>}
  </div>;
}
function RoutinesTab({ bot, routines }: { bot: Bot; routines: Routine[] | undefined }) {
  const [flash, setFlash] = useState<string | null>(null);
  const say = (t: string) => { setFlash(t); setTimeout(() => setFlash(null), 2200); };
  return <div className="cfg-page"><div className="cfg-page__head"><div><div className="cfg-page__title">المهام المجدولة</div><div className="cfg-page__sub">أعمال متكررة ينفذها {bot.name} وفق جدول. لإضافتها أو تعديلها، اطلب ذلك في المحادثة.</div></div>{flash && <span className="cfg-savebar__note" role="status">{flash}</span>}</div>
    {!routines ? <div className="cfg-empty">جارٍ التحميل…</div> : routines.length === 0 ? <div className="cfg-empty">لا توجد مهام مجدولة بعد. جرب أن تطلب من {bot.name}: «كل جمعة في الرابعة مساءً، لخص أسبوعي».</div> : <div className="cfg-list">{routines.map((r) => <RoutineItem key={r.id} r={r} onFlash={say} />)}</div>}
  </div>;
}
function RoutineItem({ r, onFlash }: { r: Routine; onFlash: (t: string) => void }) {
  const [enabled, setEnabled] = useState(r.enabled);
  useEffect(() => setEnabled(r.enabled), [r.enabled]);
  const toggle = async (v: boolean) => { setEnabled(v); try { await configApi.setRoutine(r.id, v); onFlash(v ? 'استؤنفت' : 'توقفت مؤقتاً'); } catch { setEnabled(!v); } };
  return <div className="cfg-item cfg-item--routine"><span className="cfg-item__icon"><Icon name="clock" size={14} /></span><div className="cfg-item__text"><div className="cfg-item__title">{r.name}</div><div className="cfg-item__sub">{enabled ? [r.description || r.schedule, nextRunLabel(r.nextRunAt, r.timezone)].filter(Boolean).join(' · ') : 'متوقفة مؤقتاً'}</div><div className="cfg-item__prompt">{r.prompt}</div></div><div className="cfg-item__actions"><button type="button" className="cfg-icon-btn" title="تشغيل الآن" aria-label={`تشغيل ${r.name} الآن`} onClick={() => configApi.runRoutine(r.id).then(() => onFlash('تعمل الآن')).catch((e) => onFlash(e.message))}><Glyph name="play" size={13} /></button><ConfirmButton className="cfg-icon-btn" title="حذف" onConfirm={() => configApi.deleteRoutine(r.id).then(() => onFlash('حُذفت'))}><Glyph name="trash" size={14} /></ConfirmButton><Switch on={enabled} onChange={toggle} label={`${r.name} ${enabled ? 'مفعلة' : 'متوقفة'}`} /></div></div>;
}
