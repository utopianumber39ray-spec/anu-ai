import { useCallback, useState } from 'react';
import type { AvatarColor, AvatarShape, Bot } from '@shared/types';
import { BotAvatar, PICKER_SHAPES, SHAPE_LABELS } from '../../avatar/BotAvatar';
import { api } from '../../lib/api';
import { COLOR_LABELS, COLOR_ORDER, palette } from '../../lib/colors';
import { useStore } from '../../store';
import { Icon } from '../Icon';
import { Modal } from './Modal';

const ROWS = [PICKER_SHAPES.slice(0, 5), PICKER_SHAPES.slice(5, 10)];
const COLOR_ROWS = [COLOR_ORDER.slice(0, 6), COLOR_ORDER.slice(6)];

export function CreateBotModal() {
  const setModal = useStore((s) => s.setModal);
  const [name, setName] = useState('');
  const [job, setJob] = useState('');
  const [shape, setShape] = useState<AvatarShape>('hexa');
  const [color, setColor] = useState<AvatarColor>('orange');
  const [mode, setMode] = useState<Bot['mode']>('personal');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = useCallback(() => setModal(null), [setModal]);
  const canCreate = name.trim().length > 0 && !busy;

  const create = async () => {
    if (!canCreate) return;
    setBusy(true); setError(null);
    try {
      const { bot } = await api.createBot({ name: name.trim(), description: job.trim(), avatarShape: shape, avatarColor: color, mode });
      const st = useStore.getState();
      st.set({ bots: st.bots.some((b) => b.id === bot.id) ? st.bots : [...st.bots, bot] });
      st.selectBot(bot.id);
      st.openMobileChat();
      close();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Modal onClose={close} className="create-modal" label="إنشاء بوت جديد">
      <form onSubmit={(e) => { e.preventDefault(); create(); }}>
        <div className="modal__header">
          <div className="modal__title">إنشاء بوت جديد</div>
          <button type="button" className="modal__close" onClick={close} aria-label="إغلاق"><Icon name="close" size={14} opacity={0.68} /></button>
        </div>
        <div className="create-modal__body">
          <BotAvatar shape={shape} color={color} size={96} className="create-modal__preview" />
          <input className="text-input create-modal__name" placeholder="أعطِ بوتك اسماً" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoFocus aria-label="اسم البوت" />
          <label className="create-modal__job">
            <span>المهام القادمة</span>
            <textarea className="text-input" placeholder="ما الوظيفة التي تريد أن يؤديها هذا البوت؟" value={job} maxLength={500} rows={3} onChange={(e) => setJob(e.target.value)} aria-label="وظيفة البوت" />
          </label>
          <div className="shape-grid" role="radiogroup" aria-label="شكل الشخصية">
            {ROWS.map((row, i) => (
              <div key={i} className="shape-grid__row">
                {row.map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={shape === s} aria-label={SHAPE_LABELS[s]} className="shape-cell" onClick={() => setShape(s)}>
                    <BotAvatar shape={s} color={color} size={36} ring={shape === s} />
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="swatches" role="radiogroup" aria-label="لون الشخصية">
            {COLOR_ROWS.map((row, i) => (
              <div key={i} className="swatches__row">
                {row.map((c) => (
                  <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={COLOR_LABELS[c]} className="swatch-cell" onClick={() => setColor(c)}>
                    <span className={`swatch${color === c ? ' is-selected' : ''}`} style={{ background: palette(c).fill }} />
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="mode-pick" role="radiogroup" aria-label="نوع البوت">
            <button type="button" role="radio" aria-checked={mode === 'personal'} className={`mode-pick__opt${mode === 'personal' ? ' is-active' : ''}`} onClick={() => setMode('personal')}>
              <span className="mode-pick__title">مساعد شخصي</span>
              <span className="mode-pick__sub">يعمل لصالحك ومع تطبيقاتك</span>
            </button>
            <button type="button" role="radio" aria-checked={mode === 'teammate'} className={`mode-pick__opt${mode === 'teammate' ? ' is-active' : ''}`} onClick={() => setMode('teammate')}>
              <span className="mode-pick__title">زميل في الفريق</span>
              <span className="mode-pick__sub">يعمل مع فريقك بالكامل</span>
            </button>
          </div>
          {error && <div className="card__error">{error}</div>}
        </div>
        <div className="modal__footer">
          <button type="button" className="link-btn link-btn--small" style={{ marginRight: 'auto' }} onClick={() => setModal('group')}>إنشاء محادثة جماعية بدلاً من ذلك</button>
          <button type="button" className="btn btn--secondary btn--sm" onClick={close}>إلغاء</button>
          <button type="submit" className="btn btn--primary btn--sm" disabled={!canCreate}>{busy ? 'جارٍ الإنشاء…' : 'إنشاء'}</button>
        </div>
      </form>
    </Modal>
  );
}
