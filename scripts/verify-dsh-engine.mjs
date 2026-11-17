// Live smoke for the DSH engine. Requires a server started with ANU_AGENT_ENGINE=dsh:
//   ANU_AGENT_ENGINE=dsh PORT=8791 node apps/server/dist/index.js
//   ANU_DSH_BASE_URL=http://127.0.0.1:8791 node scripts/verify-dsh-engine.mjs
// Verifies a real model turn travels through DSH's SDK JSON-RPC bridge into ANU.
import assert from 'node:assert/strict';

const base = (process.env.ANU_DSH_BASE_URL ?? 'http://127.0.0.1:8791').replace(/\/$/, '');
const call = async (path, { method = 'GET', token, data } = {}) => {
  const response = await fetch(base + path, {
    method,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(data ? { 'content-type': 'application/json' } : {}) },
    body: data ? JSON.stringify(data) : undefined,
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${body.slice(0, 500)}`);
  return body ? JSON.parse(body) : null;
};

const health = await call('/health');
assert.equal(health.ok, true, 'server must be healthy');

const session = await call('/v1/session', { method: 'POST', data: { name: 'DSH smoke' } });
const token = session.token;
const agent = session.bootstrap.agents.find(item => item.isPrimary) ?? session.bootstrap.agents[0];
assert.ok(agent, 'a default agent must exist');

const created = await call('/v1/tasks', {
  method: 'POST', token,
  data: { agentId: agent.id, goal: 'قل جملة قصيرة بالعربية تؤكد أنك تعمل عبر DeepSeek Harness.' },
});
const taskId = created.id;
assert.ok(taskId, 'a task must be created');

const deadline = Date.now() + 120_000;
let task;
while (Date.now() < deadline) {
  const { tasks } = await call('/v1/tasks', { token });
  task = tasks.find(item => item.id === taskId);
  if (task && ['completed', 'failed', 'cancelled'].includes(task.status)) break;
  await new Promise(resolveWait => setTimeout(resolveWait, 1000));
}
assert.equal(task?.status, 'completed', `task must complete (got ${task?.status}: ${task?.error})`);
assert.ok(typeof task.result === 'string' && task.result.length > 10, 'a real model reply must be persisted');
assert.doesNotMatch(task.result, /لم يكتمل التنفيذ|TASK_TIMEOUT|DSH_/, 'no fabricated or error text as the answer');

const detail = await call(`/v1/tasks/${taskId}`, { token });
assert.ok(Array.isArray(detail.events), 'events must be persisted');
assert.ok(!detail.events.some(event => /Steps/i.test(String(event.title))), 'no Steps list may reach the client');

console.log(JSON.stringify({ base, taskId, result: task.result, events: detail.events.length }, null, 2));
console.log('DSH_ENGINE_LIVE_VERIFIED');
