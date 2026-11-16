import { useState } from 'react';
import type { Bot, Routine } from '@shared/types';
import { useConfigUI } from '../../configStore';
import { configApi } from '../../lib/configApi';
import { useStore } from '../../store';
import { Icon } from '../Icon';
import { Field } from './ui';

type Schedule = 'once' | 'hourly' | 'daily' | 'weekly';

export function RoutineComposer({ botId, bots, onCreated }: { botId?: string; bots?: Bot[]; onCreated?: (routine: Routine) => void }) {
  const [open, setOpen] = useState(false);
  const [selectedBot, setSelectedBot] = useState(botId ?? bots?.[0]?.id ?? '');
  const [prompt, setPrompt] = useState('');
  const [schedule, setSchedule] = useState<Schedule>('daily');
  const [time, setTime] = useState('09:00');
  const [weekday, setWeekday] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const target = botId ?? selectedBot;
  const canSave = !!target && !!prompt.trim() && !busy;

  const save = async () => {
    if (!canSave) return;
    setBusy(true); setError('');
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const { routine } = await configApi.createRoutine(target, {
        name: prompt.trim().slice(0, 60), prompt: prompt.trim(), schedule, time,
        weekday, delayMinutes: schedule === 'once' ? 60 : undefined, timezone,
      });
      await useStore.getState().loadRoutines(target);
      useConfigUI.getState().bump('routines');
      setPrompt(''); setOpen(false);
      onCreated?.(routine);
    } catch (e) { setError((e as Error).message || 'تعذر إنشاء المهمة المجدولة'); }
    finally { setBusy(false); }
  };

  if (!open) return <button type="button" className="cfg-btn cfg-btn--secondary routine-composer__open" onClick={() => setOpen(true)}><Icon name="plus" size={12} />مهمة مجدولة</button>;
  return <form className="cfg-editor routine-composer" onSubmit={event => { event.preventDefault(); void save(); }}>
    {!botId && bots && <Field label="الوكيل" htmlFor="routine-bot"><select id="routine-bot" className="text-input" value={selectedBot} onChange={event => setSelectedBot(event.target.value)}>{bots.map(bot => <option key={bot.id} value={bot.id}>{bot.name}</option>)}</select></Field>}
    <Field label="المهمة" htmlFor={`routine-prompt-${botId ?? 'all'}`}><textarea id={`routine-prompt-${botId ?? 'all'}`} className="text-input cfg-textarea" value={prompt} onChange={event => setPrompt(event.target.value)} maxLength={2000} placeholder="مثلاً: أرسل لي ملخص الأخبار التقنية" aria-label="نص المهمة المجدولة" dir="auto" autoFocus /></Field>
    <div className="routine-editor__schedule">
      <Field label="التكرار" htmlFor={`routine-schedule-${botId ?? 'all'}`}><select id={`routine-schedule-${botId ?? 'all'}`} className="text-input" value={schedule} onChange={event => setSchedule(event.target.value as Schedule)} aria-label="تكرار المهمة"><option value="once">بعد ساعة</option><option value="hourly">كل ساعة</option><option value="daily">يومياً</option><option value="weekly">أسبوعياً</option></select></Field>
      {(schedule === 'daily' || schedule === 'weekly') && <Field label="الوقت" htmlFor={`routine-time-${botId ?? 'all'}`}><input id={`routine-time-${botId ?? 'all'}`} className="text-input" type="time" value={time} onChange={event => setTime(event.target.value)} required aria-label="وقت المهمة" /></Field>}
      {schedule === 'weekly' && <Field label="اليوم" htmlFor={`routine-weekday-${botId ?? 'all'}`}><select id={`routine-weekday-${botId ?? 'all'}`} className="text-input" value={weekday} onChange={event => setWeekday(Number(event.target.value))} aria-label="يوم المهمة"><option value={1}>الاثنين</option><option value={2}>الثلاثاء</option><option value={3}>الأربعاء</option><option value={4}>الخميس</option><option value={5}>الجمعة</option><option value={6}>السبت</option><option value={0}>الأحد</option></select></Field>}
    </div>
    {schedule === 'once' && <div className="cfg-field__hint">ينفذ الوكيل المهمة مرة واحدة بعد ساعة من إنشائها.</div>}
    {error && <div className="cfg-error" role="alert">{error}</div>}
    <div className="cfg-editor__actions"><button type="button" className="cfg-btn cfg-btn--secondary" onClick={() => setOpen(false)} disabled={busy}>إلغاء</button><button type="submit" className="cfg-btn cfg-btn--primary" disabled={!canSave}>{busy ? 'جارٍ الحفظ…' : 'جدولة المهمة'}</button></div>
  </form>;
}
