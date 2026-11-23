import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Citation } from '@anu/shared';

export interface SandboxArtifact { name: string; mimeType: string; content: string; encoding: 'text' | 'base64' }
export interface SandboxResult {
  result: string;
  artifacts: SandboxArtifact[];
  events: Record<string, unknown>[];
  /** Source chips emitted by the agent run; optional for older runners. */
  citations?: Citation[];
}
export type SandboxMode = 'auto' | 'bubblewrap' | 'process';
export type SandboxMessage = Record<string, unknown> & { type: string };
export type HostCall = (method: string, params: unknown, signal: AbortSignal) => Promise<unknown>;
export interface SandboxWorkspace { userId: string; agentId: string }

export class Sandbox {
  private children = new Map<string, ChildProcess>();
  private cancelled = new Set<string>();
  private timedOut = new Set<string>();
  private aborts = new Map<string, AbortController>();
  readonly mode: 'bubblewrap' | 'process';

  constructor(
    private readonly root: string,
    private readonly timeoutMs = 45_000,
    requestedMode: SandboxMode = 'auto',
  ) {
    mkdirSync(this.root, { recursive: true });
    const available = this.canBubblewrap();
    if (requestedMode === 'bubblewrap' && !available) throw new Error('BUBBLEWRAP_UNAVAILABLE');
    this.mode = requestedMode === 'auto' ? (available ? 'bubblewrap' : 'process') : requestedMode;
  }

  workspace(userId: string, agentId: string) {
    if (!/^[a-z][a-z0-9_-]{1,90}$/i.test(userId) || !/^[a-z][a-z0-9_-]{1,90}$/i.test(agentId)) throw new Error('INVALID_WORKSPACE');
    const root = resolve(this.root);
    const workspace = resolve(root, userId, agentId);
    if (!workspace.startsWith(`${root}/`)) throw new Error('INVALID_WORKSPACE');
    mkdirSync(workspace, { recursive: true });
    return workspace;
  }

