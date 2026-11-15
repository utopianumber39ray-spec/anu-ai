import { memo, useCallback, useState } from 'react';
import { useConfigUI } from '../configStore';
import { TasksIsland } from './config/TasksView';
import type { Bot } from '@shared/types';
import { BotAvatarFor } from '../avatar/BotAvatar';
import { displayName, useStore } from '../store';
import { api } from '../lib/api';
import { useMobileLayout } from '../lib/mobileLayout';
import { Icon } from './Icon';
import { Menu } from './Menu';

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

function previewFor(bot: Bot, running: boolean, awaiting: string | null) {
  if (awaiting) return `Waiting for you: ${awaiting}`;
  if (running && !bot.lastPreview) return 'Working…';
  return bot.lastPreview ?? 'No messages yet';
}

const BotRow = memo(function BotRow({ bot, selected, running, awaiting, onSelect }: { bot: Bot; selected: boolean; running: boolean; awaiting: string | null; onSelect: (id: string) => void }) {
  return (
    <button type="button" className={`bot-row${selected ? ' is-selected' : ''}`} onClick={() => onSelect(bot.id)} aria-current={selected || undefined}>
      <span className="bot-row__avatar">
        <BotAvatarFor bot={bot} size={36} />
        {(running || awaiting || bot.unread > 0) && (
          <span className={`status-dot ${awaiting ? 'is-attention' : running ? 'is-working' : 'is-unread'}`} aria-label={awaiting ? 'Needs attention' : running ? 'Working' : 'Unread activity'} />
        )}
      </span>
      <span className="bot-row__text">
        <span className="bot-row__name">{displayName(bot)}</span>
        <span className="bot-row__preview">{previewFor(bot, running, awaiting)}</span>
      </span>
    </button>
  );
});

function AccountControl({ mobile = false }: { mobile?: boolean }) {
  const user = useStore((s) => s.user);
  const setModal = useStore((s) => s.setModal);
  const [open, setOpen] = useState(false);
  const logout = async () => { await api.logout().catch(() => {}); location.reload(); };
  return (
    <div className="account">
      <button type="button" className="account__btn" onClick={() => setOpen(!open)} aria-label="Account settings" aria-haspopup="menu" aria-expanded={open} title={user?.email}>
        <span className="account__initials">{initials(user?.name ?? user?.email ?? '')}</span>
        {!mobile && <span className="account__name">{user?.name ?? user?.email}</span>}
      </button>
      {open && (
        <Menu
          placement={mobile ? 'below' : 'above'}
          align="left"
          onClose={() => setOpen(false)}
          items={[
            { label: 'Settings', hint: '⌘,', onSelect: () => useConfigUI.getState().openAppSettings(mobile ? 'menu' : 'general') },
            { label: 'Connect apps', onSelect: () => setModal('apps') },
            { label: 'Log out', danger: true, onSelect: logout },
          ]}
        >
          <div className="menu__header">{user?.email}</div>
        </Menu>
      )}
    </div>
  );
}

