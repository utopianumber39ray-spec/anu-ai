import { useConfigUI } from '../configStore';
import { useStore } from '../store';
import { Icon } from './Icon';

export function MobileBackButton() {
  const closeMobileChat = useStore((s) => s.closeMobileChat);
  return (
    <button type="button" className="chat__back icon-btn icon-btn--bordered" onClick={() => { useConfigUI.getState().setView('chat'); closeMobileChat(); }} aria-label="العودة إلى البوتات" title="العودة إلى البوتات">
      <Icon name="arrow_right" size={19} />
    </button>
  );
}
