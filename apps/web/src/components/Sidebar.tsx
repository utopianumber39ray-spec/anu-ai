import { memo, useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useConfigUI } from '../configStore';
import { TasksIsland } from './config/TasksView';
import type { Bot } from '@shared/types';
import { BotAvatarFor } from '../avatar/BotAvatar';
import { displayName, useStore } from '../store';
import { useMobileLayout } from '../lib/mobileLayout';
import { plainText } from '../lib/plainText';
import { Icon } from './Icon';
import { Glyph } from './config/glyphs';

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  // In Arabic, a trailing "ال" is an article, not part of the name's initial.
  const first = parts[0]?.replace(/^ال/, '')[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1].replace(/^ال/, '')[0] ?? '' : '';
  return (first + last).toUpperCase() || '؟';
}

function previewFor(bot: Bot, running: boolean, awaiting: string | null) {
  if (awaiting) return `بانتظارك: ${awaiting}`;
  if (running && !bot.lastPreview) return 'جارٍ العمل…';
  return bot.lastPreview ? plainText(bot.lastPreview) : 'لا توجد رسائل بعد';
}

const BotRow = memo(function BotRow({ bot, selected, running, awaiting, onSelect }: { bot: Bot; selected: boolean; running: boolean; awaiting: string | null; onSelect: (id: string) => void }) {
  return (
    <button type="button" className={`bot-row${selected ? ' is-selected' : ''}`} onClick={() => onSelect(bot.id)} aria-current={selected || undefined}>
      <span className="bot-row__avatar">
        <BotAvatarFor bot={bot} size={36} />
        {(running || awaiting || bot.unread > 0) && <span className={`status-dot ${awaiting ? 'is-attention' : running ? 'is-working' : 'is-unread'}`} aria-label={awaiting ? 'يحتاج إلى انتباهك' : running ? 'جارٍ العمل' : 'نشاط غير مقروء'} />}
      </span>
      <span className="bot-row__text">
        <span className="bot-row__name">{displayName(bot)}</span>
        <span className="bot-row__preview">{previewFor(bot, running, awaiting)}</span>
      </span>
    </button>
  );
});

