import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import type { AgentEngine, AgentMessage, AgentResult, AgentRunArgs } from './engine.js';
import { RpcLineTransport, type ApprovalOutcome, type InitializeResult, type SessionEvent } from './dsh-protocol.js';
import { Sandbox } from './sandbox.js';

export interface DshConfig {
  repoRoot: string;
  bin: string;
  nodeArgs: string[];
  homeRoot: string;
  provider: string;
  model: string;
  bridgeKey: string;
  patches: string[];
  readyDelayMs: number;
  initTimeoutMs: number;
  shutdownTimeoutMs: number;
}

/** Read DSH settings from ANU's env. Tested against pinned commit ca33fd68. */
export function dshConfigFromEnv(env: NodeJS.ProcessEnv): DshConfig {
  const repoRoot = resolve(env.ANU_DSH_REPO ?? '/home/ai/aa/deepseek-harness');
  const defaultPatch = resolve('config/dsh-local-bridge.patch.yml');
  return {
    repoRoot,
    bin: resolve(env.ANU_DSH_BIN ?? resolve(repoRoot, 'apps/cli/src/bin.ts')),
    nodeArgs: env.ANU_DSH_SOURCE === '0' ? [] : ['--import', 'tsx/esm'],
    homeRoot: resolve(env.ANU_DSH_HOME ?? 'data/dsh-home'),
    provider: env.ANU_DSH_PROVIDER ?? 'kimi-local',
    model: env.ANU_DSH_MODEL ?? 'moonshotai/kimi-k3.1-pro',
    bridgeKey: env.ANU_DSH_BRIDGE_KEY ?? 'sk-dummy',
    patches: (env.ANU_DSH_PATCH ?? (existsSync(defaultPatch) ? defaultPatch : '')).split(',').map(item => item.trim()).filter(Boolean),
    readyDelayMs: Number(env.ANU_DSH_READY_DELAY_MS ?? 3_000),
    initTimeoutMs: Number(env.ANU_DSH_INIT_TIMEOUT_MS ?? 30_000),
    shutdownTimeoutMs: Number(env.ANU_DSH_SHUTDOWN_TIMEOUT_MS ?? 1_000),
  };
}

/** DSH never owns scheduling, goals, reactions or shell execution for ANU. */
const ALLOWED_DSH_TOOLS = new Set(['read', 'read_image', 'write', 'edit', 'web_search', 'web_fetch', 'present', 'glob', 'grep']);
export const isAllowedDshTool = (name: unknown): boolean => typeof name === 'string' && ALLOWED_DSH_TOOLS.has(name);

export type TranslateCtx = {
  sessionId: string;
  onMessage: (message: AgentMessage) => void;
  callNames: Map<string, string>;
  draft: string;
  finalResult: string;
  fatal: Error | undefined;
};

const text = (value: unknown) => String(value ?? '');
const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' ? value as Record<string, unknown> : {};

function subjectOf(name: string, args: Record<string, unknown>) {
  const firstScalar = [args.query, args.pattern, args.file_path, args.path, args.command, args.name]
    .find(value => typeof value === 'string' && value.length > 0);
  return typeof firstScalar === 'string' ? firstScalar.slice(0, 160) : '';
}

