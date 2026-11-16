import { useEffect, useRef, useState, type Ref } from 'react';
import type { Bot, Routine } from '@shared/types';
import { BotAvatarFor } from '../../avatar/BotAvatar';
import { useConfigUI } from '../../configStore';
import { configApi } from '../../lib/configApi';
import { useStore } from '../../store';
import { Icon } from '../Icon';
import { Modal } from '../modals/Modal';
import { Field, Segmented } from './ui';

type Schedule = 'once' | 'hourly' | 'daily' | 'weekly';

const SCHEDULES: { value: Schedule; label: string }[] = [
  { value: 'once', label: 'بعد ساعة' },
  { value: 'hourly', label: 'كل ساعة' },
  { value: 'daily', label: 'يومياً' },
  { value: 'weekly', label: 'أسبوعياً' },
];
const WEEKDAYS: [number, string][] = [
  [1, 'الاثنين'], [2, 'الثلاثاء'], [3, 'الأربعاء'], [4, 'الخميس'],
  [5, 'الجمعة'], [6, 'السبت'], [0, 'الأحد'],
];

export interface RoutineFormState {
  selectedBot: string;
  prompt: string;
  schedule: Schedule;
  time: string;
  weekday: number;
}

export interface RoutineFormProps {
  bots?: Bot[];
  botId?: string;
  state: RoutineFormState;
  onChange: (patch: Partial<RoutineFormState>) => void;
  error?: string;
  busy?: boolean;
  onCancel: () => void;
  onSubmit: () => void;
  promptRef?: Ref<HTMLTextAreaElement>;
}

/** Presentational form, kept separate from the Modal so it can be rendered and checked on its own. */
export function RoutineFields({ bots, botId, state, onChange, error, busy, onCancel, onSubmit, promptRef }: RoutineFormProps) {
  const { selectedBot, prompt, schedule, time, weekday } = state;
  const target = botId ?? selectedBot;
  const canSave = !!target && !!prompt.trim() && !busy;
  const pickBot = !botId && !!bots?.length;
  return <form className="routine-modal__form" onSubmit={event => { event.preventDefault(); onSubmit(); }}>
    <div className="routine-modal__body">
      {pickBot && <Field label="الوكيل" hint="الوكيل الذي سينفّذ المهمة في موعدها.">
        <div className="routine-bots" role="radiogroup" aria-label="الوكيل">
          {bots!.map(bot => <button key={bot.id} type="button" role="radio" aria-checked={selectedBot === bot.id} className={`routine-bots__opt${selectedBot === bot.id ? ' is-active' : ''}`} onClick={() => onChange({ selectedBot: bot.id })} title={bot.name}>
            <BotAvatarFor bot={bot} size={22} />
            <span className="routine-bots__name">{bot.name}</span>
            {selectedBot === bot.id && <Icon name="check" size={13} />}
          </button>)}
        </div>
      </Field>}
      <Field label="المهمة" htmlFor="routine-prompt" hint="اكتب ما تريد للوكيل أن يفعله في الموعد.">
        <textarea id="routine-prompt" ref={promptRef} className="text-input cfg-textarea" value={prompt} onChange={event => onChange({ prompt: event.target.value })} maxLength={2000} placeholder="مثلاً: أرسل لي ملخص الأخبار التقنية" aria-label="نص المهمة المجدولة" dir="auto" autoFocus />
      </Field>
      <Field label="التكرار">
        <Segmented value={schedule} options={SCHEDULES} onChange={value => onChange({ schedule: value })} label="تكرار المهمة" />
      </Field>
      {(schedule === 'daily' || schedule === 'weekly') && <div className="routine-modal__when">
        <Field label="الوقت" htmlFor="routine-time"><input id="routine-time" className="text-input" type="time" value={time} onChange={event => onChange({ time: event.target.value })} required aria-label="وقت المهمة" /></Field>
        {schedule === 'weekly' && <Field label="اليوم" htmlFor="routine-weekday"><select id="routine-weekday" className="text-input" value={weekday} onChange={event => onChange({ weekday: Number(event.target.value) })} aria-label="يوم المهمة">{WEEKDAYS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>}
      </div>}
      {schedule === 'once' && <div className="cfg-field__hint">ينفّذ الوكيل المهمة مرة واحدة بعد ساعة من إنشائها.</div>}
      {error && <div className="cfg-error" role="alert">{error}</div>}
    </div>
    <div className="modal__footer">
      <button type="button" className="cfg-btn cfg-btn--secondary" onClick={onCancel} disabled={busy}>إلغاء</button>
      <button type="submit" className="cfg-btn cfg-btn--primary" disabled={!canSave}>{busy ? 'جارٍ الحفظ…' : 'جدولة المهمة'}</button>
    </div>
  </form>;
}

function RoutineDialog({ botId, bots, onClose, state, onChange, error, busy, onSubmit }: Omit<RoutineFormProps, 'onCancel' | 'onSubmit' | 'promptRef'> & { onClose: () => void; onSubmit: () => void }) {
  const promptRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    // Modal focuses its first button on mount; put the caret in the single task field right after.
    const id = window.setTimeout(() => promptRef.current?.focus(), 30);
    return () => window.clearTimeout(id);
  }, []);
  return <Modal onClose={onClose} className="routine-modal" label="مهمة مجدولة جديدة">
    <div className="modal__header">
      <span className="modal__title">مهمة مجدولة جديدة</span>
      <button type="button" className="modal__close" onClick={onClose} aria-label="إغلاق"><Icon name="close" size={14} opacity={0.68} /></button>
    </div>
    <RoutineFields bots={bots} botId={botId} state={state} onChange={onChange} error={error} busy={busy} onCancel={onClose} onSubmit={onSubmit} promptRef={promptRef} />
  </Modal>;
}

export function RoutineComposer({ botId, bots, onCreated }: { botId?: string; bots?: Bot[]; onCreated?: (routine: Routine) => void }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<RoutineFormState>(() => ({ selectedBot: botId ?? bots?.[0]?.id ?? '', prompt: '', schedule: 'daily', time: '09:00', weekday: 1 }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const target = botId ?? state.selectedBot;
  const onChange = (patch: Partial<RoutineFormState>) => { setState(current => ({ ...current, ...patch })); if (patch.prompt !== undefined) setError(''); };

  const save = async () => {
    if (!target || !state.prompt.trim() || busy) return;
    setBusy(true); setError('');
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const { routine } = await configApi.createRoutine(target, {
        name: state.prompt.trim().slice(0, 60), prompt: state.prompt.trim(), schedule: state.schedule, time: state.time,
        weekday: state.weekday, delayMinutes: state.schedule === 'once' ? 60 : undefined, timezone,
      });
      await useStore.getState().loadRoutines(target);
      useConfigUI.getState().bump('routines');
      setState(current => ({ ...current, prompt: '' }));
      setOpen(false);
      onCreated?.(routine);
    } catch (e) { setError((e as Error).message || 'تعذر إنشاء المهمة المجدولة'); }
    finally { setBusy(false); }
  };

  if (!open) return <button type="button" className="cfg-btn cfg-btn--secondary routine-composer__open" onClick={() => { setError(''); setOpen(true); }}><Icon name="plus" size={12} />مهمة مجدولة</button>;
  return <RoutineDialog botId={botId} bots={bots} state={state} onChange={onChange} error={error} busy={busy} onSubmit={() => void save()} onClose={() => setOpen(false)} />;
}