export function Sidebar() {
  const bots = useStore((s) => s.bots);
  const live = useStore((s) => s.live);
  const storeSelectedBotId = useStore((s) => s.selectedBotId);
  const inTasks = useConfigUI((s) => s.view === 'tasks');
  const selectedBotId = inTasks ? null : storeSelectedBotId;
  const mobile = useMobileLayout();
  const collapsed = useStore((s) => s.sidebarCollapsed) && !mobile;
  const set = useStore((s) => s.set);
  const storeSelectBot = useStore((s) => s.selectBot);
  const openMobileChat = useStore((s) => s.openMobileChat);
  const selectBot = useCallback((id: string) => { useConfigUI.getState().setView('chat'); storeSelectBot(id); openMobileChat(); }, [storeSelectBot, openMobileChat]);
  const setModal = useStore((s) => s.setModal);
  const view = useConfigUI((s) => s.view);

  const primary = bots.find((b) => b.isPrimary);
  const others = bots.filter((b) => !b.isPrimary).sort((a, b) => b.lastActivityAt - a.lastActivityAt);
  const mobileBots = primary ? [primary, ...others] : others;

  return (
    <aside className={`sidebar${collapsed ? ' is-collapsed' : ''}`}>
      <div className="sidebar__titlebar">
        {mobile && <div className="sidebar__account"><AccountControl mobile /></div>}
        <div className="sidebar__controls">
          {!mobile && (
            <button type="button" className="icon-btn icon-btn--plain" onClick={() => set({ sidebarCollapsed: !collapsed })} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title="Toggle sidebar (⌘B)">
              <Icon name="sidebar" opacity={0.66} />
            </button>
          )}
          {!collapsed && (mobile ? (
            <>
              <button type="button" className="icon-btn" onClick={() => setModal('apps')} aria-label="Connect apps" title="Connect apps">
                <Icon name="apps" opacity={0.66} />
              </button>
              <button type="button" className={`icon-btn${view === 'tasks' ? ' is-active' : ''}`} onClick={() => useConfigUI.getState().setView(view === 'tasks' ? 'chat' : 'tasks')} aria-label="Tasks" title="Tasks" aria-pressed={view === 'tasks'}>
                <Icon name="tasks" opacity={0.66} />
              </button>
              <button type="button" className="icon-btn" onClick={() => setModal('search')} aria-label="Search" title="Search (⌘K)">
                <Icon name="search" opacity={0.66} />
              </button>
              <button type="button" className="icon-btn" onClick={() => setModal('create')} aria-label="New Bot" title="New Bot">
                <Icon name="plus" opacity={0.66} />
              </button>
            </>
          ) : (
            <>
              <button type="button" className="icon-btn" onClick={() => setModal('search')} aria-label="Search" title="Search (⌘K)">
                <Icon name="search" opacity={0.66} />
              </button>
              <button type="button" className="icon-btn" onClick={() => setModal('create')} aria-label="New Bot" title="New Bot">
                <Icon name="plus" opacity={0.66} />
              </button>
            </>
          ))}
        </div>
      </div>

      <div className="sidebar__scroll">
        {!mobile && <TasksIsland />}
        {!mobile && primary && (
          <div className="pinned">
            <button type="button" className={`pinned__tile${selectedBotId === primary.id ? ' is-selected' : ''}`} onClick={() => selectBot(primary.id)} title={displayName(primary)}>
              <span className="pinned__avatar">
                <BotAvatarFor bot={primary} size={collapsed ? 44 : 60} star />
                {live[primary.id]?.isRunning && <span className="status-dot is-working pinned__dot" />}
              </span>
              {!collapsed && <span className="pinned__label">{displayName(primary)}</span>}
            </button>
          </div>
        )}
        <div className="bot-list">
          {(mobile ? mobileBots : others).map((b) =>
            collapsed ? (
              <button key={b.id} type="button" className={`bot-rail-item${selectedBotId === b.id ? ' is-selected' : ''}`} onClick={() => selectBot(b.id)} title={displayName(b)}>
                <BotAvatarFor bot={b} size={36} />
              </button>
            ) : (
              <BotRow key={b.id} bot={b} selected={selectedBotId === b.id} running={!!live[b.id]?.isRunning} awaiting={live[b.id]?.awaiting?.reason ?? null} onSelect={selectBot} />
            ),
          )}
          {!collapsed && (mobile ? mobileBots : others).length === 0 && (
            <button type="button" className="bot-list__empty" onClick={() => setModal('create')}>
              <span className="bot-list__empty-plus"><Icon name="plus" size={14} opacity={0.66} /></span>
              <span>
                <span className="bot-row__name">Create a Bot</span>
                <span className="bot-row__preview">Give it a job, like research or inbox triage</span>
              </span>
            </button>
          )}
        </div>
      </div>

      {!mobile && (
        <div className="sidebar__footer">
          <div className="sidebar__fade" />
          {!collapsed && <AccountControl />}
          <button type="button" className="icon-btn icon-btn--bordered" onClick={() => setModal('apps')} aria-label="Connect apps" title="Connect apps">
            <Icon name="apps" />
          </button>
        </div>
      )}
    </aside>
  );
}
