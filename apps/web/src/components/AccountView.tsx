import { useConfigUI } from '../configStore';
import { useStore } from '../store';
import { Icon } from './Icon';

/** Account details, add-ons and conversations; settings have their own menu. */
export function AccountView() {
  const user = useStore((s) => s.user);
  const leave = () => useConfigUI.getState().setView('chat');
  const go = (action: () => void) => { leave(); action(); };
  const name = user?.name ?? user?.email ?? 'مستخدم';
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
      <div className="account-view__label">عام</div>
      <div className="account-view__items">
        <button type="button" onClick={() => go(() => useStore.getState().setModal('apps'))}><span className="account-view__icon"><Icon name="apps" size={18} /></span><span>الإضافات</span><Icon name="chev_right" size={14} opacity={0.56} /></button>
        <button type="button" onClick={() => go(() => { useConfigUI.getState().setConversationsScope('all'); useConfigUI.getState().setView('conversations'); })}><span className="account-view__icon"><Icon name="chat_filled" size={18} /></span><span>المحادثات</span><Icon name="chev_right" size={14} opacity={0.56} /></button>
      </div>
    </div></div>
  </main>;
}
