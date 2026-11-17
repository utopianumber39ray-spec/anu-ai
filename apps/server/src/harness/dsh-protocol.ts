import { randomUUID } from 'node:crypto';
import type { Readable, Writable } from 'node:stream';

// Type-only copy of the DSH SDK stdio wire contract at pinned commit
// ca33fd6843b205e279c7ccb6cb73a472c78f5760. No runtime dependency on DSH.

export interface RpcFrame {
  jsonrpc: '2.0';
  id?: string;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: { code: number; message: string };
}

export interface InitializeParams {
  cwd: string;
  provider: string;
  model: string;
  approvalRequests?: boolean;
  reasoningEffort?: string;
  maxTokens?: number;
  capabilities?: { userQuestions?: boolean };
}

export interface InitializeResult {
  serverInfo: { name: string; version: string };
}

export interface SessionEvent {
  type: string;
  seq?: number;
  time?: number;
  data?: Record<string, unknown>;
}

export interface SessionEventParams {
  sessionId?: string;
  event?: SessionEvent;
}

export interface SessionStatusParams {
  sessionId?: string;
  status?: string;
}

export interface ApprovalRequestParams {
  sessionId?: string;
  toolName?: string;
  callId?: string;
  reason?: string;
}

export type ApprovalOutcome = 'allowed-once' | 'rejected' | 'cancelled';

type Pending = { resolve: (value: unknown) => void; reject: (error: Error) => void; timer?: NodeJS.Timeout };

/**
 * Newline-delimited JSON-RPC 2.0 over a child's stdout/stdin.
 * DSH reserves stdout for protocol frames; diagnostics go to stderr.
 */
export class RpcLineTransport {
  private buffer = '';
  private readonly pending = new Map<string, Pending>();
  private readonly requestHandlers = new Set<(method: string, params: unknown) => Promise<unknown> | unknown>();
  private readonly notificationHandlers = new Set<(method: string, params: unknown) => void>();
  private closed = false;

  constructor(private readonly output: Writable, private readonly input: Readable) {}

  start() {
    this.input.on('data', chunk => {
      this.buffer += chunk.toString('utf8');
      let index: number;
      while ((index = this.buffer.indexOf('\n')) >= 0) {
        const line = this.buffer.slice(0, index).trim();
        this.buffer = this.buffer.slice(index + 1);
        if (line) this.handleLine(line);
      }
    });
    this.input.on('end', () => this.failAll(new Error('TRANSPORT_CLOSED')));
    this.input.on('error', error => this.failAll(error));
  }

  private handleLine(line: string) {
    let frame: RpcFrame;
    try { frame = JSON.parse(line) as RpcFrame; }
    catch { return; } // DSH ignores malformed lines; so do we.
    if (!frame || frame.jsonrpc !== '2.0') return;

    if (frame.id && frame.method) {
      void this.handleServerRequest(frame);
      return;
    }
    if (frame.id) {
      const pending = this.pending.get(frame.id);
      if (!pending) return;
      this.pending.delete(frame.id);
      if (pending.timer) clearTimeout(pending.timer);
      if (frame.error) pending.reject(new Error(`DSH_RPC_${frame.error.code}: ${frame.error.message}`));
      else pending.resolve(frame.result);
      return;
    }
    if (frame.method) {
      for (const handler of this.notificationHandlers) handler(frame.method, frame.params);
    }
  }

  private async handleServerRequest(frame: RpcFrame) {
    const reply = (body: Record<string, unknown>) => this.write({ jsonrpc: '2.0', id: frame.id, ...body });
    try {
      let result: unknown;
      for (const handler of this.requestHandlers) result = await handler(frame.method!, frame.params);
      if (result === undefined) { reply({ error: { code: -32601, message: 'METHOD_NOT_HANDLED' } }); return; }
      reply({ result });
    } catch (error) {
      reply({ error: { code: -32603, message: error instanceof Error ? error.message : String(error) } });
    }
  }

  onRequest(handler: (method: string, params: unknown) => Promise<unknown> | unknown) {
    this.requestHandlers.add(handler);
    return () => this.requestHandlers.delete(handler);
  }

  onNotification(handler: (method: string, params: unknown) => void) {
    this.notificationHandlers.add(handler);
    return () => this.notificationHandlers.delete(handler);
  }

  request(method: string, params: unknown = {}, timeoutMs?: number): Promise<unknown> {
    if (this.closed) return Promise.reject(new Error('TRANSPORT_CLOSED'));
    const id = `req_${randomUUID().replaceAll('-', '')}`;
    return new Promise((resolve, reject) => {
      const pending: Pending = { resolve, reject };
      if (timeoutMs) {
        pending.timer = setTimeout(() => {
          this.pending.delete(id);
          reject(new Error('DSH_INIT_TIMEOUT'));
        }, timeoutMs);
      }
      this.pending.set(id, pending);
      this.write({ jsonrpc: '2.0', id, method, params });
    });
  }

  private write(frame: RpcFrame) {
    this.output.write(`${JSON.stringify(frame)}\n`);
  }

  private failAll(error: Error) {
    this.closed = true;
    for (const pending of this.pending.values()) {
      if (pending.timer) clearTimeout(pending.timer);
      pending.reject(error);
    }
    this.pending.clear();
  }

  close() { this.failAll(new Error('TRANSPORT_CLOSED')); }
}