/** Pure translator: one ANU 'event' per real DSH tool call, plus result/citations on turn end. */
export function translateDshEvent(event: SessionEvent, ctx: TranslateCtx): boolean {
  if (!event || typeof event.type !== 'string') return false;
  const data = object(event.data);
  switch (event.type) {
    case 'tool/call': {
      const name = text(data.name);
      ctx.callNames.set(text(data.callId), name);
      const rawArgs = data.arguments;
      const args = typeof rawArgs === 'string' ? safeParse(rawArgs) : object(rawArgs);
      const subject = subjectOf(name, args);
      const [title, detail] = describeTool(name, subject);
      ctx.onMessage({
        type: 'event', kind: 'step', title, detail,
        progress: Math.min(85, 30 + ctx.callNames.size * 10),
        currentStep: detail ? `${title}: ${detail}` : title,
        status: 'active',
      });
      return true;
    }
    case 'tool/result': {
      const name = ctx.callNames.get(text(data.callId)) ?? '';
      const meta = object(data.meta);
      if ((name === 'web_search' || name === 'search') && Array.isArray(meta.sources)) {
        const citations = meta.sources.slice(0, 6).flatMap(item => {
          const source = object(item);
          const url = text(source.url);
          return /^https?:\/\//i.test(url) ? [{ url: url.slice(0, 500), title: text(source.title).slice(0, 300) || undefined }] : [];
        });
        if (citations.length) ctx.onMessage({ type: 'citations', citations });
      }
      return false;
    }
    case 'assistant/message': {
      const message = object(data.message);
      const content = Array.isArray(message.content) ? message.content : [];
      ctx.draft = content.flatMap(block => {
        const part = object(block);
        return part.type === 'text' && typeof part.text === 'string' ? [part.text] : [];
      }).join('');
      return false;
    }
    case 'turn/end': {
      const reason = object(data.reason);
      const kind = text(reason.kind);
      if (kind === 'completed' || kind === 'max-tokens') {
        if (!ctx.draft) ctx.fatal = new Error('MODEL_INVALID_RESPONSE');
        else ctx.finalResult = ctx.draft;
      } else if (kind === 'aborted' || kind === 'interrupted') {
        ctx.fatal = new Error('CANCELLED');
      } else {
        const failure = object(reason.error);
        ctx.fatal = new Error(text(failure.message) || `DSH_TURN_${kind || 'FAILED'}`);
      }
      ctx.draft = '';
      return false;
    }
    default:
      return false;
  }
}

function safeParse(value: string): Record<string, unknown> {
  try { return object(JSON.parse(value)); } catch { return {}; }
}

function describeTool(name: string, subject: string): [string, string] {
  if (['write', 'edit', 'apply_patch'].includes(name)) return ['يكتب الملف', subject];
  if (['web_search', 'search', 'glob', 'grep', 'web_fetch'].includes(name)) return ['يبحث عن', subject];
  if (['read', 'read_image'].includes(name)) return ['يقرأ الملف', subject];
  if (['bash', 'terminal'].includes(name)) return ['ينفّذ', subject];
  return ['ينفّذ', subject ? `${name}: ${subject}` : name];
}

type WorkspaceEntry = { size: number; mtimeMs: number };
function snapshotWorkspace(root: string): Map<string, WorkspaceEntry> {
  const result = new Map<string, WorkspaceEntry>();
  const walk = (dir: string, prefix: string) => {
    for (const name of readdirSync(dir)) {
      const full = resolve(dir, name);
      const rel = prefix ? `${prefix}/${name}` : name;
      let stat;
      try { stat = statSync(full); } catch { continue; }
      if (stat.isDirectory()) { if (rel.split('/').length < 8) walk(full, rel); continue; }
      if (!stat.isFile()) continue;
      result.set(rel, { size: stat.size, mtimeMs: stat.mtimeMs });
    }
  };
  if (existsSync(root)) walk(root, '');
  return result;
}

const MIME: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
  '.pdf': 'application/pdf', '.md': 'text/markdown', '.txt': 'text/plain', '.json': 'application/json',
  '.csv': 'text/csv', '.log': 'text/plain',
};

function collectNewArtifacts(root: string, before: Map<string, WorkspaceEntry>) {
  const artifacts: { name: string; mimeType: string; content: string; encoding: 'text' | 'base64' }[] = [];
  for (const [rel, previous] of snapshotWorkspace(root)) {
    const current = before.get(rel);
    if (current && current.size === previous.size && current.mtimeMs === previous.mtimeMs) continue;
    if (rel.includes('..') || rel.startsWith('/')) continue;
    const bytes = readFileSync(resolve(root, rel));
    if (!bytes.length || bytes.length > 10 * 1024 * 1024) continue;
    const mimeType = MIME[extname(rel).toLowerCase()] ?? 'application/octet-stream';
    const encoding = mimeType.startsWith('text/') ? 'text' : 'base64';
    artifacts.push({ name: rel.slice(0, 120), mimeType, content: encoding === 'text' ? bytes.toString('utf8') : bytes.toString('base64'), encoding });
    if (artifacts.length >= 12) break;
  }
  return artifacts;
}

