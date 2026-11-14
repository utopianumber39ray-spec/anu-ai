import type { Store } from './db.js';
import type { HostServices } from './host.js';
import { Sandbox } from './harness/sandbox.js';
import { extractLearnedMemories } from './memory.js';

export class Harness {
  private readonly queue: string[] = [];
  private readonly active = new Set<string>();
  private pumping = false;
  private stopping = false;

  constructor(
    private readonly store: Store,
    readonly sandbox: Sandbox,
    private readonly host: HostServices,
    private readonly concurrency = 2,
  ) {}

  recover() {
    this.store.db.prepare("SELECT id,user_id,agent_id,conversation_id FROM tasks WHERE status IN ('queued','running')").all().forEach(row => {
      const detail = 'توقف الخادم قبل اكتمال المهمة. أعد إرسالها عندما تكون جاهزًا.';
      const taskId = String(row.id);
      this.store.event(taskId, 'error', 'انقطع التنفيذ', detail, 'error');
      this.store.updateTask(taskId, 'failed', 'توقف بسبب إعادة تشغيل الخادم', 0, null, detail);
      this.store.addMessage(String(row.user_id), String(row.agent_id ?? ''), taskId, 'agent', detail, String(row.conversation_id));
    });
  }

  async close() {
    this.stopping = true;
    for (const taskId of this.queue) this.finishCancelled(taskId);
    for (const taskId of this.active) this.sandbox.cancel(taskId);
    for (let attempt = 0; attempt < 200 && this.active.size; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    if (this.active.size) throw new Error('SANDBOX_SHUTDOWN_TIMEOUT');
  }

  enqueue(taskId: string) {
    if (this.stopping) throw new Error('SERVER_CLOSED');
    if (this.queue.includes(taskId) || this.active.has(taskId)) return;
    this.queue.push(taskId);
    this.pump();
  }

  cancel(taskId: string) {
    const task = this.store.taskById(taskId);
    if (!task || !['queued', 'running'].includes(task.status)) return;
    this.store.requestCancel(task.userId, task.id);
    if (task.status === 'queued') this.finishCancelled(taskId);
    else this.sandbox.cancel(taskId);
    this.pump();
  }

  private finishCancelled(taskId: string) {
    const task = this.store.taskById(taskId);
    if (!task) return;
    this.queue.splice(0, this.queue.length, ...this.queue.filter(id => id !== taskId));
    this.store.updateTask(taskId, 'cancelled', 'أوقفت المهمة', 0, null, null);
    this.store.event(taskId, 'error', 'تم إيقاف المهمة', 'أوقفت المهمة قبل بدء التنفيذ.', 'error');
    this.store.addMessage(task.userId, task.agentId, taskId, 'agent', 'تم إيقاف المهمة.', task.conversationId);
  }

  private pump() {
    if (this.pumping || this.stopping) return;
    this.pumping = true;
    try {
      while (this.active.size < this.concurrency && this.queue.length) {
        const taskId = this.queue.shift()!;
        const task = this.store.taskById(taskId);
        if (!task || task.status !== 'queued') continue;
        if (task.cancelRequested) { this.finishCancelled(taskId); continue; }
        void this.execute(taskId);
      }
    } finally { this.pumping = false; }
  }

  private async execute(taskId: string) {
    const task = this.store.taskById(taskId);
    if (!task || task.status !== 'queued' || task.cancelRequested) return;
    const agent = this.store.agent(task.userId, task.agentId);
    if (!agent) {
      const detail = 'الوكيل لم يعد متاحًا. اختر وكيلًا آخر وأعد إرسال المهمة.';
      this.store.updateTask(taskId, 'failed', 'تعذر بدء المهمة', 0, null, detail);
      this.store.event(taskId, 'error', 'الوكيل غير متاح', detail, 'error');
      this.store.addMessage(task.userId, task.agentId, taskId, 'agent', detail, task.conversationId);
      return;
    }
    this.active.add(taskId);
    this.store.updateTask(taskId, 'running', 'فهم الهدف', 4);
    this.store.event(taskId, 'step', 'بدأ العمل', `يعمل ${agent.name} على مهمتك الآن.`, 'active');
    try {
      const history = this.store.messages(task.userId, agent.id, task.conversationId)
        .filter(message => message.taskId !== taskId)
        .slice(-16)
        .map(message => ({ role: message.role, content: message.content }));
      const skills = this.store.db.prepare('SELECT name,description,instructions FROM skills WHERE user_id=? AND agent_id=? ORDER BY created_at LIMIT 20')
        .all(task.userId, agent.id).map(row => ({ name: String(row.name), description: String(row.description), instructions: String(row.instructions) }));
      const output = await this.runSandbox(taskId, {
        title: task.title,
        goal: task.goal,
        modelEnabled: this.host.modelEnabled,
        history,
        skills,
        memories: this.store.memories(task.userId, agent.id).map(memory => memory.content),
        attachments: this.store.artifacts(task.userId, taskId).filter(file => file.kind === 'input'),
        agent: {
          name: agent.name, role: agent.role, personality: agent.personality,
          instructions: agent.instructions, tools: agent.tools,
        },
      }, message => {
        if (message.type !== 'event') return;
        this.store.event(taskId, message.kind as 'step', String(message.title), String(message.detail ?? ''), String(message.status ?? 'active') as 'active' | 'done' | 'error');
        this.store.updateTask(taskId, 'running', String(message.currentStep ?? message.title ?? 'يعمل الآن'), Number(message.progress ?? 0));
      }, (method, params, signal) => {
        if (method === 'web_search' && !agent.tools.includes('web')) throw new Error('TOOL_NOT_ALLOWED');
        return this.host.call(method, params, signal);
      });
      for (const artifact of output.artifacts) this.store.addArtifact(task.userId, taskId, artifact.name, artifact.mimeType, artifact.content, 'output');
      this.store.updateTask(taskId, 'completed', 'اكتمل العمل', 100, output.result);
      this.store.addMessage(task.userId, task.agentId, taskId, 'agent', output.result, task.conversationId);
      void extractLearnedMemories({ store: this.store, host: this.host, userId: task.userId, agentId: task.agentId, taskId, conversationId: task.conversationId })
        .catch(error => console.warn('ANU_MEMORY_LEARNING_FAILED', error instanceof Error ? error.message : String(error)));
    } catch (error) {
      const current = this.store.taskById(taskId);
      const cancelled = Boolean(current?.cancelRequested) || error instanceof Error && error.message === 'CANCELLED';
      if (!cancelled) console.error('ANU_TASK_ERROR', taskId, error);
      const detail = cancelled ? 'أوقفت المهمة بناءً على طلبك.' : friendlyError(error);
      this.store.updateTask(taskId, cancelled ? 'cancelled' : 'failed', cancelled ? 'أوقفت المهمة' : 'تعذر إكمال المهمة', cancelled ? 0 : 100, null, cancelled ? null : detail);
      this.store.event(taskId, 'error', cancelled ? 'تم إيقاف المهمة' : 'تعذر إكمال المهمة', detail, 'error');
      this.store.addMessage(task.userId, task.agentId, taskId, 'agent', cancelled ? 'تم إيقاف المهمة.' : 'تعذر إكمال المهمة. يمكنك إعادة المحاولة.', task.conversationId);
    } finally {
      this.active.delete(taskId);
      this.pump();
    }
  }

  private async runSandbox(...args: Parameters<Sandbox['run']>): ReturnType<Sandbox['run']> {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.sandbox.run(...args);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!message.includes('Creating new namespace failed: Resource temporarily unavailable') || attempt === 4) throw error;
        await new Promise(resolve => setTimeout(resolve, 250 * (attempt + 1)));
      }
    }
    throw new Error('SANDBOX_RETRY_EXHAUSTED');
  }
}

function friendlyError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes('Creating new namespace failed: Resource temporarily unavailable')) return 'تعذر بدء المساحة المعزولة بسبب ضغط مؤقت على موارد الخادم. أعد المحاولة بعد قليل.';
  if (message === 'TASK_TIMEOUT') return 'انتهت المهلة قبل اكتمال المهمة. جرّب طلبًا أقصر.';
  if (message === 'MODEL_NOT_CONFIGURED') return 'النموذج غير مهيأ على الخادم.';
  if (message === 'WEB_NOT_CONFIGURED') return 'البحث غير مهيأ على هذا الخادم.';
  if (message === 'MODEL_MAX_STEPS') return 'تجاوزت المهمة الحد الأقصى لخطوات النموذج.';
  return 'لم يكتمل التنفيذ. حاول مرة أخرى أو قسّم طلبك.';
}
