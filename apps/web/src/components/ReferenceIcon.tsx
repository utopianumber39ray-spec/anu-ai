import type { ReactNode } from 'react';
import type { ReferenceKind } from '../lib/references';

const codeIcons: Record<string, string> = {
  js: 'js', mjs: 'js', cjs: 'js', jsx: 'reactjs', ts: 'typescript', mts: 'typescript', cts: 'typescript', tsx: 'reactts', json: 'json', map: 'json',
  css: 'css', scss: 'sass', sass: 'sass', less: 'less', html: 'html', htm: 'html', xml: 'xml',
  java: 'java', kt: 'kotlin', kts: 'kotlin', swift: 'swift', c: 'c', h: 'c', cc: 'cpp', cpp: 'cpp', cxx: 'cpp', hpp: 'cpp', cs: 'csharp',
  go: 'go', rs: 'rust', rust: 'rust', rb: 'ruby', ry: 'ruby', php: 'php', sql: 'sql', db: 'database', sqlite: 'database', sqlite3: 'database', ipynb: 'jupyter',
  sh: 'shell', bash: 'shell', zsh: 'shell', ps1: 'powershell', bat: 'bat', cmd: 'bat',
  yaml: 'yaml', yml: 'yaml', toml: 'toml', ini: 'config', env: 'config', lock: 'lock',
  vue: 'vue', svelte: 'svelte', dart: 'dart', lua: 'lua', r: 'r', scala: 'scala', perl: 'perl', pl: 'perl',
  dockerfile: 'docker', makefile: 'makefile', mk: 'makefile', gradle: 'gradle', cmake: 'cmake', hxx: 'cpp', wasm: 'wasm',
};

export function iconName(name: string, kind: ReferenceKind) {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  const basename = name.split(/[\\/]/).at(-1)?.toLowerCase() ?? '';
  if (kind === 'python') return 'python';
  if (kind === 'excel') return 'excel';
  if (kind === 'image') return 'image';
  if (kind === 'video') return 'video';
  if (kind === 'audio') return 'audio';
  if (kind === 'archive') return 'zip';
  if (kind === 'presentation') return 'powerpoint';
  if (kind === 'document') {
    if (extension === 'pdf') return 'pdf';
    if (['doc', 'docx', 'odt', 'rtf'].includes(extension)) return 'word';
    if (['md', 'markdown'].includes(extension)) return 'markdown';
    return 'text';
  }
  return codeIcons[extension] ?? codeIcons[basename] ?? 'code';
}

type Glyph = 'file' | 'document' | 'image' | 'video' | 'audio' | 'archive' | 'code' | 'sheet' | 'presentation' | 'folder' | 'web' | 'markdown' | 'github';

/** One shared page outline keeps the document-like glyphs visually consistent. */
const PAGE = <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5" /></>;

/** Monoline, single-color glyphs on a 24×24 grid, drawn with `currentColor`
 * exactly like the app's `Icon` vocabulary. They read cleanly down to 16px,
 * matching the crispness of a link favicon instead of the old colored file badges. */
const GLYPHS: Record<Glyph, ReactNode> = {
  file: PAGE,
  document: <>{PAGE}<path d="M9 13h6M9 17h4M9 9h3" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="8.5" cy="9" r="1.5" /><path d="m4 17 4.5-4.5 3 3 3.5-3.5L20 16.5" /></>,
  video: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m10.5 9 5 3-5 3V9Z" /></>,
  audio: <><path d="M9 17V5l8-2v12" /><ellipse cx="6" cy="17.5" rx="3" ry="2" /><ellipse cx="17" cy="15.5" rx="3" ry="2" /></>,
  archive: <><path d="M4 9h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9Z" /><path d="M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v4H3V5Z" /><path d="M10 13h4" /></>,
  code: <><path d="m8 8-4 4 4 4" /><path d="m16 8 4 4-4 4" /><path d="m13.5 5-3 14" /></>,
  sheet: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 10h16M4 15h16M10 4v16M15 4v16" /></>,
  presentation: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M12 17v3M9 20h6" /><path d="m7 13 3-3 2.5 2L17 8" /></>,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />,
  web: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c2.6 2.8 4 6.3 4 9s-1.4 6.2-4 9c-2.6-2.8-4-6.3-4-9s1.4-6.2 4-9Z" /></>,
  markdown: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M6.5 15V9l3 3.5L12.5 9v6M16.5 9v6M16.5 15l2.5-3M19 12l-2.5-3" /></>,
  github: <><path d="M9 19c-4.5 1.5-4.5-2.5-6-3m12 6v-3.5a3 3 0 0 0-.9-2.3c3-.3 6-1.5 6-6.5A5 5 0 0 0 18.5 5a4.6 4.6 0 0 0-.1-3.5S16.8 1 15 3a13 13 0 0 0-6 0C7.2 1 6.6 1.5 6.6 1.5A4.6 4.6 0 0 0 6.5 5a5 5 0 0 0-1.5 3.7c0 5 3 6.2 6 6.5a3 3 0 0 0-.9 2.3V22" /></>,
};

function glyphFor(kind: ReferenceKind, sourceKind: string): Glyph {
  if (kind === 'image' || kind === 'video' || kind === 'audio' || kind === 'archive' || kind === 'presentation' || kind === 'folder' || kind === 'web') return kind;
  if (kind === 'github') return 'github';
  if (sourceKind === 'markdown') return 'markdown';
  if (kind === 'excel') return 'sheet';
  if (kind === 'python' || kind === 'code') return 'code';
  return kind === 'document' ? 'document' : 'file';
}

export function ReferenceIcon({ kind, name = '', size = 22 }: { kind: ReferenceKind; name?: string; size?: number }) {
  const sourceKind = iconName(name, kind);
  // Keep the existing test/inspection hook values stable across the icon refresh.
  const iconSource = kind === 'file' || kind === 'folder' || kind === 'web' ? 'fallback' : kind === 'github' ? 'github' : sourceKind;
  // Every icon is now a clean monoline SVG — no more dated brand/markdown bitmaps.
  return <span className={`reference-icon is-${kind}`} style={{ width: size, height: size }} aria-hidden data-icon-source={iconSource}>
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {GLYPHS[glyphFor(kind, sourceKind)]}
    </svg>
  </span>;
}
