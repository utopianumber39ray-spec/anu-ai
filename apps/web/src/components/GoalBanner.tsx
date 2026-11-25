import { useEffect, useState } from 'react';
import type { Bot, Task } from '@shared/types';
import { configApi } from '../lib/configApi';
import { useVersion } from '../configStore';
import { Icon } from './Icon';
import { relativeShort } from '../lib/time';

/** Compact banner showing the bot's active persistent goal (if any). */
export function GoalBanner({ bot }: { bot: Bot }) {
  const version = useVersion('tasks');
  const [goal, setGoal] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    configApi.botTasks(bot.id).then(result => {
      if (!alive) return;
      const active = result.tasks.find(t => t.mode === 'goal' && t.state !== 'done');
      setGoal(active ?? null);
    }).catch(() => {
      if (alive) setGoal(null);
    }).finally(() => {
      if (alive) setLoading(false);
    });
    return () => { alive = false; };
  }, [bot.id, version]);

  if (loading || !goal) return null;

  const stateLabel = goal.state === 'working' ? 'قيد التنفيذ' : goal.state === 'needs_input' ? 'بانتظارك' : 'مكتمل';
  const stateClass = goal.state === 'working' ? 'is-working' : goal.state === 'needs_input' ? 'is-waiting' : 'is-done';
  const attemptText = goal.goalAttempt && goal.maxGoalAttempts ? `المحاولة ${goal.goalAttempt}/${goal.maxGoalAttempts}` : null;
  const timeText = relativeShort(goal.updatedAt);

  return (
    <div className={`goal-banner ${stateClass}`} role="status" aria-live="polite">
      <Icon name="target" size={16} opacity={0.7} />
      <span className="goal-banner__text">
        <span className="goal-banner__title">{goal.title}</span>
        <span className="goal-banner__meta">
          {stateLabel}
          {attemptText && ` · ${attemptText}`}
          {timeText && ` · ${timeText}`}
        </span>
      </span>
      <span className={`goal-banner__dot ${stateClass}`} aria-hidden />
    </div>
  );
}
