import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Agent, AgentInput, AttachmentInput, Bootstrap, Settings, TaskDetail } from '@anu/shared';
import { api } from '../lib/api';

type AppContextValue = {
  bootstrap: Bootstrap | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  submitTask: (agentId: string, goal: string, attachments?: AttachmentInput[]) => Promise<TaskDetail>;
  updateSettings: (settings: Partial<Settings>) => Promise<void>;
  saveAgent: (id: string | null, input: AgentInput & { pinned?: boolean }) => Promise<Agent>;
  connect: (url: string, name: string) => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [bootstrap, setBootstrap] = useState<Bootstrap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const next = api.token ? await api.bootstrap() : await api.restore();
      if (mounted.current) { setBootstrap(next); setError(null); }
    } catch (reason) {
      if (mounted.current) setError(reason instanceof Error ? reason.message : 'تعذر تحديث البيانات.');
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void api.restore().then(next => { if (mounted.current) { setBootstrap(next); setError(null); } })
      .catch(reason => { if (mounted.current) setError(reason instanceof Error ? reason.message : 'تعذر بدء التطبيق.'); })
      .finally(() => { if (mounted.current) setLoading(false); });
    return () => { mounted.current = false; };
  }, []);

  const value = useMemo<AppContextValue>(() => ({
    bootstrap, loading, error, refresh,
    submitTask: async (agentId, goal, attachments = []) => {
      const task = await api.createTask(agentId, goal, attachments);
      await refresh();
      return api.task(task.id);
    },
    updateSettings: async settings => {
      const next = await api.updateSettings(settings);
      setBootstrap(current => current ? { ...current, settings: next } : current);
    },
    saveAgent: async (id, input) => {
      const agent = id ? await api.updateAgent(id, input) : await api.createAgent(input);
      await refresh();
      return agent;
    },
    connect: async (url, name) => {
      setLoading(true);
      try { setBootstrap(await api.connect(url, name)); setError(null); }
      catch (reason) { setError(reason instanceof Error ? reason.message : 'تعذر الاتصال.'); throw reason; }
      finally { setLoading(false); }
    },
  }), [bootstrap, loading, error, refresh]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('AppProvider is missing');
  return context;
}
