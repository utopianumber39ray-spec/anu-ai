// Verifies agent expressions come from real LiveState/Row signals and that the
// SVG crossfades between traced Frostling faces with reduced-motion support.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { detectStage, expressionForStage } from '../src/avatar/agentExpression.ts';
import { DEFAULT_AVATAR_EXPRESSIONS } from '../src/avatar/avatarVariants.ts';
import { FROSTLING_EXPRESSIONS, FROSTLING_SHAPES } from '../src/avatar/frostlings.gen.ts';

const t = (kind, extra = {}) => ({ isRunning: true, activity: { kind, since: 1 }, awaiting: null, startedAt: 1, ...extra });
const row = (body, seq = 1) => ({ botId: 'b', generation: 1, seq, updatedSeq: seq, kind: 'message', body, createdAt: 1 });
const waitingLive = t('working', { isRunning: false, awaiting: { reason: 'سؤال', since: 1 } });

assert.equal(detectStage(null, []), 'idle', 'No signal rests at the character default');
assert.equal(detectStage(t('thinking')), 'thinking', 'Thinking activity maps to thinking');
assert.equal(detectStage(t('working')), 'working', 'Working activity maps to working');
assert.equal(detectStage(t('searching_web')), 'tool', 'Web search is a tool stage');
assert.equal(detectStage(t('on_its_computer')), 'tool', 'Computer use is a tool stage');
assert.equal(detectStage(t('running_commands')), 'tool', 'Command execution is a tool stage');
assert.equal(detectStage(t('drafting_file')), 'working', 'Drafting a file is background work');
assert.equal(detectStage(waitingLive), 'waiting', 'Awaiting the user is a waiting stage');
assert.equal(detectStage(t('working', { activity: { kind: 'waiting_for_you', since: 1 } })), 'waiting', 'waiting_for_you is a waiting stage');

const reacted = row({ type: 'message', role: 'assistant', text: 'تم', reactions: [{ emoji: '👍', count: 1, mine: false, byAgent: true }] });
assert.equal(detectStage(null, [reacted]), 'reacting', 'An agent reaction maps to reacting');
assert.equal(detectStage(t('thinking'), [reacted]), 'thinking', 'Ongoing thinking wins over a reaction on the latest message');

const streaming = row({ type: 'message', role: 'assistant', text: '...', streaming: true });
assert.equal(detectStage(t('working'), [streaming]), 'speaking', 'A streaming answer means the answer is being formed');

const done = row({ type: 'tool-call', callId: 'c', name: 'x', label: 'x', status: 'done' });
assert.equal(detectStage(null, [done]), 'completed', 'A finished tool call maps to completed');
const error = row({ type: 'tool-call', callId: 'c', name: 'x', label: 'x', status: 'error' });
assert.equal(detectStage(null, [error]), 'error', 'A failed tool call maps to error');
const runningTool = row({ type: 'tool-call', callId: 'c', name: 'x', label: 'x', status: 'running' });
assert.equal(detectStage(null, [runningTool]), 'tool', 'A running tool call maps to tool');
const approval = row({ type: 'card', card: 'approval', approvalId: 'a', title: 't', detail: 'd', tool: 'x', args: {}, status: 'pending' });
assert.equal(detectStage(null, [approval]), 'waiting', 'A pending approval maps to waiting');
const notice = row({ type: 'notice', text: 'فشل', tone: 'error' });
assert.equal(detectStage(null, [notice]), 'error', 'An error notice maps to error');

assert.equal(expressionForStage('idle', 'hexa'), 'deadpan', 'Idle uses the lineup expression');
const stages = ['thinking', 'working', 'tool', 'waiting', 'reacting', 'speaking', 'completed', 'error'];
for (const character of FROSTLING_SHAPES) {
  const resting = DEFAULT_AVATAR_EXPRESSIONS[character];
  for (const stage of stages) {
    const expression = expressionForStage(stage, character);
    assert.ok(FROSTLING_EXPRESSIONS.includes(expression), `${character}.${stage}: expression is traced`);
    assert.notEqual(expression, resting, `${character}.${stage}: active stage visibly differs from the resting face`);
  }
}

const component = readFileSync('apps/web/src/avatar/BotAvatar.tsx', 'utf8');
assert.match(component, /transition:opacity \$\{FADE_MS\}ms ease/, 'Expression changes crossfade inside the SVG');
assert.match(component, /prefers-reduced-motion: reduce/, 'Crossfade respects reduced motion');
assert.match(component, /useFaceCrossfade/, 'Two face layers are stacked for the morph');
assert.match(component, /data-avatar-expression=\{selectedExpression\}/, 'Resolved expression is exposed for verification');

console.log('AGENT_EXPRESSION_STATES_VERIFIED: LiveState/Row driven stages, traced faces, crossfade + reduced motion');
