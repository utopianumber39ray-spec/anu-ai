import { useEffect, useState } from 'react';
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

/** Local Ruby gem so `.rb` / `.ry` always read as Ruby, even when the icon CDN is unavailable. */
const RUBY_ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
  + '<path fill="#CC342D" d="M12 2 21 9 16.5 21h-9L3 9 12 2Z"/>'
  + '<path fill="#F2655A" d="M12 2 3 9h18L12 2Z"/>'
  + '<path fill="#9E1B1B" d="M3 9h5l-.5 12h-1L3 9Z"/>'
  + '<path fill="#A3181A" d="M21 9h-5l.5 12h1L21 9Z"/>'
  + '</svg>',
)}`;
const TEXT_ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
  + '<path fill="#8B95A7" d="M5 2h9l5 5v15H5V2Zm8 2H7v16h10V8h-4V4Z"/>'
  + '<path fill="#FFFFFF" d="M8 11h8v1.5H8V11Zm0 3h8v1.5H8V14Zm0-6h4v1.5H8V8Z"/>'
  + '</svg>',
)}`;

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

export function ReferenceIcon({ kind, name = '', size = 22 }: { kind: ReferenceKind; name?: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const sourceKind = iconName(name, kind);
  useEffect(() => setFailed(false), [kind, name]);
  const local = kind === 'github' ? '/icons/github.svg' : kind === 'python' ? '/icons/python.svg' : kind === 'excel' ? '/icons/excel-2025.svg' : sourceKind === 'markdown' ? '/icons/markdown.svg' : sourceKind === 'ruby' ? RUBY_ICON : sourceKind === 'text' ? TEXT_ICON : null;
  const remote = !local && !['file', 'folder', 'web'].includes(kind) ? `https://cdn.jsdelivr.net/gh/vscode-icons/vscode-icons@master/icons/file_type_${sourceKind}.svg` : null;
  const source = local ?? remote;
  const basename = name.split(/[\\/]/).at(-1) ?? '';
  const extension = basename.includes('.') ? basename.split('.').pop()?.slice(0, 4).toUpperCase() : sourceKind.slice(0, 4).toUpperCase();
  return <span className={`reference-icon is-${kind}`} style={{ width: size, height: size }} aria-hidden data-icon-source={source && !failed ? sourceKind : 'fallback'}>
    {source && !failed ? <img src={source} alt="" width={size} height={size} loading="lazy" draggable={false} onError={() => setFailed(true)} /> : <svg width={size} height={size} viewBox="0 0 24 24">
      {kind === 'folder' ? <><path fill="#DCA44A" d="M2.5 6.5A2.5 2.5 0 0 1 5 4h4l2 2h8a2.5 2.5 0 0 1 2.5 2.5V9h-19Z" /><path fill="#F2C268" d="M2.5 8h19v10.5A2.5 2.5 0 0 1 19 21H5a2.5 2.5 0 0 1-2.5-2.5Z" /></>
        : kind === 'web' ? <><circle cx="12" cy="12" r="9" fill="none" stroke="#738095" strokeWidth="1.8" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" fill="none" stroke="#738095" strokeWidth="1.5" /></>
          : <><path fill="#8B95A7" d="M5 2h9l5 5v15H5V2Zm8 2H7v16h10V8h-4V4Z" />{extension ? <text x="12" y="16.5" fill="#FFFFFF" fontSize={extension.length > 3 ? 5 : 6.5} fontWeight="700" fontFamily="Arial, sans-serif" textAnchor="middle">{extension}</text> : <path fill="#fff" d="M9 12h6v1.5H9V12Zm0 3h6v1.5H9V15Zm0-6h3v1.5H9V9Z" />}</>}
    </svg>}
  </span>;
}
