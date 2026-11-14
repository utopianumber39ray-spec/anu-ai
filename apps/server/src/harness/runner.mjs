import { createInterface } from 'node:readline';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const send = message => process.stdout.write(`${JSON.stringify(message)}\n`);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const pendingCalls = new Map();
let callSequence = 0;

function hostCall(method, args) {
  const callId = `call_${Date.now()}_${callSequence++}`;
  return new Promise((resolve, reject) => {
    pendingCalls.set(callId, { resolve, reject });
    send({ type: 'host_call', callId, method, args });
  });
}

function safeName(value) {
  const name = String(value ?? 'result.md').normalize('NFC');
  if (!name || name.length > 120 || /[/\\\0]/.test(name) || name.includes('..') || name.startsWith('.')) throw new Error('INVALID_FILE_NAME');
  if (!/\.(md|txt|csv|json|ya?ml|[a-z]{1,5})$/i.test(name)) throw new Error('FILE_TYPE_NOT_ALLOWED');
  return name;
}

function saveArtifact(name, content, mimeType = 'text/markdown') {
  const filename = safeName(name);
  const text = String(content);
  if (Buffer.byteLength(text) > 512_000) throw new Error('FILE_TOO_LARGE');
  writeFileSync(resolve(process.cwd(), filename), text, 'utf8');
  send({ type: 'artifact', name: filename, mimeType, content: text });
  return { saved: filename };
}

function evaluate(expression) {
  const source = String(expression).replaceAll('×', '*').replaceAll('÷', '/').replaceAll('٫', '.');
  if (!source || source.length > 160 || !/^[\d\s+\-*/().]+$/.test(source)) throw new Error('INVALID_EXPRESSION');
  let cursor = 0;
  const spaces = () => { while (/\s/.test(source[cursor] ?? '')) cursor++; };
  function primary() {
    spaces();
    if (source[cursor] === '(') {
      cursor++;
      const value = additive();
      spaces();
      if (source[cursor] !== ')') throw new Error('INVALID_EXPRESSION');
      cursor++;
      return value;
    }
    const match = source.slice(cursor).match(/^(?:\d+(?:\.\d+)?|\.\d+)/);
    if (!match) throw new Error('INVALID_EXPRESSION');
    cursor += match[0].length;
    return Number(match[0]);
  }
  function unary() {
    spaces();
    if (source[cursor] === '-') { cursor++; return -unary(); }
    if (source[cursor] === '+') { cursor++; return unary(); }
    return primary();
  }
  function multiply() {
    let value = unary();
    while (true) {
      spaces();
      const operator = source[cursor];
      if (operator !== '*' && operator !== '/') break;
      cursor++;
      const right = unary();
      if (operator === '/' && right === 0) throw new Error('DIVISION_BY_ZERO');
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  }
  function additive() {
    let value = multiply();
    while (true) {
      spaces();
      const operator = source[cursor];
      if (operator !== '+' && operator !== '-') break;
      cursor++;
      const right = multiply();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }
  const value = additive();
  spaces();
  if (cursor !== source.length || !Number.isFinite(value)) throw new Error('INVALID_EXPRESSION');
  return value;
}

function calculate(goal) {
  const match = goal.match(/[-+*/().\d\s×÷]+/);
  if (!match) return null;
  try { return `${match[0].trim()} = ${evaluate(match[0])}`; } catch { return null; }
}

function localResult(job) {
  const calculation = job.agent.tools.includes('calculator') ? calculate(job.goal) : null;
  if (calculation) {
    const answer = calculation.split(' = ')[1];
    return `الناتج **${answer}**`;
  }
  if (job.attachments?.length) return `استلمت ${job.attachments.length === 1 ? 'الملف المرفق' : `${job.attachments.length} ملفات`}. يمكنك فتح ${job.attachments.length === 1 ? 'الملف' : 'الملفات'} ومعاينته هنا. تحليل محتواه يحتاج إلى نموذج ذكاء اصطناعي مهيأ على الخادم.`;
  return 'أستطيع تنفيذ الحسابات والعمل مع الملفات مباشرة. للرد على الطلبات اللغوية العامة، يحتاج هذا الخادم إلى إعداد نموذج ذكاء اصطناعي.';
}

function modelTools(agent) {
  const tools = [];
  if (agent.tools.includes('calculator')) tools.push({ type: 'function', function: { name: 'calculate', description: 'احسب تعبيرًا رياضيًا', parameters: { type: 'object', properties: { expression: { type: 'string' } }, required: ['expression'] } } });
  if (agent.tools.includes('web')) tools.push({ type: 'function', function: { name: 'web_search', description: 'ابحث في الويب', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } } });
  if (agent.tools.includes('files')) {
    tools.push({ type: 'function', function: { name: 'write_file', description: 'احفظ ملفًا نصيًا', parameters: { type: 'object', properties: { name: { type: 'string' }, content: { type: 'string' } }, required: ['name', 'content'] } } });
    tools.push({ type: 'function', function: { name: 'read_file', description: 'اقرأ ملفًا من مساحة المهمة', parameters: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] } } });
  }
  return tools;
}

