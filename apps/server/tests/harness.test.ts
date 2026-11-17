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

test('Bubblewrap executes a calculation without manufacturing a report', { timeout: 20_000 }, async () => {
  const root = resolve('data/harness-test', randomUUID());
  const id = taskId();
  const sandbox = new Sandbox(root, 5000, 'bubblewrap');
  const output = await sandbox.run(id, job(), () => {});
  assert.equal(sandbox.mode, 'bubblewrap');
  assert.match(output.result, /24/);
  assert.ok(!output.result.includes('8 + 4 = 12'));
  assert.equal(output.result, 'الناتج **24**');
  assert.deepEqual(output.artifacts, []);
  assert.equal(existsSync(resolve(root, id, 'result.md')), false);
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
    if (round++ === 0) throw new Error('MODEL_REQUEST_TIMEOUT');
    if (round === 2) return { choices: [{ message: { role: 'assistant', content: '', tool_calls: [
      { id: 'calc', type: 'function', function: { name: 'calculate', arguments: JSON.stringify({ expression: '(8+4)*2' }) } },
      { id: 'bad', type: 'function', function: { name: 'write_file', arguments: JSON.stringify({ name: '../escape.md', content: 'blocked' }) } },
    ] } }] };
    return { choices: [{ message: { role: 'assistant', content: 'اكتمل الحساب باستخدام الأداة.' } }] };
  });
  assert.equal(output.result, 'اكتمل الحساب باستخدام الأداة.');
  assert.equal(round, 3);
  assert.equal(existsSync(resolve(root, 'escape.md')), false);
  assert.equal(existsSync(resolve(root, id, 'result.md')), false);
  rmSync(root, { recursive: true, force: true });
});

test('model can send binary media and invalid signatures are rejected', { timeout: 15_000 }, async () => {
  const root = resolve('data/harness-media', randomUUID());
  const sandbox = new Sandbox(root, 5000, 'bubblewrap');
  const id = taskId();
  const workspace = resolve(root, id);
  mkdirSync(workspace, { recursive: true });
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0000003010100c9fe92ef0000000049454e44ae426082', 'hex');
  const mp4 = Buffer.from('00000018667479706d703432000000006d70343269736f6d', 'hex');
  writeFileSync(resolve(workspace, 'proof.png'), png);
  writeFileSync(resolve(workspace, 'clip.mp4'), mp4);
  writeFileSync(resolve(workspace, 'fake.png'), 'not a png');
  let round = 0;
  const output = await sandbox.run(id, { ...job(), modelEnabled: true, agent: { ...job().agent, tools: ['files'] } }, () => {}, async method => {
    assert.equal(method, 'model');
    if (round++ === 0) return { choices: [{ message: { role: 'assistant', content: '', tool_calls: [
      { id: 'send', type: 'function', function: { name: 'send_file', arguments: JSON.stringify({ name: 'proof.png' }) } },
      { id: 'video', type: 'function', function: { name: 'send_file', arguments: JSON.stringify({ name: 'clip.mp4' }) } },
      { id: 'fake', type: 'function', function: { name: 'send_file', arguments: JSON.stringify({ name: 'fake.png' }) } },
    ] } }] };
    return { choices: [{ message: { role: 'assistant', content: 'أرفقت الوسائط الصالحة ورفضت الملف غير الصالح.' } }] };
  });
  assert.equal(output.artifacts.length, 2);
  assert.equal(output.artifacts[0].mimeType, 'image/png');
  assert.equal(output.artifacts[0].encoding, 'base64');
  assert.deepEqual(Buffer.from(output.artifacts[0].content, 'base64'), png);
  assert.equal(output.artifacts[1].mimeType, 'video/mp4');
  assert.deepEqual(Buffer.from(output.artifacts[1].content, 'base64'), mp4);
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