function buildPrompt(payload: Record<string, unknown>) {
  const agent = object(payload.agent);
  const sections: string[] = [];
  const instructions = text(agent.instructions) || 'أنجز المهمة بدقة.';
  sections.push(`أنت ${text(agent.name) || 'أنو'}. دورك: ${text(agent.role) || 'مساعد شخصي'}.\nتعليماتك الدائمة: ${instructions}`);
  if (Array.isArray(payload.skills) && payload.skills.length) {
    sections.push(`مهاراتك:\n${payload.skills.map(skill => `- ${text(object(skill).name)}: ${text(object(skill).instructions)}`).join('\n')}`);
  }
  if (Array.isArray(payload.memories) && payload.memories.length) {
    sections.push(`ذكريات عن المستخدم:\n${payload.memories.map(memory => `- ${text(memory)}`).join('\n')}`);
  }
  if (Array.isArray(payload.attachments) && payload.attachments.length) {
    sections.push(`ملفات مرفقة في مساحة العمل: ${payload.attachments.map(file => text(object(file).name)).join('، ')}.`);
  }
  if (Array.isArray(payload.history) && payload.history.length) {
    sections.push(`محادثة سابقة:\n${payload.history.map(turn => {
      const item = object(turn);
      return `${text(item.role) === 'user' ? 'المستخدم' : 'المساعد'}: ${text(item.content).slice(0, 2_000)}`;
    }).join('\n')}`);
  }
  const previous = text(payload.previousResult);
  if (previous) sections.push(`نتيجة المحاولة السابقة:\n${previous.slice(0, 20_000)}`);
  sections.push(`المهمة الحالية:\n${text(payload.goal)}`);
  if (payload.goalReview) sections.push('راجع النتيجة وأعد JSON فقط بالشكل {"complete":boolean,"reason":"سبب موجز"}.');
  return sections.join('\n\n');
}

type ChildEntry = { child: ChildProcess; transport?: RpcLineTransport; aborting: boolean };

export class DshEngine implements AgentEngine {
  private readonly children = new Map<string, ChildEntry>();

  constructor(private readonly sandbox: Sandbox, private readonly config: DshConfig) {}

  get mode() { return 'dsh'; }

  workspace(userId: string, agentId: string) { return this.sandbox.workspace(userId, agentId); }

