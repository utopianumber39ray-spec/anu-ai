import { useStore } from '../store';

export function startEvents(): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;

  const sync = async () => {
    if (stopped || running) return;
    running = true;
    try {
      const st = useStore.getState();
      await st.loadBots();
      const selected = useStore.getState().selectedBotId;
      if (selected) {
        await useStore.getState().loadRows(selected);
        await useStore.getState().loadRoutines(selected);
        window.dispatchEvent(new CustomEvent('grokbot:event', { detail: { type: 'tasks', botId: selected } }));
      }
      useStore.getState().set({ sseConnected: true });
    } catch {
      useStore.getState().set({ sseConnected: false });
    } finally {
      running = false;
      if (!stopped) timer = setTimeout(sync, 900);
    }
  };

  void sync();
  return () => { stopped = true; clearTimeout(timer); };
}
