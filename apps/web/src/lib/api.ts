import type { Bot, ComputerState, LiveState, Routine, Row, Toolkit, User } from '@shared/types';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const ERROR_LABELS: Record<string, string> = {
  'Bot not found': 'لم يتم العثور على البوت',
  'Conversation not found': 'لم يتم العثور على المحادثة',
  'Skill not found': 'لم يتم العثور على المهارة',
  'Routine not found': 'لم يتم العثور على المهمة المجدولة',
  'File not found': 'لم يتم العثور على الملف',
  'Google sign-in is not configured; use email sign-in.': 'تسجيل الدخول عبر Google غير مهيأ؛ استخدم البريد الإلكتروني.',
  'Voice chat is not configured in ANU.': 'المحادثة الصوتية غير مهيأة في ANU.',
  'Voice preview is not configured in ANU.': 'معاينة الصوت غير مهيأة في ANU.',
  'Dictation is not configured in ANU.': 'الإملاء الصوتي غير مهيأ في ANU.',
  'Group chats are not available in ANU yet.': 'المحادثات الجماعية غير متاحة في ANU بعد.',
  'External app connections are not configured in ANU.': 'اتصالات التطبيقات الخارجية غير مهيأة في ANU.',
};
export const errorMessage = (message: string) => ERROR_LABELS[message] ?? message;

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'include',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = ((await res.json()) as { error?: string }).error ?? msg; } catch { /* not json */ }
    throw new ApiError(res.status, errorMessage(msg));
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface AppsResponse { apps: Toolkit[]; connected: string[]; categories: string[]; total: number }
export interface ConversationSummary { id: string; title: string; createdAt: number; lastMessageAt: number; active: boolean }
export interface AttachmentInput { name: string; mimeType: string; base64: string }

export interface RoomMember { id: string; name: string; label: string; avatarShape: string; avatarColor: string }

export const api = {
  me: () => req<{ user: User | null; devLogin: boolean }>('GET', '/auth/me'),
  devLogin: (email: string, name?: string) => req<{ ok: true }>('POST', '/auth/dev', { email, name }),
  logout: () => req<{ ok: true }>('POST', '/auth/logout'),

  bots: () => req<{ bots: Bot[]; live: LiveState[] }>('GET', '/bots'),
  createBot: (b: Pick<Bot, 'name' | 'description' | 'avatarShape' | 'avatarColor' | 'mode'>) => req<{ bot: Bot }>('POST', '/bots', b),
  markRead: (id: string) => req<{ ok: true }>('POST', `/bots/${id}/read`),
  rows: (id: string) => req<{ generation: number; conversationId: string; rows: Row[] }>('GET', `/bots/${id}/rows`),
  send: (id: string, text: string, attachments: AttachmentInput[] = []) => req<{ row: Row }>('POST', `/bots/${id}/messages`, { text, attachments }),
  interrupt: (id: string) => req<{ ok: true }>('POST', `/bots/${id}/interrupt`),
  fresh: (id: string) => req<{ ok: true }>('POST', `/bots/${id}/fresh`),
  conversations: (id: string) => req<{ conversations: ConversationSummary[] }>('GET', `/bots/${id}/conversations`),
  selectConversation: (id: string, conversationId: string) => req<{ ok: true }>('POST', `/bots/${id}/conversations/${conversationId}`, {}),

  approve: (approvalId: string, decision: 'allow' | 'always' | 'deny') => req<{ ok: true }>('POST', `/approvals/${approvalId}`, { decision }),
  answer: (id: string, seq: number, answer: string) => req<{ ok: true }>('POST', `/bots/${id}/cards/${seq}/answer`, { answer }),
  dismiss: (id: string, seq: number) => req<{ ok: true }>('POST', `/bots/${id}/cards/${seq}/dismiss`),

  routines: (id: string) => req<{ routines: Routine[] }>('GET', `/bots/${id}/routines`),
  setRoutine: (rid: string, enabled: boolean) => req<{ routine: Routine }>('PATCH', `/routines/${rid}`, { enabled }),

  computer: () => req<{ computer: ComputerState }>('GET', '/computer'),
  ensureComputer: () => req<{ computer: ComputerState }>('POST', '/computer/ensure'),

  apps: (search = '', category = '') => req<AppsResponse>('GET', `/apps?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`),
  connect: (slug: string, botId?: string, seq?: number) => req<{ redirectUrl: string }>('POST', `/apps/${slug}/connect`, { botId, seq }),
  disconnect: (slug: string) => req<{ ok: true }>('DELETE', `/apps/${slug}`),

  roomMembers: (id: string) => req<{ members: RoomMember[] }>('GET', `/rooms/${id}/members`),
  setRoomMembers: (id: string, botIds: string[]) => req<{ ok: true; members: string[] }>('PUT', `/rooms/${id}/members`, { botIds }),
  createRoom: (name: string, botIds: string[]) => req<{ id: string }>('POST', '/rooms', { name, botIds }),
};

/** Open a Composio redirect in a centered popup. */
export function openPopup(url: string) {
  const w = 520, h = 680;
  const left = window.screenX + (window.outerWidth - w) / 2;
  const top = window.screenY + (window.outerHeight - h) / 2;
  return window.open(url, 'grokbot-connect', `width=${w},height=${h},left=${left},top=${top}`);
}
