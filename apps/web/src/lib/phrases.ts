import type { ActivityKind, LiveState, Row } from '@shared/types';

const PHRASES: Record<string, string[]> = {
  thinking: ['أفكر في الأمر', 'أراجع التفاصيل', 'أرتب الصورة الكاملة'],
  working: ['أنجز المهمة', 'أحرز تقدماً', 'أعمل على طلبك', 'أتولى الأمر', 'أكمل خطوة بخطوة'],
  searching_web: ['أبحث في الويب'], reading_web: ['أقرأ ما وجدت'], browsing_web: ['أتنقل بين الصفحات'],
  reading_file: ['أقرأ الملف'], drafting_file: ['أكتب المسودة'], organizing_files: ['أنظم الملفات'],
  on_your_computer: ['أعمل على حاسوبك'], on_its_computer: ['أعمل على الحاسوب'], running_commands: ['أشغل بعض الأوامر'],
  waiting_on_command: ['أنتظر النتائج'], coding: ['أكتب بعض التعليمات البرمجية'], generating_photo: ['أرسم صورة'],
  generating_video: ['أنشئ مقطعاً'], messaging_assistant: ['أراجع بوتاً آخر'], messaging: ['أرسل رسالة'],
  connecting_app: ['أعمل في تطبيق مرتبط'], waiting_for_you: ['أحتاج إلى إجابتك'], checking_usage: ['أتحقق من استخدامك'], remembering: ['أسجل ملاحظة عن ذلك'],
};

/** Human-readable labels for tool names — never show raw snake_case in the UI. */
const TOOL_LABELS: Record<string, string> = {
  search_web: 'يبحث في الويب',
  read_file: 'يقرأ الملف',
  create_file: 'ينشئ ملفاً',
  write_file: 'يكتب الملف',
  edit_file: 'يعدّل الملف',
  run_command: 'يشغّل أمراً',
  generate_image: 'ينشئ صورة',
  generate_video: 'ينشئ مقطعاً',
  schedule_task: 'يجدول مهمة',
  connect_app: 'يربط تطبيقاً',
  send_message: 'يرسل رسالة',
  remember: 'يسجّل ملاحظة',
  check_usage: 'يتحقق من الاستخدام',
};
const nice = (s?: string) => !!s && !/[_]/.test(s) && !/^[a-z0-9-]+$/.test(s);

export function activityPhrase(live: LiveState, rows: Row[]): string {
  const a = live.activity;
  if (!a) return live.awaiting ? 'أحتاج إلى إجابتك' : 'أعمل على طلبك';
  const kind = a.kind as ActivityKind;
  if (kind === 'messaging_named') {
    const running = [...rows].reverse().find((r) => r.body.type === 'tool-call' && r.body.status === 'running');
    const args = running?.body.type === 'tool-call' ? (running.body.args as Record<string, unknown> | undefined) : undefined;
    const name = typeof args?.bot_name === 'string' ? args.bot_name : nice(a.detail) ? a.detail : null;
    return name ? `أتواصل مع ${name}` : 'أراجع بوتاً آخر';
  }
  if (kind === 'connecting_service') return nice(a.detail) ? `أعمل في ${a.detail}` : 'أعمل في تطبيق مرتبط';
  if (nice(a.detail)) return a.detail!;
  const list = PHRASES[kind] ?? PHRASES.working;
  return list[0];
}

/** Translate a raw tool name into a short Arabic phrase, or return null if unknown. */
export function toolLabel(toolName: string): string | null {
  return TOOL_LABELS[toolName] ?? null;
}
