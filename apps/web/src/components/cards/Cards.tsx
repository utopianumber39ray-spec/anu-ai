import { useEffect, useRef, useState } from 'react';
import type { CardBody, Row } from '@shared/types';
import { api, openPopup } from '../../lib/api';
import { useStore } from '../../store';
import { Icon } from '../Icon';
import { ToolkitLogo } from '../ToolkitLogo';

type Card<K extends CardBody['card']> = Extract<CardBody, { card: K }>;
function useBusy() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<unknown>) => { setBusy(key); setError(null); try { await fn(); } catch (e) { setError((e as Error).message || 'حدث خطأ ما'); } finally { setBusy(null); } };
  return { busy, error, run };
}
const prettyTool = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
const KNOWN: Record<string, string> = { github: 'GitHub', gitlab: 'GitLab', hubspot: 'HubSpot', linkedin: 'LinkedIn', youtube: 'YouTube', clickup: 'ClickUp', googledocs: 'Google Docs', googledrive: 'Google Drive', googlesheets: 'Google Sheets', googlecalendar: 'Google Calendar', googletasks: 'Google Tasks', googlemeet: 'Google Meet' };
export const humanizeToolkit = (slug: string) => KNOWN[slug.toLowerCase()] ?? slug.replace(/^(google|microsoft)(?=\w)/i, '$1 ').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

// The button label and the read-back outcome use the same vocabulary.
const APPROVAL_LABEL = { allow: 'السماح مرة واحدة', always: 'السماح دائماً', deny: 'عدم السماح' } as const;
const APPROVAL_OUTCOME: Record<string, string> = {
  allowed: APPROVAL_LABEL.allow,
  always: APPROVAL_LABEL.always,
  denied: APPROVAL_LABEL.deny,
  expired: 'انتهت الصلاحية',
};