  run(taskId: string, payload: Record<string, unknown>, onMessage: (message: AgentMessage) => void,
      _onHostCall?: (method: string, params: unknown, signal: AbortSignal) => Promise<unknown>,
      scope?: { userId: string; agentId: string }): Promise<AgentResult> {
    if (!scope) return Promise.reject(new Error('DSH_SCOPE_REQUIRED'));
    const workspace = this.sandbox.workspace(scope.userId, scope.agentId);
    const home = resolve(this.config.homeRoot, scope.userId);
    // A fresh session per run avoids DSH's "session already exists" rejection;
    // ANU remains the source of truth for conversation history (passed in the prompt).
    const sessionId = `anu-${scope.userId}-${taskId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    mkdirSync(home, { recursive: true });
    mkdirSync(workspace, { recursive: true });

    const env: NodeJS.ProcessEnv = {
      PATH: '/usr/bin:/bin', HOME: home, LANG: 'C.UTF-8',
      DSH_HOME: home,
      DSH_LOCAL_BRIDGE_KEY: this.config.bridgeKey,
      DSH_TELEMETRY_DISABLED: '1',
      NODE_NO_WARNINGS: '1',
    };

    const child = spawn(process.execPath, [
      ...this.config.nodeArgs, this.config.bin, '--profile', 'sdk',
      ...this.config.patches.flatMap(patch => ['--patch', patch]),
    ], { cwd: this.config.repoRoot, env, stdio: ['pipe', 'pipe', 'pipe'] });
    const entry: ChildEntry = { child, aborting: false };
    this.children.set(taskId, entry);

    // output = the pipe we write to (child stdin); input = the pipe we read from (child stdout).
    const transport = new RpcLineTransport(child.stdin!, child.stdout!);
    entry.transport = transport;

    // Fail closed: install the approval gate BEFORE initialize/first prompt.
    transport.onRequest((method, params) => {
      if (method !== 'approval/request') throw new Error(`DSH_UNEXPECTED_REQUEST:${method}`);
      const request = object(params);
      if (entry.aborting) return { outcome: 'cancelled' satisfies ApprovalOutcome };
      const outcome: ApprovalOutcome = isAllowedDshTool(request.toolName) ? 'allowed-once' : 'rejected';
      return { outcome };
    });

    const ctx: TranslateCtx = { sessionId, onMessage, callNames: new Map(), draft: '', finalResult: '', fatal: undefined };
    transport.onNotification((method, params) => {
      if (method === 'session.event') {
        const event = object(params);
        if (text(event.sessionId) && text(event.sessionId) !== sessionId) return;
        translateDshEvent(object(event.event) as unknown as SessionEvent, ctx);
      }
    });

    let stderr = '';
    child.stderr?.on('data', chunk => { if (stderr.length < 8_000) stderr += chunk.toString('utf8'); });
    const before = snapshotWorkspace(workspace);
    transport.start();

    return (async () => {
      try {
        // The SDK stdio transport attaches only after the Loader tree settles.
        await new Promise(resolveWait => setTimeout(resolveWait, this.config.readyDelayMs));
        const init = object(await transport.request('initialize', {
          cwd: workspace, provider: this.config.provider, model: this.config.model,
          approvalRequests: true,
        }, this.config.initTimeoutMs)) as unknown as InitializeResult;
        if (text(init?.serverInfo?.name) !== 'deepseek-harness-sdk-runtime') throw new Error('DSH_INVALID_RUNTIME');
        await transport.request('session/working-directory/set', { sessionId, path: workspace });
        await transport.request('session/prompt', { sessionId, contentBlocks: [{ type: 'text', text: buildPrompt(payload) }] });
        await transport.request('session/wait', { sessionId });

        if (ctx.fatal) throw ctx.fatal;
        const result = ctx.finalResult;
        if (!result) throw new Error('MODEL_INVALID_RESPONSE');
        const artifacts = collectNewArtifacts(workspace, before);
        for (const artifact of artifacts) onMessage({ type: 'artifact', ...artifact });
        onMessage({ type: 'result', result });
        return { result, citations: [], artifacts, events: [] };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        onMessage({ type: 'error', error: message });
        throw new Error(stderr.trim() && message === 'TRANSPORT_CLOSED' ? `DSH_EXITED: ${stderr.slice(-1_000)}` : message);
      } finally {
        this.children.delete(taskId);
        await reap(child, transport, this.config.shutdownTimeoutMs);
      }
    })();
  }

  cancel(taskId: string) {
    const entry = this.children.get(taskId);
    if (!entry) return;
    entry.aborting = true;
    void reap(entry.child, entry.transport, this.config.shutdownTimeoutMs);
    this.children.delete(taskId);
  }

  async close() {
    for (const taskId of [...this.children.keys()]) this.cancel(taskId);
  }
}

/** Cooperative shutdown (shutdown → stdin EOF → SIGTERM → SIGKILL). No DSH cancel RPC exists. */
async function reap(child: ChildProcess, transport: RpcLineTransport | undefined, shutdownMs: number) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  try {
    if (transport) {
      const shutdown = transport.request('shutdown', {});
      await Promise.race([shutdown.catch(() => {}), new Promise(resolveDone => setTimeout(resolveDone, shutdownMs))]);
    }
  } catch { /* best effort */ }
  transport?.close();
  child.stdin?.end();
  const exited = () => child.exitCode !== null || child.signalCode !== null;
  for (let i = 0; i < 60 && !exited(); i++) await new Promise(resolveDone => setTimeout(resolveDone, 100));
  if (!exited()) {
    try { child.kill('SIGTERM'); } catch { /* already gone */ }
    for (let i = 0; i < 20 && !exited(); i++) await new Promise(resolveDone => setTimeout(resolveDone, 100));
  }
  if (!exited()) { try { child.kill('SIGKILL'); } catch { /* already gone */ } }
}
