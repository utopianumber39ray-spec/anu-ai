import { useEffect, useMemo, useRef, useState } from 'react';

import { BotAvatarFor } from '../avatar/BotAvatar';
import { botVars } from '../lib/colors';
import { displayName, sortedRows, useSelectedBot, useStore } from '../store';
import { Composer } from './Composer';
import { Icon } from './Icon';
import { MobileBackButton } from './MobileBackButton';
import { Transcript } from './Transcript';
import { endCall, isCallActive, startCall, useVoice } from '../voice/call';

export function ChatView() {
  const bot = useSelectedBot();
  const transcript = useStore((s) => (bot ? s.transcripts[bot.id] : undefined));
  const live = useStore((s) => (bot ? s.live[bot.id] : undefined));
  const detailsOpen = useStore((s) => s.detailsOpen);
  const set = useStore((s) => s.set);
  const inCall = useVoice((s) => isCallActive(s) && s.botId === bot?.id);
  const [sentSeq, setSentSeq] = useState<number | null>(null);
  const sentTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const seenRow = useRef('');
  const rows = useMemo(() => sortedRows(transcript), [transcript]);
  useEffect(() => () => clearTimeout(sentTimer.current), []);
  useEffect(() => { setSentSeq(null); seenRow.current = ''; clearTimeout(sentTimer.current); }, [bot?.id, transcript?.generation]);
  const lastSeq = rows.at(-1)?.seq;
  const lastRow = rows.at(-1);
  const lastRole = lastRow?.kind === 'message' && lastRow.body.type === 'message' ? lastRow.body.role : undefined;
  useEffect(() => {
    const key = lastRow ? `${lastRow.generation}:${lastRow.seq}:${lastRole ?? lastRow.kind}` : '';
    if (lastSeq !== undefined && lastRole === 'assistant' && seenRow.current && seenRow.current !== key) sent(lastSeq);
    seenRow.current = key;
  }, [lastSeq, lastRole, lastRow]);
  function sent(seq: number) { setSentSeq(seq); clearTimeout(sentTimer.current); sentTimer.current = setTimeout(() => setSentSeq(null), 220); }

  if (!bot) return <main className="chat chat--empty"><div className="empty-chat"><div className="empty-chat__sub">لم يتم اختيار بوت.</div></div></main>;

  return (
    <main className="chat" style={botVars(bot.avatarColor)}>
      <Transcript bot={bot} rows={rows} live={live} loaded={!!transcript?.loaded} sentSeq={sentSeq} />
      <Composer bot={bot} running={!!live?.isRunning} onSent={sent} />
      <header className="chat__header">
        <MobileBackButton />
        <span className="chat__pill-anchor">
          <button type="button" className="chat__pill" onClick={() => set({ detailsOpen: true })} aria-label={`بروفايل ${displayName(bot)}`} title="فتح بروفايل البوت">
            <BotAvatarFor bot={bot} size={24} working={!!live?.isRunning} /><span className="chat__pill-name">{displayName(bot)}</span>
          </button>
        </span>
        <div className="chat__header-right">
          <button type="button" className={`icon-btn icon-btn--bordered chat__conversations${inCall ? ' is-in-call' : ''}`} onClick={() => { if (inCall) endCall(); else void startCall(bot.id); }} aria-label={inCall ? 'إنهاء المكالمة الصوتية' : `بدء مكالمة مع ${displayName(bot)}`} title={inCall ? 'إنهاء المكالمة' : 'مكالمة صوتية'}><Icon name="phone" size={16} opacity={0.72} /></button>
          {!detailsOpen && <button type="button" className="icon-btn icon-btn--bordered" onClick={() => set({ detailsOpen: true })} aria-label="عرض التفاصيل" title="عرض التفاصيل"><Icon name="sidebar" opacity={0.66} style={{ transform: 'scaleX(-1)' }} /></button>}
        </div>
      </header>
    </main>
  );
}
