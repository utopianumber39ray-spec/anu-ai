import manifest from 'material-icon-theme/dist/material-icons.json';
import type { ReferenceKind } from './references';

export const fileIconManifest = manifest;

// ANU-specific aliases are additions to the official manifest, not a hand-drawn
// icon set. Everything else is resolved by Material Icon Theme's current maps.
const extensionAliases: Record<string, string> = { ry: 'rb' };

/** Resolve the current Material Icon Theme SVG name for a complete filename. */
export function iconName(name: string, kind: ReferenceKind) {
  const basename = name.split(/[\\/]/).at(-1)?.toLowerCase() ?? '';
  const rawExtension = basename.includes('.') ? basename.split('.').pop() ?? '' : '';
  const extension = extensionAliases[rawExtension] ?? rawExtension;
  if (kind === 'folder') return manifest.folderNames?.[basename as keyof typeof manifest.folderNames] ?? manifest.folder ?? 'folder';
  if (kind === 'web' || kind === 'github') return 'fallback';
  return manifest.light?.fileNames?.[basename as keyof typeof manifest.light.fileNames]
    ?? manifest.fileNames?.[basename as keyof typeof manifest.fileNames]
    ?? manifest.light?.fileExtensions?.[extension as keyof typeof manifest.light.fileExtensions]
    ?? manifest.fileExtensions?.[extension as keyof typeof manifest.fileExtensions]
    ?? manifest.file
    ?? 'file';
}