export function ApprovalCard({ body }: { body: Card<'approval'> }) {
  const { busy, error, run } = useBusy();
  const [confirmingAlways, setConfirmingAlways] = useState(false);
  useEffect(() => {
    if (!confirmingAlways) return;
    const timer = setTimeout(() => setConfirmingAlways(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmingAlways]);
  const pending = body.status === 'pending';
  const decide = (d: 'allow' | 'always' | 'deny') => { setConfirmingAlways(false); return run(d, () => api.approve(body.approvalId, d)); };
  const name = body.toolkit ? humanizeToolkit(body.toolkit) : prettyTool(body.tool);
  return (
    <div className={`card approval-card${pending ? '' : ' is-resolved'}`}>
      <div className="card__head">
        <ToolkitLogo name={name} logo={body.toolkit ? `https://logos.composio.dev/api/${body.toolkit.toLowerCase()}` : undefined} size={44} />
        <div className="card__titles">
          <div role="heading" aria-level={3} className="card__title">{body.title}</div>
          <div className="card__sub">{name}</div>
        </div>
      </div>
      {body.detail && <div className="card__body">{body.detail}</div>}
      {pending ? (
        <>
          <div className="card__actions" aria-busy={!!busy}>
            <button type="button" className="btn btn--secondary" disabled={!!busy} onClick={() => decide('deny')}>{APPROVAL_LABEL.deny}</button>
            <button type="button" className="btn btn--secondary" disabled={!!busy} onClick={() => confirmingAlways ? void decide('always') : setConfirmingAlways(true)}>{confirmingAlways ? 'تأكيد السماح دائماً' : APPROVAL_LABEL.always}</button>
            <button type="button" className="btn btn--primary" disabled={!!busy} onClick={() => decide('allow')}>{APPROVAL_LABEL.allow}</button>
          </div>
          {error && <div className="card__error" role="alert">{error}</div>}
        </>
      ) : (
        <div className={`card__outcome is-${body.status}`} aria-live="polite">
          <Icon name={body.status === 'denied' || body.status === 'expired' ? 'close' : 'check'} size={12} opacity={0.7} />
          {APPROVAL_OUTCOME[body.status] ?? body.status}
        </div>
      )}
    </div>
  );
}

export function QuestionCard({ row, body }: { row: Row; body: Card<'question'> }) {
  const { busy, error, run } = useBusy();
  const pending = body.status === 'pending';
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const answer = (i: number) => run(String(i), () => api.answer(row.botId, row.seq, body.options[i]));
  // A/B/C are scoped to the focused card, so they never fire while typing in the composer.
  const onCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!pending || busy || e.altKey || e.ctrlKey || e.metaKey || e.key.length !== 1) return;
    const index = e.key.toUpperCase().charCodeAt(0) - 65;
    if (index >= 0 && index < body.options.length) { e.preventDefault(); answer(index); }
  };
  const onOptionsKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!pending || busy) return;
    const last = body.options.length - 1;
    let next = active;
    if (e.key === 'ArrowDown') next = Math.min(active + 1, last);
    else if (e.key === 'ArrowUp') next = Math.max(active - 1, 0);
    else if (e.key === 'ArrowRight') next = document.dir === 'rtl' ? Math.max(active - 1, 0) : Math.min(active + 1, last);
    else if (e.key === 'ArrowLeft') next = document.dir === 'rtl' ? Math.min(active + 1, last) : Math.max(active - 1, 0);
    else return;
    e.preventDefault();
    setActive(next);
    buttons.current[next]?.focus();
  };
  return (
    <div className={`card question-card${pending ? '' : ' is-resolved'}`} onKeyDown={onCardKeyDown} aria-keyshortcuts={body.options.map((_, i) => letters[i] ?? String(i + 1)).join(' ')}>
      <div className="question-card__head">
        <div role="heading" aria-level={3} className="question-card__q">{body.question}</div>
        <div className="question-card__hint" aria-live="polite">{pending ? 'اختر خياراً أو أجب بكلماتك' : body.status === 'dismissed' ? 'تم التخطي' : 'تمت الإجابة'}</div>
      </div>
      <div className="question-card__options" role="radiogroup" aria-label={body.question} onKeyDown={onOptionsKeyDown}>
        {body.options.map((opt, i) => {
          const chosen = body.answer === opt;
          return (
            <button
              key={i}
              ref={(el) => { buttons.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={chosen}
              tabIndex={chosen || (!body.answer && i === active) ? 0 : -1}
              className={`question-option${chosen ? ' is-chosen' : ''}`}
              disabled={!pending || !!busy}
              onClick={() => { setActive(i); answer(i); }}
            >
              <span className="question-option__key" aria-hidden>{letters[i] ?? i + 1}</span>
              <span className="question-option__label">{opt}</span>
              {chosen && <Icon name="check" size={12} opacity={0.6} className="question-option__check" style={{ marginLeft: 'auto', marginTop: 6 }} />}
            </button>
          );
        })}
      </div>
      {pending && <div className="question-card__foot"><button type="button" className="link-btn" disabled={!!busy} onClick={() => run('dismiss', () => api.dismiss(row.botId, row.seq))}>تخطي</button></div>}
      {error && <div className="card__error" role="alert">{error}</div>}
    </div>
  );
}

export function ConnectCard({ row, body }: { row: Row; body: Card<'connect'> }) {
  const { busy, error, run } = useBusy();
  const [waiting, setWaiting] = useState(false);
  const connectionsVersion = useStore((s) => s.connectionsVersion);
  const pending = body.status === 'pending';
  useEffect(() => { setWaiting(false); }, [connectionsVersion, body.status]);
  const connect = () => run('connect', async () => {
    const popup = openPopup('about:blank');
    try { const { redirectUrl } = await api.connect(body.toolkit, row.botId, row.seq); if (popup) popup.location.href = redirectUrl; else window.open(redirectUrl, '_blank'); setWaiting(true); } catch (e) { popup?.close(); throw e; }
  });
  return (
    <>
      <div className={`card connect-card${pending ? '' : ' is-resolved'}`}>
        <div className="card__head">
          <ToolkitLogo name={body.toolkitName} logo={body.logo} size={44} />
          <div className="card__titles">
            <div role="heading" aria-level={3} className="card__title">ربط {body.toolkitName}</div>
            <div className="card__sub">{body.reason}</div>
          </div>
        </div>
        {pending ? (
          <>
            <div className="card__actions" aria-busy={!!busy || waiting}>
              <button type="button" className="btn btn--secondary" disabled={!!busy} onClick={() => run('skip', () => api.dismiss(row.botId, row.seq))}>تخطي</button>
              <button type="button" className="btn btn--primary" disabled={!!busy || waiting} aria-busy={waiting} onClick={connect}>ربط</button>
            </div>
            {error && <div className="card__error" role="alert">{error}</div>}
          </>
        ) : (
          <div className={`card__outcome is-${body.status}`} aria-live="polite">
            <Icon name={body.status === 'connected' ? 'check' : 'close'} size={12} opacity={0.7} />
            {body.status === 'connected' ? `تم ربط ${body.toolkitName}` : 'تم تخطي الربط'}
          </div>
        )}
      </div>
      {waiting && <div className="card__outcome" role="status">أكمل تسجيل الدخول في النافذة الجديدة. ستُحدَّث البطاقة تلقائياً.</div>}
    </>
  );
}

const CHANNEL_LABEL: Record<string, string> = { email: 'البريد الإلكتروني', slack: 'Slack', message: 'محادثة' };
export function DraftCard({ body }: { body: Card<'draft'> }) {
  const { busy, error, run } = useBusy();
  const user = useStore((s) => s.user);
  const pending = body.status === 'pending';
  const [copied, setCopied] = useState(false);
  const [copyNotice, setCopyNotice] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(body.text);
      setCopyNotice('تم نسخ المسودة');
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopyNotice('تعذر النسخ. حدد النص وانسخه يدوياً.');
    }
  };
  const handle = user?.email ? `@${user.email.split('@')[0]}` : '';
  return (
    <div className={`card draft-card${pending ? '' : ' is-resolved'}`}>
      <span role="status" style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 }}>{copyNotice}</span>
      <div className="draft-card__head">
        <span className="draft-card__tile"><Icon name="chat_filled" size={18} color="var(--color-on-action)" /></span>
        <div className="draft-card__titles">
          <div role="heading" aria-level={3} className="draft-card__channel">{CHANNEL_LABEL[body.channel] ?? 'رسالة'}</div>
          <div className="draft-card__from">{handle}</div>
        </div>
        <button type="button" className="draft-card__copy" onClick={copy} aria-label="نسخ المسودة" title={copied ? 'تم النسخ' : 'نسخ'}><Icon name={copied ? 'check' : 'copy'} size={12} opacity={0.66} /></button>
      </div>
      <div className="draft-card__content">
        <div className="draft-card__to"><span className="draft-card__to-label">إلى</span><span className="draft-card__to-avatar">{(body.to.trim()[0] ?? '؟').toUpperCase()}</span><span className="draft-card__to-name">{body.to}</span></div>
        {body.subject && <div className="draft-card__subject">{body.subject}</div>}
        <div className="draft-card__text" dir="auto">{body.text || 'لا يوجد نص في هذه المسودة'}</div>
      </div>
      {pending ? (
        <div className="draft-card__actions" aria-busy={!!busy}>
          <button type="button" className="btn btn--secondary btn--grow" disabled={!!busy} onClick={() => run('discard', () => api.approve(body.approvalId, 'deny'))}>تجاهل</button>
          <button type="button" className="btn btn--primary btn--grow" disabled={!!busy} onClick={() => run('send', () => api.approve(body.approvalId, 'allow'))}>إرسال</button>
        </div>
      ) : (
        <div className={`card__outcome is-${body.status}`} style={{ padding: '0 16px 16px' }} aria-live="polite"><Icon name={body.status === 'sent' ? 'check' : 'close'} size={12} opacity={0.7} />{body.status === 'sent' ? 'أُرسلت' : 'تم تجاهلها'}</div>
      )}
      {error && <div className="card__error" style={{ padding: '0 16px 12px' }} role="alert">{error}</div>}
    </div>
  );
}

export function CardRow({ row }: { row: Row }) {
  const b = row.body;
  if (b.type !== 'card') return null;
  switch (b.card) {
    case 'approval': return <ApprovalCard body={b} />;
    case 'question': return <QuestionCard row={row} body={b} />;
    case 'connect': return <ConnectCard row={row} body={b} />;
    case 'draft': return <DraftCard body={b} />;
    default: return null;
  }
}