  async run(
    taskId: string,
    payload: Record<string, unknown>,
    onMessage: (message: SandboxMessage) => void,
    onHostCall?: HostCall,
    scope?: SandboxWorkspace,
  ): Promise<SandboxResult> {
    if (!/^task_[a-f0-9-]{36}$/.test(taskId)) throw new Error('INVALID_TASK_ID');
    const workspace = scope ? this.workspace(scope.userId, scope.agentId) : resolve(this.root, taskId);
    if (!workspace.startsWith(`${resolve(this.root)}/`)) throw new Error('INVALID_WORKSPACE');
    mkdirSync(workspace, { recursive: true });
    const runner = fileURLToPath(new URL('./runner.mjs', import.meta.url));
    const command = this.command(workspace, runner);
    const child = spawn(command.file, command.args, {
      cwd: workspace,
      env: { PATH: '/usr/bin:/bin', HOME: '/workspace', LANG: 'C.UTF-8' },
      stdio: ['pipe', 'pipe', 'pipe'],
      detached: true,
    });
    const abort = new AbortController();
    this.children.set(taskId, child);
    this.aborts.set(taskId, abort);

    return new Promise<SandboxResult>((resolveRun, reject) => {
      let buffer = '';
      let stderr = '';
      let result: string | null = null;
      let fatal: Error | null = null;
      let settled = false;
      let pending = Promise.resolve();
      const artifacts: SandboxArtifact[] = [];
      const events: Record<string, unknown>[] = [];
      const timer = setTimeout(() => {
        this.timedOut.add(taskId);
        this.cancel(taskId);
      }, this.timeoutMs);
      const send = (message: Record<string, unknown>) => {
        if (!child.stdin.destroyed) child.stdin.write(`${JSON.stringify(message)}\n`);
      };
      const handle = async (message: SandboxMessage) => {
        if (message.type === 'host_call') {
          try {
            const value = onHostCall
              ? await onHostCall(String(message.method), message.args, abort.signal)
              : { error: 'HOST_CALL_DISABLED' };
            send({ type: 'host_result', callId: message.callId, result: value });
          } catch (error) {
            send({ type: 'host_error', callId: message.callId, error: error instanceof Error ? error.message : String(error) });
          }
          return;
        }
        onMessage(message);
        if (message.type === 'event') events.push(message);
        if (message.type === 'artifact') {
          const content = String(message.content ?? '');
          const encoding = message.encoding === 'base64' ? 'base64' : 'text';
          const bytes = encoding === 'base64' ? Buffer.from(content, 'base64') : Buffer.from(content);
          if (bytes.length > 10 * 1024 * 1024 || Buffer.byteLength(content) > 14_000_000) throw new Error('ARTIFACT_TOO_LARGE');
          if (artifacts.length < 12) {
            artifacts.push({ name: String(message.name), mimeType: String(message.mimeType), content, encoding });
          }
        }
        if (message.type === 'result') result = String(message.result ?? '');
        if (message.type === 'error') throw new Error(String(message.error ?? 'TASK_FAILED'));
      };
      const finish = async () => {
        if (settled) return;
        await pending;
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        this.children.delete(taskId);
        this.aborts.delete(taskId);
        const wasCancelled = this.cancelled.delete(taskId);
        const wasTimedOut = this.timedOut.delete(taskId);
        if (wasTimedOut) reject(new Error('TASK_TIMEOUT'));
        else if (wasCancelled) reject(new Error('CANCELLED'));
        else if (fatal) reject(fatal);
        else if (child.exitCode !== 0) reject(new Error(stderr.trim().slice(0, 1000) || 'TASK_FAILED'));
        else if (result === null) reject(new Error('TASK_NO_RESULT'));
        else resolveRun({ result, events, artifacts });
      };
      const fail = (error: Error) => {
        if (!fatal) fatal = error;
        abort.abort();
        this.kill(taskId);
      };
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (chunk: Buffer) => {
        buffer += chunk.toString();
        if (buffer.length > 1_000_000) { fail(new Error('SANDBOX_OUTPUT_LIMIT')); return; }
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.trim()) continue;
          pending = pending.then(() => handle(JSON.parse(line) as SandboxMessage)).catch(fail);
        }
      });
      child.stderr.on('data', chunk => { stderr = `${stderr}${String(chunk)}`.slice(-4000); });
      child.on('error', error => fail(error));
      child.on('close', () => { void finish(); });
      child.stdin.on('error', () => {});
      child.stdin.write(`${JSON.stringify(payload)}\n`);
    });
  }

  cancel(taskId: string) {
    this.cancelled.add(taskId);
    this.aborts.get(taskId)?.abort();
    this.kill(taskId);
  }

  private kill(taskId: string) {
    const child = this.children.get(taskId);
    if (child?.pid) {
      try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); }
    }
    this.children.delete(taskId);
  }

  private canBubblewrap() {
    if (!existsSync('/usr/bin/bwrap') || !existsSync('/usr/bin/prlimit')) return false;
    const probe = spawnSync('/usr/bin/bwrap', [
      '--unshare-all', '--die-with-parent', '--ro-bind', '/usr', '/usr',
      '--ro-bind', '/lib', '/lib', '--ro-bind', '/lib64', '/lib64',
      '--proc', '/proc', '--dev', '/dev', '/usr/bin/true',
    ], { timeout: 3_000, stdio: 'ignore' });
    return probe.status === 0;
  }

  private command(workspace: string, runner: string): { file: string; args: string[] } {
    const nodeArgs = [
      '--max-old-space-size=64', '--permission', '--no-addons', '--disable-proto=throw',
      `--allow-fs-read=${runner}`, `--allow-fs-read=${workspace}`,
      `--allow-fs-write=${workspace}`, runner,
    ];
    if (this.mode === 'process') {
      return existsSync('/usr/bin/prlimit')
        ? { file: '/usr/bin/prlimit', args: ['--as=2147483648', '--cpu=30', '--nproc=4096', '--', process.execPath, ...nodeArgs] }
        : { file: process.execPath, args: nodeArgs };
    }
    const bubblewrap = [
      '--unshare-all', '--die-with-parent', '--new-session',
      '--ro-bind', '/usr', '/usr', '--ro-bind', '/lib', '/lib', '--ro-bind', '/lib64', '/lib64',
      '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp',
      '--bind', workspace, '/workspace', '--chdir', '/workspace',
      '--ro-bind', runner, '/runner.mjs', '--ro-bind', process.execPath, '/node',
      '--setenv', 'HOME', '/workspace', '--setenv', 'PATH', '/usr/bin:/bin',
      '/node', '--max-old-space-size=64', '--permission', '--no-addons', '--disable-proto=throw',
      '--allow-fs-read=/runner.mjs', '--allow-fs-read=/workspace', '--allow-fs-write=/workspace', '/runner.mjs',
    ];
    return {
      file: '/usr/bin/prlimit',
      args: ['--as=2147483648', '--cpu=30', '--nproc=4096', '--', '/usr/bin/bwrap', ...bubblewrap],
    };
  }
}
