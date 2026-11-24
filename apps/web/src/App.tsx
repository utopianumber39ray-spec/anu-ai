import { useEffect, useRef } from 'react';
import { startEvents } from './lib/events';
import { useStore } from './store';
import { ChatView } from './components/ChatView';
import { ComputerViewer } from './components/ComputerViewer';
import { DetailsPanel } from './components/DetailsPanel';
import { Sidebar } from './components/Sidebar';
import { SignIn } from './components/SignIn';
import { ConnectAppsModal } from './components/modals/ConnectAppsModal';
import { CreateBotModal } from './components/modals/CreateBotModal';
import { ConfigLayer } from './components/config/ConfigLayer';
import { TasksView } from './components/config/TasksView';
import { ConversationsView } from './components/ConversationsView';
import { AccountView } from './components/AccountView';
import { useConfigUI } from './configStore';
import { mobilePreview, useMobileLayout } from './lib/mobileLayout';
import { useMediaQuery } from './lib/useMediaQuery';

function Shell() {
  const detailsOpen = useStore((s) => s.detailsOpen);
  const modal = useStore((s) => s.modal);
  const viewerOpen = useStore((s) => s.viewerOpen);
  const mobileChatOpen = useStore((s) => s.mobileChatOpen);
  const mobile = useMobileLayout();
  // Tablets in the single-pane layout keep the open conversation. Only a phone
  // falls back to the roster; crossing back up restores the chat.
  const phone = useMediaQuery('(max-width: 600px)') || mobilePreview;
  const wasPhone = useRef(phone);
  const collapsed = useStore((s) => s.sidebarCollapsed) && !mobile;
  const selectedBot = useStore((s) => s.bots.find((bot) => bot.id === s.selectedBotId));
  const hasBot = !!selectedBot;
  const view = useConfigUI((s) => s.view);
  useEffect(() => {
    if (phone && !wasPhone.current) useStore.getState().closeMobileChat();
    else if (!phone && wasPhone.current && mobile && hasBot && view === 'chat') useStore.getState().openMobileChat();
    wasPhone.current = phone;
  }, [phone, mobile, hasBot, view]);

  useEffect(() => {
    const st = useStore.getState();
    st.loadBots().catch(console.error);
    st.loadComputer().catch(console.error);
    const stop = startEvents();
    // OAuth popups post back here; refresh connection-dependent views and the open transcript.
    const onMsg = (e: MessageEvent) => {
      if ((e.data as { type?: string })?.type !== 'grokbot-connected') return;
      const s = useStore.getState();
      s.set({ connectionsVersion: s.connectionsVersion + 1 });
      if (s.selectedBotId) s.loadRows(s.selectedBotId).catch(() => {});
    };
    window.addEventListener('message', onMsg);
    return () => { stop(); window.removeEventListener('message', onMsg); };
  }, []);

  // Global shortcuts: ⌘K search, ⌘B sidebar, ⇧⌘, details, ⌘N new bot.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const st = useStore.getState();
      const key = e.key.toLowerCase();
      if (key === 'k') {
        e.preventDefault();
        const input = document.querySelector<HTMLInputElement>('.sidebar__search input');
        if (input) input.focus();
        else { document.querySelector<HTMLElement>('.sidebar__search-toggle')?.click(); window.setTimeout(() => document.querySelector<HTMLInputElement>('.sidebar__search input')?.focus(), 0); }
      }
      else if (key === 'b') { e.preventDefault(); st.set({ sidebarCollapsed: !st.sidebarCollapsed }); }
      else if (e.shiftKey && (key === ',' || key === '<')) { e.preventDefault(); st.set({ detailsOpen: !st.detailsOpen }); }
      else if (key === ',') { e.preventDefault(); useConfigUI.getState().openAppSettings(); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  return (
    <div className={`app${mobile ? ' is-mobile-layout' : ''}${mobilePreview ? ' is-mobile-preview' : ''}${collapsed ? ' is-sidebar-collapsed' : ''}${mobileChatOpen || view === 'tasks' || view === 'conversations' || view === 'account' ? ' is-mobile-chat-open' : ''}${detailsOpen && hasBot && view === 'chat' ? ' has-details' : ''}`}>
      <Sidebar />
      {view === 'tasks' ? <TasksView /> : view === 'conversations' ? <ConversationsView /> : view === 'account' ? <AccountView /> : <ChatView />}
      {detailsOpen && hasBot && view === 'chat' && <DetailsPanel />}
      {modal === 'create' && <CreateBotModal />}
      {modal === 'apps' && <ConnectAppsModal />}
      {viewerOpen && <ComputerViewer />}
      <ConfigLayer />
    </div>
  );
}

export function App() {
  const authChecked = useStore((s) => s.authChecked);
  const user = useStore((s) => s.user);
  useEffect(() => { useStore.getState().checkAuth(); }, []);
  if (!authChecked) return <div className="boot" />;
  return user ? <Shell /> : <SignIn />;
}
