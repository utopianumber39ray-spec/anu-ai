import { Sandbox, type HostCall, type SandboxMessage, type SandboxResult, type SandboxWorkspace } from './sandbox.js';

/** The exact vocabulary Harness already understands, independent of the implementation. */
export type AgentResult = SandboxResult;
export type AgentMessage = SandboxMessage;
export type AgentHostCall = HostCall;
export type AgentWorkspace = SandboxWorkspace;
export type AgentRunArgs = Parameters<Sandbox['run']>;

/**
 * Boundary between ANU orchestration (Harness) and the subsystem that actually
 * drives a model turn. Both the local runner and DeepSeek Harness implement it;
 * the React UI and the HTTP contracts never see which one is active.
 */
export interface AgentEngine {
  /** Reported in /health and bootstrap().runtime.mode. */
  readonly mode: string;
  /** Must reuse the existing per-user/per-agent filesystem fence. */
  workspace(userId: string, agentId: string): string;
  run(...args: AgentRunArgs): Promise<AgentResult>;
  cancel(taskId: string): void;
  close(): Promise<void>;
}

/** Wraps the existing sandbox runner without changing its behaviour. */
export class CurrentEngine implements AgentEngine {
  constructor(private readonly sandbox: Sandbox) {}

  get mode() { return this.sandbox.mode; }

  workspace(userId: string, agentId: string) {
    return this.sandbox.workspace(userId, agentId);
  }

  run(...args: AgentRunArgs) {
    return this.sandbox.run(...args);
  }

  cancel(taskId: string) {
    this.sandbox.cancel(taskId);
  }

  async close() {
    // The sandbox owns no long-lived state; Harness drains active tasks itself.
  }
}