function AccountControl({ onOpen }: { onOpen: () => void }) {
  const user = useStore((s) => s.user);
  return (
    <div className="account">
      <button type="button" className="account__btn" onClick={onOpen} aria-label="الحساب" title={user?.email}>
        <span className="account__initials">{initials(user?.name ?? user?.email ?? '')}</span>
      </button>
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
  const closeSearch = useCallback(() => {
    setSearchClosing(true);
    window.setTimeout(() => { setSearching(false); setSearchClosing(false); setQuery(''); }, 240);
  }, []);
  const closeDrawer = useCallback(() => {
    setDrawerClosing(true);
    window.setTimeout(() => { setDrawer(false); setDrawerClosing(false); setDragX(0); }, 200);
  }, []);
  const setModal = useStore((s) => s.setModal);
  const [searching, setSearching] = useState(false);
  const [searchClosing, setSearchClosing] = useState(false);
  const [query, setQuery] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [drawerClosing, setDrawerClosing] = useState(false);
  const [dragX, setDragX] = useState(0);
  const dragStart = useRef<number | null>(null);
  const primary = bots.find((b) => b.isPrimary);
  const others = bots.filter((b) => !b.isPrimary).sort((a, b) => b.lastActivityAt - a.lastActivityAt);
  const mobileBots = primary ? [primary, ...others] : others;
  const needle = query.trim().toLowerCase();
  const shownBots = (mobile ? mobileBots : others).filter((b) => !needle || `${b.name} ${b.label} ${b.description}`.toLowerCase().includes(needle));

  return (
    <>
    <aside className={`sidebar${collapsed ? ' is-collapsed' : ''}${searching ? ' is-searching' : ''}`}>
      <div className="sidebar__titlebar">
        <div className="sidebar__account"><AccountControl onOpen={() => { setDrawerClosing(false); setDrawer(true); }} /></div>
        <div className="sidebar__controls">
          {!mobile && <button type="button" className="icon-btn icon-btn--plain" onClick={() => set({ sidebarCollapsed: !collapsed })} aria-label={collapsed ? 'توسيع الشريط الجانبي' : 'طي الشريط الجانبي'} title="إظهار أو إخفاء الشريط الجانبي (⌘B)"><Icon name="sidebar" opacity={0.66} /></button>}
          {!collapsed && (
            <>
              <button type="button" className="icon-btn" onClick={() => setModal('create')} aria-label="بوت جديد" title="بوت جديد"><Icon name="plus" opacity={0.66} /></button>
              <button type="button" className={`icon-btn sidebar__search-toggle${searching ? ' is-searching' : ''}`} onClick={() => setSearching((v) => !v)} aria-label="البحث" title="البحث (⌘K)"><Icon name="search" opacity={0.66} /></button>
            </>
          )}
        </div>
      </div>
      {searching && <div className={`sidebar__search${searchClosing ? ' is-closing' : ''}`}>
        <button type="button" className="sidebar__search-cancel" onClick={closeSearch} aria-label="إلغاء البحث"><Icon name="close" size={13} /></button>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث في البوتات" aria-label="البحث في البوتات" dir="auto" autoFocus onKeyDown={(e) => { if (e.key === 'Escape') closeSearch(); }} />
        <Icon name="search" size={15} opacity={0.56} />
      </div>}
      <div className="sidebar__scroll">
        {!mobile && <TasksIsland />}
        {!mobile && primary && (
          <div className="pinned">
            <button type="button" className={`pinned__tile${selectedBotId === primary.id ? ' is-selected' : ''}`} onClick={() => selectBot(primary.id)} title={displayName(primary)}>
              <span className="pinned__avatar"><BotAvatarFor bot={primary} size={collapsed ? 44 : 60} star />{live[primary.id]?.isRunning && <span className="status-dot is-working pinned__dot" />}</span>
              {!collapsed && <span className="pinned__label">{displayName(primary)}</span>}
            </button>
          </div>
        )}
        <div className="bot-list">
          {shownBots.map((b) => collapsed ? (
            <button key={b.id} type="button" className={`bot-rail-item${selectedBotId === b.id ? ' is-selected' : ''}`} onClick={() => selectBot(b.id)} title={displayName(b)}><BotAvatarFor bot={b} size={36} /></button>
          ) : <BotRow key={b.id} bot={b} selected={selectedBotId === b.id} running={!!live[b.id]?.isRunning} awaiting={live[b.id]?.awaiting?.reason ?? null} onSelect={selectBot} />)}
          {!collapsed && shownBots.length === 0 && (
            <button type="button" className="bot-list__empty" onClick={() => needle ? closeSearch() : setModal('create')}>
              <span className="bot-list__empty-plus"><Icon name={needle ? 'close' : 'plus'} size={14} opacity={0.66} /></span>
              <span><span className="bot-row__name">{needle ? 'لا توجد بوتات تطابق' : 'إنشاء بوت'}</span><span className="bot-row__preview">{needle ? 'جرّب اسماً آخر' : 'حدد وظيفته، مثل البحث أو تنظيم البريد'}</span></span>
            </button>
          )}
        </div>
      </div>
      {!mobile && (
        <div className="sidebar__footer">
          <div className="sidebar__fade" />
        </div>
      )}
    </aside>
    {drawer && createPortal(<div className={`account-drawer${drawerClosing ? ' is-closing' : ''}`} role="dialog" aria-modal="true" aria-label="الحساب">
      <div className="account-drawer__scrim" onClick={closeDrawer} />
      <div className="account-drawer__panel" style={dragX ? { transform: `translateX(${dragX}px)` } : undefined}
        onPointerDown={(e) => { dragStart.current = e.clientX; }}
        onPointerMove={(e) => { if (dragStart.current !== null) setDragX(Math.max(0, e.clientX - dragStart.current)); }}
        onPointerUp={() => { if (dragStart.current === null) return; dragStart.current = null; if (dragX > 80) closeDrawer(); else setDragX(0); }}
        onPointerCancel={() => { dragStart.current = null; setDragX(0); }}>
        <div className="account-drawer__head"><span>الحساب</span><button type="button" className="icon-btn icon-btn--bordered" onClick={closeDrawer} aria-label="إغلاق الحساب"><Icon name="arrow_right" size={18} /></button></div>
        <div className="account-drawer__items">
          <button type="button" onClick={() => { closeDrawer(); useConfigUI.getState().setView('tasks'); }}><Icon name="bell" size={18} />الإشعارات</button>
          <button type="button" onClick={() => { document.querySelector<HTMLElement>('.sidebar__account .account__btn')?.focus(); closeDrawer(); useConfigUI.getState().openAppSettings(mobile ? 'menu' : 'general'); }}><Glyph name="gear" size={18} />الإعدادات</button>
          <button type="button" onClick={() => { closeDrawer(); setModal('apps'); }}><Icon name="apps" size={18} />الإضافات</button>
          <button type="button" onClick={() => { closeDrawer(); useConfigUI.getState().setConversationsScope('all'); useConfigUI.getState().setView('conversations'); }}><Icon name="chat_filled" size={18} />المحادثات</button>
        </div>
      </div>
    </div>, document.body)}
    </>
  );
}
