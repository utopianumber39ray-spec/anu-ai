import { REACTION_EMOJIS, type ReactionEmoji } from '@anu/shared';
import type { Store } from './db.js';
import type { HostServices } from './host.js';
import type { AgentEngine, AgentMessage, AgentRunArgs } from './harness/engine.js';
import { extractLearnedMemories } from './memory.js';
import { createRoutine } from './routines.js';

export class Harness {
  private readonly queue: string[] = [];
  private readonly active = new Set<string>();
  private pumping = false;
  private stopping = false;

  constructor(
    private readonly store: Store,
    readonly engine: AgentEngine,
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
    for (const taskId of this.active) this.engine.cancel(taskId);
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
    else this.engine.cancel(taskId);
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
      const conversationMessages = this.store.messages(task.userId, agent.id, task.conversationId);
      const history = conversationMessages
        .filter(message => message.taskId !== taskId)
        .slice(-16)
        .map(message => ({ role: message.role, content: message.content, id: message.id }));
      const currentMessage = conversationMessages.find(message => message.taskId === taskId && message.role === 'user');
      const repliedTo = currentMessage?.replyTo ? this.store.message(task.userId, currentMessage.replyTo) : null;
      const reactable = conversationMessages.slice(-12).map(message => ({ id: message.id, role: message.role, content: message.content }));
      const skills = this.store.db.prepare('SELECT name,description,instructions FROM skills WHERE user_id=? AND agent_id=? ORDER BY created_at LIMIT 20')
        .all(task.userId, agent.id).map(row => ({ name: String(row.name), description: String(row.description), instructions: String(row.instructions) }));
      if (task.mode === 'goal' && !this.host.modelEnabled) throw new Error('MODEL_NOT_CONFIGURED');
      const payload = {
        title: task.title,
        goal: task.goal,
        modelEnabled: this.host.modelEnabled,
        history,
        reactable,
        replyContext: repliedTo ? { role: repliedTo.role, text: repliedTo.content.slice(0, 300) } : null,
        skills,
        memories: this.store.memories(task.userId, agent.id).map(memory => memory.content),
        attachments: this.store.artifacts(task.userId, taskId).filter(file => file.kind === 'input'),
        agent: {
          name: agent.name, role: agent.role, personality: agent.personality,
          instructions: agent.instructions, tools: agent.tools,
        },
      };
      const onEvent = (message: AgentMessage) => {
        if (message.type !== 'event') return;
        this.store.event(taskId, message.kind as 'step', String(message.title), String(message.detail ?? ''), String(message.status ?? 'active') as 'active' | 'done' | 'error');
        this.store.updateTask(taskId, 'running', String(message.currentStep ?? message.title ?? 'يعمل الآن'), Number(message.progress ?? 0));
      };
      const onHostCall = (method: string, params: unknown, signal: AbortSignal) => {
        if (method === 'web_search' && !agent.tools.includes('web')) throw new Error('TOOL_NOT_ALLOWED');
        if (method === 'react_to_message') {
          const args = params as { messageId?: unknown; emoji?: unknown };
          const messageId = String(args.messageId ?? '');
          const emoji = String(args.emoji ?? '');
          if (!(REACTION_EMOJIS as readonly string[]).includes(emoji)) throw new Error('INVALID_REACTION');
          return Promise.resolve(this.store.addAgentReaction(task.userId, task.agentId, task.conversationId, messageId, emoji as ReactionEmoji));
        }
        if (method === 'schedule_task') {
          if (!agent.tools.includes('planner')) throw new Error('TOOL_NOT_ALLOWED');
          return Promise.resolve(createRoutine(this.store, task.userId, agent.id, params as Parameters<typeof createRoutine>[3]));
        }
        return this.host.call(method, params, signal);
      };
      const maxAttempts = task.mode === 'goal' ? task.maxGoalAttempts : 1;
      let previousResult = '';
      let finalResult = '';
      let finalCitations: { url: string; title?: string }[] = [];
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (this.store.taskById(taskId)?.cancelRequested) throw new Error('CANCELLED');
        if (task.mode === 'goal') {
          this.store.updateGoalAttempt(taskId, attempt);
          this.store.event(taskId, 'step', `المحاولة ${attempt} من ${maxAttempts}`, 'ينفذ الوكيل الهدف ثم يراجع اكتماله.', 'active');
        }
        const output = await this.runSandbox(taskId, { ...payload, previousResult }, onEvent, onHostCall, { userId: task.userId, agentId: agent.id });
        for (const artifact of output.artifacts) this.store.addArtifact(task.userId, taskId, artifact.name, artifact.mimeType, artifact.content, 'output', artifact.encoding);
        finalResult = output.result;
        finalCitations = output.citations ?? [];
        if (task.mode !== 'goal') break;
        const review = await this.runSandbox(taskId, { ...payload, goalReview: true, previousResult: output.result, confirmedArtifacts: output.artifacts, history: [], skills: [], memories: [], attachments: [] }, () => {}, onHostCall, { userId: task.userId, agentId: agent.id });
        const verdict = JSON.parse(review.result) as { complete: boolean; reason: string };
        this.store.event(taskId, 'step', verdict.complete ? 'تحقق الهدف' : `لم تكتمل المحاولة ${attempt}`, verdict.reason, verdict.complete ? 'done' : 'active');
        if (verdict.complete) break;
        previousResult = output.result;
        if (attempt === maxAttempts) throw new Error(`GOAL_ATTEMPTS_EXHAUSTED:${verdict.reason}`);
      }
      this.store.addMessage(task.userId, task.agentId, taskId, 'agent', finalResult, task.conversationId, null, finalCitations);
      this.store.updateTask(taskId, 'completed', 'اكتمل العمل', 100, finalResult);
      void extractLearnedMemories({ store: this.store, host: this.host, userId: task.userId, agentId: task.agentId, taskId, conversationId: task.conversationId })
        .catch(error => console.warn('ANU_MEMORY_LEARNING_FAILED', error instanceof Error ? error.message : String(error)));
    } catch (error) {
      const current = this.store.taskById(taskId);
      const cancelled = Boolean(current?.cancelRequested) || error instanceof Error && error.message === 'CANCELLED';
      if (!cancelled) console.error('ANU_TASK_ERROR', taskId, error);
      const detail = cancelled ? 'أوقفت المهمة بناءً على طلبك.' : friendlyError(error);
      this.store.updateTask(taskId, cancelled ? 'cancelled' : 'failed', cancelled ? 'أوقفت المهمة' : 'تعذر إكمال المهمة', cancelled ? 0 : 100, null, cancelled ? null : detail);
      this.store.event(taskId, 'error', cancelled ? 'تم إيقاف المهمة' : 'تعذر إكمال المهمة', detail, 'error');
      this.store.addMessage(task.userId, task.agentId, taskId, 'agent', detail, task.conversationId);
    } finally {
      this.active.delete(taskId);
      this.pump();
    }
  }

  private async runSandbox(...args: AgentRunArgs): Promise<Awaited<ReturnType<AgentEngine['run']>>> {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.engine.run(...args);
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
  if (message === 'TASK_TIMEOUT') return 'استغرقت المهمة وقتاً أطول من الحد الأقصى. يمكنك متابعة النتيجة أو طلب استكمالها في رسالة جديدة.';
  if (message === 'MODEL_REQUEST_TIMEOUT') return 'تأخر النموذج في الرد. أعد المحاولة بعد قليل؛ لم تنقطع محادثتك.';
  if (message === 'SEARCH_REQUEST_TIMEOUT') return 'تأخر البحث أكثر من المتوقع. أعد المحاولة أو اطلب الإجابة دون بحث.';
  if (message === 'MODEL_NOT_CONFIGURED') return 'النموذج غير مهيأ على الخادم.';
  if (message === 'WEB_NOT_CONFIGURED') return 'البحث غير مهيأ على هذا الخادم.';
  if (message === 'MODEL_MAX_STEPS') return 'تجاوزت المهمة الحد الأقصى لخطوات النموذج.';
  if (message.startsWith('GOAL_ATTEMPTS_EXHAUSTED:')) return `بلغ الهدف الحد الأقصى البالغ 12 محاولة دون تحققه. آخر مراجعة: ${message.slice(24) || 'لم يؤكد النموذج اكتمال الهدف.'}`;
  return 'لم يكتمل التنفيذ. حاول مرة أخرى أو قسّم طلبك.';
}
