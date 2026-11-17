import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { HostServices } from '../src/host.js';
import { Sandbox } from '../src/harness/sandbox.js';

const sentinelKey = 'test-key';

test('a model response slower than 20 seconds can still use sandbox tools', { timeout: 35_000 }, async () => {
  let requests = 0;
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', chunk => { body += chunk; });
    request.on('end', () => {
      assert.equal(request.headers.authorization, `Bearer ${sentinelKey}`);
      const payload = JSON.parse(body);
      assert.equal(payload.model, 'test-model');
      requests++;
      const message = requests === 1 ? {
        role: 'assistant', content: '', tool_calls: [{
          id: 'calculation', type: 'function',
          function: { name: 'calculate', arguments: JSON.stringify({ expression: '(8+4)*2' }) },
        }, {
          id: 'file', type: 'function',
          function: { name: 'write_file', arguments: JSON.stringify({ name: 'output.md', content: 'النتيجة 24.' }) },
        }],
      } : { role: 'assistant', content: 'النتيجة 24.' };
      setTimeout(() => {
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ choices: [{ message }] }));
      }, requests === 1 ? 21_000 : 0);
    });
  });
  const root = resolve('data/host-tests', randomUUID());
  try {
    await new Promise<void>(resolveListen => server.listen(0, '127.0.0.1', resolveListen));
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const host = new HostServices({
      ANU_MODEL_URL: `http://127.0.0.1:${address.port}/v1/chat/completions`,
      ANU_MODEL_NAME: 'test-model', ANU_MODEL_KEY: sentinelKey,
    });
    const sandbox = new Sandbox(resolve(root, 'workspaces'), 30_000, 'bubblewrap');
    const id = `task_${randomUUID()}`;
    const output = await sandbox.run(id, {
      title: 'اختبار النموذج', goal: 'احسب (8+4)*2', modelEnabled: true, memories: [],
      agent: { name: 'أنو', role: 'مساعد', personality: 'دقيق', instructions: '', tools: ['calculator', 'files'] },
    }, () => {}, host.call.bind(host));
    assert.equal(output.result, 'النتيجة 24.');
    assert.equal(requests, 2);
    assert.ok(output.artifacts.some(item => item.name === 'output.md' && item.content === 'النتيجة 24.'));
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolveClose => server.close(() => resolveClose()));
    rmSync(root, { recursive: true, force: true });
  }
});

test('search and network guards keep remote content bounded', { timeout: 10_000 }, async () => {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    assert.equal(url.searchParams.get('q'), 'Cue Manus');
    assert.equal(request.headers.authorization, `Bearer ${sentinelKey}`);
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ results: [{ title: 'نتيجة', url: 'https://example.com', content: 'وصف' }] }));
  });
  try {
    await new Promise<void>(resolveListen => server.listen(0, '127.0.0.1', resolveListen));
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const host = new HostServices({
      ANU_SEARCH_URL: `http://127.0.0.1:${address.port}/search`, ANU_SEARCH_KEY: sentinelKey,
    });
    const result = await host.call('web_search', { query: 'Cue Manus' }, new AbortController().signal) as {
      results: { title: string; snippet: string }[];
    };
    assert.equal(result.results[0].title, 'نتيجة');
    assert.equal(result.results[0].snippet, 'وصف');
    await assert.rejects(() => host.call('shell', {}, new AbortController().signal), /HOST_METHOD_NOT_ALLOWED/);
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolveClose => server.close(() => resolveClose()));
  }
  assert.throws(() => new HostServices({ ANU_MODEL_URL: 'http://127.0.0.1:1234', ANU_MODEL_NAME: 'model' }), /MODEL_CONFIG_INCOMPLETE/);
  assert.throws(() => new HostServices({ ANU_MODEL_URL: 'http://192.0.2.1', ANU_MODEL_NAME: 'model', ANU_MODEL_KEY: sentinelKey }), /INSECURE_SERVICE_URL/);

  const originalFetch = globalThis.fetch;
  const host = new HostServices({ ANU_SEARCH_URL: 'http://127.0.0.1:8788/search', ANU_SEARCH_KEY: sentinelKey });
  try {
    globalThis.fetch = async () => new Response('too large', { headers: { 'content-length': '1000001' } });
    await assert.rejects(() => host.call('web_search', { query: 'اختبار' }, new AbortController().signal), /SERVICE_RESPONSE_TOO_LARGE/);
    globalThis.fetch = async (_input, init) => new Promise<Response>((_resolveResponse, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
    });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30);
    await assert.rejects(() => host.call('web_search', { query: 'اختبار' }, controller.signal), /AbortError/);
    clearTimeout(timeout);
    globalThis.fetch = async () => new Response('chunk', { headers: { 'content-type': 'application/json' } });
    await assert.rejects(() => host.call('web_search', { query: 'اختبار' }, new AbortController().signal), /SyntaxError/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
