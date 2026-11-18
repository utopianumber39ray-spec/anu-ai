import { useConfigUI } from '../configStore';
import { useMobileLayout } from '../lib/mobileLayout';
import { useStore } from '../store';
import { Glyph } from './config/glyphs';
import { Icon } from './Icon';

/** Full account page: notifications, settings, add-ons and all conversations. */
export function AccountView() {
  const mobile = useMobileLayout();
  const user = useStore((s) => s.user);
  const leave = () => useConfigUI.getState().setView('chat');
  const go = (action: () => void) => { leave(); action(); };
  const name = user?.name ?? user?.email ?? 'مستخدم';
  const items = [
    { label: 'الإشعارات', icon: <Glyph name="bell" size={18} />, onSelect: () => go(() => useConfigUI.getState().setView('tasks')) },
    { label: 'الإعدادات', icon: <Glyph name="gear" size={18} />, onSelect: () => { document.querySelector<HTMLElement>('.account-view__header .icon-btn')?.focus(); useConfigUI.getState().openAppSettings(mobile ? 'menu' : 'general'); } },
    { label: 'الإضافات', icon: <Icon name="apps" size={18} />, onSelect: () => go(() => useStore.getState().setModal('apps')) },
    { label: 'المحادثات', icon: <Icon name="chat_filled" size={18} />, onSelect: () => go(() => { useConfigUI.getState().setConversationsScope('all'); useConfigUI.getState().setView('conversations'); }) },
  ];
  return <main className="chat account-view">
    <header className="account-view__header">
      <button type="button" className="icon-btn icon-btn--bordered" onClick={leave} aria-label="العودة إلى البوتات" title="العودة"><Icon name="arrow_right" size={19} /></button>
      <span className="account-view__title">الحساب</span>
    </header>
    <div className="account-view__scroll"><div className="account-view__inner">
      <div className="account-view__profile">
        <span className="account-view__avatar">{name.trim()[0]?.toUpperCase()}</span>
        <div className="account-view__who"><b>{name}</b>{user?.email && <small>{user.email}</small>}</div>
      </div>
      <div className="account-view__label">القائمة</div>
      <div className="account-view__items">
        {items.map((item) => <button key={item.label} type="button" onClick={item.onSelect}><span className="account-view__icon">{item.icon}</span><span>{item.label}</span><Icon name="chev_right" size={14} opacity={0.56} /></button>)}
      </div>
    </div></div>
  </main>;
}
