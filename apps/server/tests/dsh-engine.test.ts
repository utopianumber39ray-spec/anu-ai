import test from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedDshTool, translateDshEvent, type TranslateCtx } from '../src/harness/dsh-engine.ts';

function context() {
  const messages: Record<string, unknown>[] = [];
  const ctx: TranslateCtx = {
    sessionId: 'anu-user-task',
    onMessage: message => messages.push(message),
    callNames: new Map(),
    draft: '', finalResult: '', fatal: undefined,
  };
  return { ctx, messages };
}

const event = (type: string, data: Record<string, unknown>) => ({ type, seq: 1, time: 1, data });

test('a DSH turn becomes one honest activity line, real citations and one result', () => {
  const { ctx, messages } = context();
  assert.equal(translateDshEvent(event('tool/call', {
    callId: 'c1', name: 'web_search', arguments: JSON.stringify({ query: 'MDN Array.prototype.map' }),
  }), ctx), true);

  translateDshEvent(event('tool/result', {
    callId: 'c1',
    meta: { sources: [
      { url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map', title: 'MDN map' },
      { url: 'javascript:alert(1)', title: 'blocked' },
    ] },
  }), ctx);

  translateDshEvent(event('assistant/message', {
    message: { role: 'assistant', content: [{ type: 'text', text: 'نتيجة حقيقية' }] },
  }), ctx);
  translateDshEvent(event('turn/end', { reason: { kind: 'completed' } }), ctx);

  const steps = messages.filter(message => message.type === 'event');
  assert.equal(steps.length, 1, 'exactly one visible step, never a Steps list');
  assert.equal(steps[0].title, 'يبحث عن');
  assert.equal(steps[0].detail, 'MDN Array.prototype.map');
  assert.match(String(steps[0].currentStep), /MDN Array\.prototype\.map/);

  const citations = messages.find(message => message.type === 'citations');
  assert.deepEqual(citations?.citations, [
    { url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map', title: 'MDN map' },
  ], 'only http(s) citations survive');

  assert.equal(ctx.finalResult, 'نتيجة حقيقية', 'engine will emit the final result frame');
  assert.ok(!messages.some(message => message.type === 'result'), 'pure translator does not emit the result');
  assert.equal(ctx.fatal, undefined);
});

test('file writes report the real path and do not fabricate output', () => {
  const { ctx, messages } = context();
  translateDshEvent(event('tool/call', {
    callId: 'c2', name: 'write', arguments: JSON.stringify({ file_path: 'report.md', content: '# خطة' }),
  }), ctx);
  const step = messages.find(message => message.type === 'event');
  assert.equal(step?.title, 'يكتب الملف');
  assert.equal(step?.detail, 'report.md');
  assert.ok(!messages.some(message => message.type === 'artifact'), 'translator never invents artifacts');
});

test('an aborted or interrupted turn maps to cancellation, not a fake success', () => {
  for (const kind of ['aborted', 'interrupted']) {
    const { ctx, messages } = context();
    translateDshEvent(event('turn/end', { reason: { kind } }), ctx);
    assert.equal(ctx.fatal?.message, 'CANCELLED');
    assert.ok(!messages.some(message => message.type === 'result'));
  }
});

test('a completed turn with no assistant text is an error', () => {
  const { ctx } = context();
  translateDshEvent(event('turn/end', { reason: { kind: 'completed' } }), ctx);
  assert.equal(ctx.fatal?.message, 'MODEL_INVALID_RESPONSE');
});

test('approval gate is default-deny for anything outside ANU policy', () => {
  for (const name of ['read', 'write', 'edit', 'web_search', 'web_fetch', 'present', 'glob', 'grep']) {
    assert.equal(isAllowedDshTool(name), true, `${name} allowed`);
  }
  for (const name of ['bash', 'terminal', 'schedule_task', 'react_to_message', 'plugin_manager', 'mcp__x', undefined]) {
    assert.equal(isAllowedDshTool(name), false, `${String(name)} denied`);
  }
});
