const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export const clock = (ts: number) => new Date(ts).toLocaleTimeString('ar', { hour: 'numeric', minute: '2-digit' });

export function dividerLabel(ts: number, now = Date.now()): string {
  const d = new Date(ts);
  const today = new Date(now);
  const yesterday = new Date(now - 86_400_000);
  if (sameDay(d, today)) return `اليوم ${clock(ts)}`;
  if (sameDay(d, yesterday)) return `أمس ${clock(ts)}`;
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
  if (d.getFullYear() !== today.getFullYear()) options.year = 'numeric';
  return `${d.toLocaleDateString('ar', options)} ${clock(ts)}`;
}

export function elapsed(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  if (seconds < 60) return `${seconds} ث`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} د`;
  return `${Math.floor(minutes / 60)} س ${minutes % 60} د`;
}

export function relativeShort(ts: number, now = Date.now()): string {
  const seconds = (now - ts) / 1000;
  if (seconds < 60) return 'الآن';
  if (seconds < 3600) return `منذ ${Math.floor(seconds / 60)} د`;
  if (seconds < 86400) return `منذ ${Math.floor(seconds / 3600)} س`;
  if (seconds < 172800) return 'أمس';
  return `منذ ${Math.floor(seconds / 86400)} يوم`;
}
