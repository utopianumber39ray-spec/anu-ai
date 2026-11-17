import { useState } from 'react';
import { Icon, type IconName } from './Icon';

/** App tile (40px in Connect Apps): brand logo, skill glyph, or first-letter fallback. */
export function ToolkitLogo({ name, logo, icon, tile, size = 40, radius = 8 }: { name: string; logo?: string; icon?: IconName; tile?: string; size?: number; radius?: number }) {
  const [broken, setBroken] = useState(false);
  const letter = (name.trim()[0] ?? '?').toUpperCase();
  const showIcon = Boolean(icon);
  const showLetter = !showIcon && (!logo || broken);
  return (
    <span
      className="toolkit-logo"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        ...(showLetter || showIcon || tile ? { background: showIcon ? 'var(--color-bg-active)' : showLetter ? 'var(--color-bg-tertiary)' : tile, boxShadow: 'none' } : null),
      }}
    >
      {showIcon ? (
        <Icon name={icon!} size={size * 0.5} color="var(--color-ink)" />
      ) : !showLetter ? (
        <img src={logo} alt="" width={size * 0.7} height={size * 0.7} onError={() => setBroken(true)} draggable={false} />
      ) : (
        <span className="toolkit-logo__letter" style={{ fontSize: size * 0.42, color: 'var(--color-ink)' }}>{letter}</span>
      )}
    </span>
  );
}
