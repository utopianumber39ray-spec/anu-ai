export type ReferenceKind = 'github' | 'python' | 'excel' | 'folder' | 'image' | 'video' | 'audio' | 'archive' | 'presentation' | 'document' | 'code' | 'web' | 'file';

export interface MessageReference {
  raw: string;
  label: string;
  kind: ReferenceKind;
  url?: string;
  path?: string;
  start: number;
  end: number;
}

const extensions: Record<string, ReferenceKind> = {
  py: 'python', pyw: 'python', xls: 'excel', xlsx: 'excel', xlsm: 'excel', xlsb: 'excel', csv: 'excel', tsv: 'excel', ods: 'excel', numbers: 'excel',
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', svg: 'image', avif: 'image', bmp: 'image', ico: 'image', heic: 'image', tif: 'image', tiff: 'image',
  mp4: 'video', webm: 'video', mov: 'video', m4v: 'video', avi: 'video', mkv: 'video', mpg: 'video', mpeg: 'video', ogv: 'video',
  mp3: 'audio', wav: 'audio', ogg: 'audio', oga: 'audio', m4a: 'audio', aac: 'audio', flac: 'audio', opus: 'audio', mid: 'audio', midi: 'audio',
  zip: 'archive', rar: 'archive', '7z': 'archive', tar: 'archive', gz: 'archive', tgz: 'archive', bz2: 'archive', xz: 'archive',
  ppt: 'presentation', pptx: 'presentation', pps: 'presentation', ppsx: 'presentation', odp: 'presentation', key: 'presentation',
  pdf: 'document', doc: 'document', docx: 'document', txt: 'document', md: 'document', markdown: 'document', rtf: 'document', odt: 'document', epub: 'document', log: 'document',
  js: 'code', mjs: 'code', cjs: 'code', jsx: 'code', ts: 'code', mts: 'code', cts: 'code', tsx: 'code', json: 'code', map: 'code', css: 'code', scss: 'code', sass: 'code', less: 'code', html: 'code', htm: 'code', xml: 'code', java: 'code', kt: 'code', kts: 'code', swift: 'code', c: 'code', h: 'code', cc: 'code', cpp: 'code', cxx: 'code', hxx: 'code', hpp: 'code', cs: 'code', go: 'code', rs: 'code', rust: 'code', rb: 'code', ry: 'code', php: 'code', sql: 'code', db: 'code', sqlite: 'code', sqlite3: 'code', sh: 'code', bash: 'code', zsh: 'code', ps1: 'code', bat: 'code', cmd: 'code', yaml: 'code', yml: 'code', toml: 'code', ini: 'code', env: 'code', lock: 'code', vue: 'code', svelte: 'code', dart: 'code', lua: 'code', r: 'code', scala: 'code', pl: 'code', perl: 'code', ipynb: 'code', dockerfile: 'code', makefile: 'code', mk: 'code', gradle: 'code', cmake: 'code', wasm: 'code',
};

/** A bare token is a web address only when its final label looks like a real TLD,
 * otherwise an unknown filename such as `file.unknownext` would become a link. */
const WEB_TLDS = new Set(('com org net edu gov mil int info biz name pro aero asia cat coop jobs mobi museum post tel travel '
  + 'io ai app dev co me tv us uk de fr es it nl se no fi dk pl ru cn jp kr in br au ca ch at be eu '
  + 'xyz online site tech blog store cloud page link click top club icu pw cc ws ly fm sh gg to live world today space website email').split(' '));

function urlTld(raw: string): string {
  const host = raw.replace(/^(?:https?:\/\/)?(?:www\.)?/i, '').split(/[/?#:]/)[0];
  return host.split('.').pop()?.toLowerCase() ?? '';
}

export function fileKind(name: string, mimeType = ''): ReferenceKind {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  if (extensions[extension]) return extensions[extension];
  if (/(?:zip|rar|7z|tar|gzip|compressed)/i.test(mimeType)) return 'archive';
  if (/(?:presentation|powerpoint)/i.test(mimeType)) return 'presentation';
  if (/(?:spreadsheet|excel)/i.test(mimeType)) return 'excel';
  if (mimeType === 'application/pdf' || mimeType.startsWith('text/')) return 'document';
  return 'file';
}

export function referenceFor(value: string, start = 0): MessageReference | null {
  const raw = value.trim().replace(/^@/, '');
  if (!raw || /\s/.test(raw)) return null;
  const plainFile = !raw.includes('/') && !raw.includes('\\') && fileKind(raw) !== 'file';
  const isUrl = !plainFile && /^(?:https?:\/\/)?(?:www\.)?[a-z0-9][a-z0-9.-]+\.[a-z]{2,}(?:[/:?#][^\s]*)?$/i.test(raw) && WEB_TLDS.has(urlTld(raw));
  if (isUrl) {
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const kind: ReferenceKind = /(?:^|\.)github\.com$/i.test(new URL(url).hostname) ? 'github' : 'web';
    return { raw: value, label: new URL(url).hostname.replace(/^www\./, '') + new URL(url).pathname.replace(/\/$/, ''), kind, url, start, end: start + value.length };
  }
  if (!raw.includes('/') && !raw.includes('.') && !raw.endsWith('\\')) return null;
  if (/^(?:https?|javascript|data):/i.test(raw)) return null;
  const path = raw.replace(/[.,;:!?،؛]$/, '');
  const parts = path.split(/[\\/]/).filter(Boolean);
  const name = parts.at(-1) ?? path;
  const trailingFolder = /[\\/]$/.test(path);
  const kind = trailingFolder || !name.includes('.') ? 'folder' : fileKind(name);
  return { raw: value, label: trailingFolder ? `${name}/` : name, kind, path, start, end: start + value.length };
}

export function extractReferences(text: string): MessageReference[] {
  const matches: MessageReference[] = [];
  const occupied: [number, number][] = [];
  const overlaps = (start: number, end: number) => occupied.some(([a, b]) => start < b && end > a);
  for (const match of text.matchAll(/(?<![A-Za-z0-9_@/\\])(?:https?:\/\/|www\.)?[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(?::\d{2,5})?(?:[/?#][^\s<>"']*)?/giu)) {
    const value = match[0].replace(/[),.;:!?،؛]+$/, '');
    const start = match.index;
    const reference = referenceFor(value, start);
    if (reference) { matches.push(reference); occupied.push([start, start + value.length]); }
  }
  for (const match of text.matchAll(/(?<![\p{L}\p{N}_@])@?(?:[a-z]:[\\/]|\/|\.{1,2}[\\/])?[\p{L}\p{N}_.-]+(?:[\\/][\p{L}\p{N}_.@-]+)*(?:\.[\p{L}\p{N}]{1,10}|[\\/])(?=$|[\s),.;:!?،؛])/giu)) {
    let start = match.index;
    let value = match[0];
    if (/^و(?=[A-Za-z0-9_.-]+(?:[\\/]|\.[A-Za-z]{1,10}$))/u.test(value)) { value = value.slice(1); start += 1; }
    if (overlaps(start, start + value.length)) continue;
    const reference = referenceFor(value, start);
    if (reference) matches.push(reference);
  }
  return matches.sort((a, b) => a.start - b.start);
}
