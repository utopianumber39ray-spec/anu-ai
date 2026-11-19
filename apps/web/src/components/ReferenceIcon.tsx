import { fileIconManifest as manifest, iconName } from '../lib/fileIcons';
import { materialIconAssets as assets } from 'virtual:material-icon-assets';
import type { ReferenceKind } from '../lib/references';
import microsoftWordUrl from '../assets/microsoft-word.svg?url';

export { iconName };

// The build plugin expands this map through Vite's normal SVG asset pipeline;
// globbing node_modules directly silently produces an empty map in Vite 8.

const definitions = manifest.iconDefinitions as Record<string, { iconPath: string }>;

function iconUrl(icon: string) {
  const path = definitions[icon]?.iconPath ?? definitions[manifest.file ?? 'file']?.iconPath;
  const filename = path?.split('/').at(-1) ?? 'file.svg';
  return assets[filename];
}

const SYSTEM_GLYPHS = {
  web: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c2.6 2.8 4 6.3 4 9s-1.4 6.2-4 9c-2.6-2.8-4-6.3-4-9s1.4-6.2 4-9Z" /></>,
  github: <path d="M9 19c-4.5 1.5-4.5-2.5-6-3m12 6v-3.5a3 3 0 0 0-.9-2.3c3-.3 6-1.5 6-6.5A5 5 0 0 0 18.5 5a4.6 4.6 0 0 0-.1-3.5S16.8 1 15 3a13 13 0 0 0-6 0C7.2 1 6.6 1.5 6.6 1.5A4.6 4.6 0 0 0 6.5 5a5 5 0 0 0-1.5 3.7c0 5 3 6.2 6 6.5a3 3 0 0 0-.9 2.3V22" />,
};

export function ReferenceIcon({ kind, name = '', size = 22 }: { kind: ReferenceKind; name?: string; size?: number }) {
  const source = iconName(name, kind);
  const url = iconUrl(source);
  const microsoftWord = source === 'word';
  const iconSource = kind === 'file' && source === 'file' ? 'fallback' : source;
  return <span className={`reference-icon is-${kind}`} style={{ width: size, height: size }} aria-hidden data-icon-source={iconSource} data-icon-set={microsoftWord ? 'microsoft-fluent' : url ? 'material-icon-theme' : 'system'}>
    {url ? <img src={microsoftWord ? microsoftWordUrl : url} alt="" width={size} height={size} loading="eager" draggable={false} />
      : <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {kind === 'github' ? SYSTEM_GLYPHS.github : kind === 'web' ? SYSTEM_GLYPHS.web : <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5ZM14 3v5h5" />}
      </svg>}
  </span>;
}
