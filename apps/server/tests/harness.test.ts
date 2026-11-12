import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { Sandbox } from '../src/harness/sandbox.js';

const root = resolve('data/harness-tests');
const taskId = () => `task_${randomUUID()}`;
const job = (delayMs = 0) => ({
  title: 'اختبار الحساب', goal: 'احسب (8 + 4) * 2', delayMs,
  modelEnabled: false, memories: ['يفضل إجابات مختصرة'],
  agent: { name: 'أنو', role: 'مساعد شخصي', personality: 'هادئ', instructions: 'كن دقيقًا', tools: ['notes', 'planner', 'calculator', 'files'] },
});

test('Bubblewrap executes a real task and writes result.md', { timeout: 20_000 }, async () => {
  const root = resolve('data/harness-test', randomUUID());
  const id = taskId();
  const sandbox = new Sandbox(root, 5000, 'bubblewrap');
  const output = await sandbox.run(id, job(), () => {});
  assert.equal(sandbox.mode, 'bubblewrap');
  assert.match(output.result, /24/);
  assert.ok(!output.result.includes('8 + 4 = 12'));
  assert.ok(output.result.includes('يفضل إجابات مختصرة'));
  assert.deepEqual(output.artifacts.map(item => item.name).sort(), ['note.md', 'result.md']);
  assert.equal(readFileSync(resolve(root, id, 'result.md'), 'utf8'), output.result);
  rmSync(root, { recursive: true, force: true });
});

test('model tools execute and traversal is rejected', { timeout: 15_000 }, async () => {
  const root = resolve('data/harness-model', randomUUID());
  const sandbox = new Sandbox(root, 5000, 'bubblewrap');
  const id = taskId();
  let round = 0;
  const output = await sandbox.run(id, {
    ...job(), modelEnabled: true, agent: { ...job().agent, tools: ['calculator', 'files'] },
  }, () => {}, async method => {
    assert.equal(method, 'model');
    if (round++ === 0) return { choices: [{ message: { role: 'assistant', content: '', tool_calls: [
      { id: 'calc', type: 'function', function: { name: 'calculate', arguments: JSON.stringify({ expression: '(8+4)*2' }) } },
      { id: 'bad', type: 'function', function: { name: 'write_file', arguments: JSON.stringify({ name: '../escape.md', content: 'blocked' }) } },
    ] } }] };
    return { choices: [{ message: { role: 'assistant', content: 'اكتمل الحساب باستخدام الأداة.' } }] };
  });
  assert.equal(output.result, 'اكتمل الحساب باستخدام الأداة.');
  assert.equal(round, 2);
  assert.equal(existsSync(resolve(root, 'escape.md')), false);
  assert.ok(readFileSync(resolve(root, id, 'result.md'), 'utf8').includes('اكتمل الحساب'));
  rmSync(root, { recursive: true, force: true });
});

test('the child cannot read system files or receive model keys', { timeout: 15_000 }, async () => {
  const root = resolve('data/harness-isolation', randomUUID());
  const sandbox = new Sandbox(root, 5000, 'bubblewrap');
  const id = taskId();
  const workspace = resolve(root, id);
  mkdirSync(workspace, { recursive: true });
  const runner = resolve(workspace, 'probe.mjs');
  writeFileSync(runner, `import { readFileSync, writeFileSync } from 'node:fs';
let readSystem = false;
try { readFileSync('/etc/passwd', 'utf8'); readSystem = true; } catch {}
const report = { secret: Boolean(process.env.ANU_MODEL_KEY), readSystem };
writeFileSync('proof.txt', JSON.stringify(report));
console.log(JSON.stringify(report));
`);
  const command = (sandbox as any).command(workspace, runner);
  process.env.ANU_MODEL_KEY = 'test-sentinel-not-a-real-secret';
  const child = spawn(command.file, command.args, {
    cwd: workspace,
    env: { PATH: '/usr/bin:/bin', HOME: '/workspace', LANG: 'C.UTF-8' },
    stdio: ['ignore', 'pipe', 'pipe'], detached: true,
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += String(chunk); });
  const code = await new Promise(resolve => child.on('close', resolve));
  assert.equal(code, 0, stderr);
  const report = JSON.parse(stdout);
  assert.equal(report.secret, false);
  assert.equal(report.readSystem, false);
  assert.equal(existsSync(resolve(workspace, 'proof.txt')), true);
  rmSync(root, { recursive: true, force: true });
  delete process.env.ANU_MODEL_KEY;
});

test('invalid ids, timeouts and cancellation terminate cleanly', { timeout: 15_000 }, async () => {
  const root = resolve('data/harness-negative', randomUUID());
  await assert.rejects(() => new Sandbox(root, 5000, 'process').run('bad', job(), () => {}), /INVALID_TASK_ID/);
  await assert.rejects(() => new Sandbox(root, 200, 'process').run(taskId(), job(1500), () => {}), /TASK_TIMEOUT/);
  const sandbox = new Sandbox(root, 5000, 'bubblewrap');
  const id = taskId();
  const running = sandbox.run(id, job(2000), () => {});
  setTimeout(() => sandbox.cancel(id), 150);
  await assert.rejects(running, /CANCELLED/);
  rmSync(root, { recursive: true, force: true });
});
