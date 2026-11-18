import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface MenuItem { label: string; onSelect: () => void; danger?: boolean; hint?: string; icon?: ReactNode }

/** Small popover menu anchored by its parent (position: relative). Closes on outside click / Escape. */
export function Menu({ items, onClose, align = 'left', placement = 'below', children }: { items: MenuItem[]; onClose: () => void; align?: 'left' | 'right' | 'center'; placement?: 'below' | 'above'; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const close = () => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(onClose, 150);
  };
  useEffect(() => {
    const down = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const t = setTimeout(() => document.addEventListener('mousedown', down));
    document.addEventListener('keydown', key, true);
    return () => { clearTimeout(t); document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key, true); };
  });
  return (
    <div ref={ref} className={`menu is-${align} is-${placement}${closing ? ' is-closing' : ''}`} role="menu">
      {children}
      {items.map((it) => (
        <button key={it.label} type="button" role="menuitem" className={`menu__item${it.danger ? ' is-danger' : ''}`} onClick={() => { close(); window.setTimeout(it.onSelect, 150); }}>
          <span className="menu__item-main">{it.icon && <span className="menu__item-icon">{it.icon}</span>}<span>{it.label}</span></span>
          {it.hint && <span className="menu__hint">{it.hint}</span>}
        </button>
      ))}
    </div>
  );
}
