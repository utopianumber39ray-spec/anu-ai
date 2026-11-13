import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { AgentInput, Artifact, AttachmentInput, Bootstrap, Memory, Message, Settings, Task, TaskDetail } from '@anu/shared';

const TOKEN_KEY = 'anu.session';
const URL_KEY = 'anu.api-url';

export function defaultApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `http://${window.location.hostname}:8787`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:8787' : 'http://127.0.0.1:8787';
}

async function getStored(key: string) {
  if (Platform.OS === 'web') return window.localStorage.getItem(key);
  try { return await SecureStore.getItemAsync(key); } catch { return null; }
}

async function setStored(key: string, value: string | null) {
  if (Platform.OS === 'web') {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    return;
  }
  try {
    if (value === null) await SecureStore.deleteItemAsync(key);
    else await SecureStore.setItemAsync(key, value);
  } catch { throw new Error('تعذر حفظ الجلسة بأمان على هذا الجهاز.'); }
}

export function normalizeApiUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('invalid');
    return url.origin;
  } catch {
    throw new Error('أدخل عنوان HTTP أو HTTPS صالحًا دون بيانات دخول.');
  }
}

export class AnuApi {
  token: string | null = null;
  baseUrl = defaultApiUrl();
  private restoration: Promise<Bootstrap> | null = null;

  restore() {
    if (!this.restoration) {
      this.restoration = this.restoreSession().catch(error => {
        this.restoration = null;
        throw error;
      });
    }
    return this.restoration;
  }

  private async restoreSession() {
    this.baseUrl = normalizeApiUrl(await getStored(URL_KEY) ?? defaultApiUrl());
    this.token = await getStored(TOKEN_KEY);
    if (!this.token) return this.createSession('صديق ANU');
    try { return await this.bootstrap(); }
    catch (error) {
      if (!this.token) return this.createSession('صديق ANU');
      throw error;
    }
  }

  async createSession(name: string) {
    const response = await this.request<{ token: string; bootstrap: Bootstrap }>('/v1/session', {
      method: 'POST', body: { name }, authenticated: false,
    });
    this.token = response.token;
    await setStored(TOKEN_KEY, this.token);
    await setStored(URL_KEY, this.baseUrl);
    return response.bootstrap;
  }

  async connect(url: string, name: string) {
    const previousUrl = this.baseUrl;
    const previousToken = this.token;
    this.baseUrl = normalizeApiUrl(url);
    this.token = null;
    try { return await this.createSession(name.trim() || 'صديق ANU'); }
    catch (error) { this.baseUrl = previousUrl; this.token = previousToken; throw error; }
  }

  bootstrap() { return this.request<Bootstrap>('/v1/bootstrap'); }
  agent(id: string) { return this.request<{ agent: import('@anu/shared').Agent; memories: Memory[]; messages: Message[] }>(`/v1/agents/${id}`); }
  messages(agentId: string) { return this.request<{ messages: Message[] }>(`/v1/agents/${agentId}/messages`); }
  createAgent(input: AgentInput) { return this.request<import('@anu/shared').Agent>('/v1/agents', { method: 'POST', body: input }); }
  updateAgent(id: string, input: Partial<AgentInput> & { pinned?: boolean }) {
    return this.request<import('@anu/shared').Agent>(`/v1/agents/${id}`, { method: 'PATCH', body: input });
  }
  duplicateAgent(id: string) { return this.request<import('@anu/shared').Agent>(`/v1/agents/${id}/duplicate`, { method: 'POST' }); }
  archiveAgent(id: string) { return this.request<{ ok: boolean }>(`/v1/agents/${id}/archive`, { method: 'POST' }); }
  createTask(agentId: string, goal: string, attachments: AttachmentInput[] = []) { return this.request<Task>('/v1/tasks', { method: 'POST', body: { agentId, goal, attachments } }); }
  task(id: string) { return this.request<TaskDetail>(`/v1/tasks/${id}`); }
  artifact(id: string) { return this.request<Artifact>(`/v1/artifacts/${id}`); }
  cancelTask(id: string) { return this.request<Task>(`/v1/tasks/${id}/cancel`, { method: 'POST' }); }
  memories(agentId: string) { return this.request<{ memories: Memory[] }>(`/v1/agents/${agentId}/memories`); }
  addMemory(agentId: string, content: string) { return this.request<Memory>(`/v1/agents/${agentId}/memories`, { method: 'POST', body: { content } }); }
  deleteMemory(agentId: string, memoryId: string) { return this.request<{ ok: boolean }>(`/v1/agents/${agentId}/memories/${memoryId}`, { method: 'DELETE' }); }
  updateSettings(settings: Partial<Settings>) { return this.request<Settings>('/v1/settings', { method: 'PATCH', body: settings }); }

  private async request<T>(path: string, options: { method?: string; body?: unknown; authenticated?: boolean } = {}): Promise<T> {
    if (options.authenticated !== false && !this.token) await this.restore();
    const requestToken = this.token;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: options.method ?? 'GET',
        headers: {
          ...(options.body !== undefined ? { 'content-type': 'application/json' } : {}),
          ...(options.authenticated !== false && requestToken ? { authorization: `Bearer ${requestToken}` } : {}),
        },
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
        signal: controller.signal,
      });
      const text = await response.text();
      const data = text ? JSON.parse(text) : {};
      if (!response.ok) {
        if (response.status === 401 && options.authenticated !== false && requestToken && requestToken === this.token) {
          this.token = null;
          this.restoration = null;
          await setStored(TOKEN_KEY, null);
        }
        throw new Error(readError(data.error, response.status));
      }
      return data as T;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw new Error('انتهت مهلة الاتصال بالخادم. تأكد من تشغيله ثم أعد المحاولة.');
      if (error instanceof TypeError) throw new Error(`لا يمكن الوصول إلى الخادم ${this.baseUrl}. تأكد من تشغيله ومن صحة العنوان.`);
      if (error instanceof SyntaxError) throw new Error('رد الخادم غير صالح. تحقق من عنوان واجهة ANU.');
      throw error;
    } finally { clearTimeout(timeout); }
  }
}

function readError(code: unknown, status: number) {
  const messages: Record<string, string> = {
    UNAUTHORIZED: 'انتهت الجلسة. أعد الاتصال من إعدادات الحساب.',
    INVALID_TASK: 'اكتب رسالة أو أرفق ملفًا قبل الإرسال.',
    INVALID_ATTACHMENTS: 'يمكنك إرفاق 10 ملفات كحد أقصى.',
    INVALID_FILE_NAME: 'اسم أحد الملفات غير صالح.',
    INVALID_FILE_CONTENT: 'تعذر قراءة أحد الملفات أو أنه أكبر من 10 ميغابايت.',
    ATTACHMENTS_TOO_LARGE: 'حجم المرفقات الإجمالي أكبر من 25 ميغابايت.',
    FILE_TYPE_NOT_ALLOWED: 'صيغة أحد الملفات غير مدعومة.',
    INVALID_AGENT: 'أدخل اسم الوكيل ودوره.',
    NOT_FOUND: 'هذا العنصر لم يعد متاحًا.',
  };
  return messages[String(code)] ?? (status >= 500 ? 'تعذر على الخادم إكمال الطلب.' : 'تعذر إكمال الطلب. راجع البيانات وحاول مرة أخرى.');
}

export const api = new AnuApi();
