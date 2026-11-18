import { useEffect, useState } from 'react';
import type { Bot, LiveState, Row } from '@shared/types';
import { BotAvatarFor } from '../avatar/BotAvatar';
import { detectStage } from '../avatar/agentExpression';
import { activityPhrase } from '../lib/phrases';
import { elapsed } from '../lib/time';

/** The single live "activity line": avatar mark + shimmering phrase + elapsed time. */
export function ActivityLine({ bot, live, rows }: { bot: Bot; live: LiveState; rows: Row[] }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const since = live.startedAt ?? live.activity?.since ?? live.awaiting?.since ?? now;
  const phrase = activityPhrase(live, rows);
  const waiting = !live.isRunning && (live.awaiting || live.activity?.kind === 'waiting_for_you');
  const stage = detectStage(live, rows);
  return (
    <div className={`activity-line${waiting ? ' is-waiting' : ''}`} role="status" aria-live="polite">
      <span className="activity-line__mark"><BotAvatarFor bot={bot} size={20} stage={stage} /></span>
      <span className="activity-line__text shimmer" key={phrase}>{phrase}</span>
      {!waiting && now - since >= 1000 && <span className="activity-line__time">· {elapsed(now - since)}</span>}
      {waiting && live.awaiting?.reason && <span className="activity-line__time">· {live.awaiting.reason}</span>}
    </div>
  );
}