async function modelResult(job) {
  const messages = [
    { role: 'system', content: `أنت ${job.agent.name}، وكيل شخصي ينجز المهام. دورك: ${job.agent.role}. شخصيتك: ${job.agent.personality}. تعليماتك: ${job.agent.instructions}. استخدم الأدوات عند الحاجة ولا تدّع بحثًا أو ملفًا لم تنفذه. لا تعرض خطواتك أو أسماء الأدوات للمستخدم. لا تنشئ ملفًا إلا عند طلبه أو الحاجة الفعلية إليه. الذكريات: ${job.memories.join('؛ ') || 'لا توجد'}. الملفات المرفقة في مساحة العمل: ${(job.attachments ?? []).map(file => `${file.name} (${file.mimeType})`).join('، ') || 'لا توجد'}. الملفات النصية يمكن قراءتها بأداة read_file؛ لا تدّع قراءة الصور أو PDF بنصها.` },
    { role: 'user', content: job.goal },
  ];
  for (let round = 0; round < 8; round++) {
    if (round > 0) send({ type: 'event', kind: 'step', title: 'يرتب النتيجة', detail: '', progress: Math.min(55 + round * 5, 85), currentStep: 'يرتب النتيجة' });
    const response = await hostCall('model', { messages, tools: modelTools(job.agent) });
    const message = response?.choices?.[0]?.message;
    if (!message) throw new Error('MODEL_INVALID_RESPONSE');
    messages.push(message);
    if (!message.tool_calls?.length) return message.content || 'لم يُرجع النموذج نتيجة.';
    for (const call of message.tool_calls.slice(0, 6)) {
      const currentStep = { calculate: 'يتحقق من الحساب', web_search: 'يبحث عن المعلومات', read_file: 'يراجع الملف', write_file: 'يجهز الملف' }[call.function.name] ?? 'يكوّن الإجابة';
      send({ type: 'event', kind: 'step', title: currentStep, detail: '', progress: Math.min(55 + round * 5, 85), currentStep });
      let output;
      try {
        const args = JSON.parse(call.function.arguments || '{}');
        if (call.function.name === 'calculate' && job.agent.tools.includes('calculator')) output = { result: evaluate(args.expression) };
        else if (call.function.name === 'write_file' && job.agent.tools.includes('files')) output = { saved: saveArtifact(args.name, args.content, 'text/plain') };
        else if (call.function.name === 'read_file' && job.agent.tools.includes('files')) output = { content: readFileSync(resolve(process.cwd(), safeName(args.name)), 'utf8').slice(0, 60_000) };
        else if (call.function.name === 'web_search' && job.agent.tools.includes('web')) output = await hostCall('web_search', args);
        else output = { error: 'TOOL_NOT_ALLOWED' };
      } catch (error) { output = { error: error instanceof Error ? error.message : String(error) }; }
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(output) });
    }
  }
  throw new Error('MODEL_MAX_STEPS');
}

async function main(job) {
  for (const file of job.attachments ?? []) {
    const name = safeName(file.name);
    const bytes = Buffer.from(file.content, 'base64');
    if (bytes.length > 10 * 1024 * 1024) throw new Error('FILE_TOO_LARGE');
    writeFileSync(resolve(process.cwd(), name), bytes);
  }
  if (job.attachments?.length) send({ type: 'event', kind: 'step', title: 'يراجع المرفقات', detail: '', progress: 25, currentStep: 'يراجع المرفقات' });
  else send({ type: 'event', kind: 'step', title: 'يعمل الآن', detail: '', progress: 25, currentStep: 'يعمل الآن' });
  await sleep(job.delayMs ?? 120);
  if (job.modelEnabled) send({ type: 'event', kind: 'step', title: 'يكوّن الإجابة', detail: '', progress: 45, currentStep: 'يكوّن الإجابة' });
  else if (job.agent.tools.includes('calculator') && calculate(job.goal)) send({ type: 'event', kind: 'step', title: 'يتحقق من الحساب', detail: '', progress: 55, currentStep: 'يتحقق من الحساب' });
  const result = job.modelEnabled ? await modelResult(job) : localResult(job);
  send({ type: 'event', kind: 'step', title: 'يرتب النتيجة', detail: '', progress: 90, currentStep: 'يرتب النتيجة' });
  send({ type: 'event', kind: 'step', title: 'أرسل الرد', detail: '', progress: 100, currentStep: 'اكتمل العمل', status: 'done' });
  send({ type: 'result', result });
}

const reader = createInterface({ input: process.stdin });
let started = false;
reader.on('line', line => {
  try {
    const message = JSON.parse(line);
    if (message.type === 'host_result' || message.type === 'host_error') {
      const call = pendingCalls.get(message.callId);
      if (!call) return;
      pendingCalls.delete(message.callId);
      if (message.type === 'host_error') call.reject(new Error(message.error));
      else call.resolve(message.result);
      return;
    }
    if (started) return;
    started = true;
    main(message).then(() => {
      reader.close();
      process.stdin.pause();
    }).catch(error => {
      send({ type: 'error', error: error instanceof Error ? error.message : String(error) });
      reader.close();
      process.stdin.pause();
      process.exitCode = 1;
    });
  } catch (error) {
    send({ type: 'error', error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  }
});
