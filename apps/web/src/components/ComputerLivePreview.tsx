import { useEffect, useState } from 'react';
import type { Bot } from '@shared/types';
import { useStore } from '../store';
import { Icon } from './Icon';

export function ComputerLivePreview({ bot }: { bot: Bot }) {
  const computer = useStore(state => state.computer);
  const set = useStore(state => state.set);
  const [shot, setShot] = useState<string | null>(null);
  const running = computer?.status === 'running';

  useEffect(() => {
    if (!running) return;
    let alive = true;
    let current: string | null = null;
    const load = async () => {
      try {
        const response = await fetch(`/api/bots/${bot.id}/screenshot`, { credentials: 'include', cache: 'no-store' });
        if (!response.ok) return;
        const url = URL.createObjectURL(await response.blob());
        if (!alive) { URL.revokeObjectURL(url); return; }
        if (current) URL.revokeObjectURL(current);
        current = url;
        setShot(url);
      } catch { /* keep the last real frame */ }
    };
    void load();
    const timer = setInterval(() => void load(), 4000);
    return () => { alive = false; clearInterval(timer); if (current) URL.revokeObjectURL(current); };
  }, [bot.id, running]);

  if (!running) return null;
  return <button type="button" className="computer-live" onClick={() => set({ viewerOpen: true })} aria-label={`فتح شاشة حاسوب ${bot.name}`}>
    <span className="computer-live__screen">{shot ? <img src={shot} alt={`الشاشة الحالية لحاسوب ${bot.name}`} /> : <Icon name="monitor" size={28} opacity={0.6} />}</span>
    <span className="computer-live__copy"><b>شاشة الحاسوب</b><span>يعمل الآن · مشاهدة فقط</span></span>
    <Icon name="expand" size={16} opacity={0.6} />
  </button>;
}
