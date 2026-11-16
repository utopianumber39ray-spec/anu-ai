import { createReadStream } from 'node:fs';
import { lstat, mkdir, readdir, realpath, stat, writeFile } from 'node:fs/promises';
import { basename, extname, resolve, sep } from 'node:path';
import type { FastifyReply } from 'fastify';
import type { Sandbox } from './harness/sandbox.js';

export interface WorkspaceEntry { name: string; size: number; modifiedAt: number; isDir: boolean; mimeType: string }

const mimeTypes: Record<string, string> = {
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.jsx': 'text/javascript; charset=utf-8', '.ts': 'text/typescript; charset=utf-8', '.tsx': 'text/typescript; charset=utf-8',
  '.py': 'text/x-python; charset=utf-8', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.yaml': 'application/yaml; charset=utf-8', '.yml': 'application/yaml; charset=utf-8', '.sql': 'application/sql; charset=utf-8', '.sh': 'text/x-shellscript; charset=utf-8',
  '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.flac': 'audio/flac', '.opus': 'audio/opus',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/x-m4v', '.ogv': 'video/ogg',
  '.zip': 'application/zip', '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
export const workspaceMime = (name: string, supplied = '') => mimeTypes[extname(name).toLowerCase()] ?? (/^[\w.+-]+\/[\w.+-]+(?:\s*;\s*charset=utf-8)?$/i.test(supplied) ? supplied : 'application/octet-stream');

function parts(path: unknown, allowEmpty = true): string[] {
  if (typeof path !== 'string' || path.length > 600 || path.includes('\0') || path.includes('\\') || path.startsWith('/') || /^[a-z]:/i.test(path)) throw new Error('INVALID_FILE_PATH');
  if (!path && allowEmpty) return [];
  const result = path.split('/');
  if (result.some(part => !part || part === '.' || part === '..')) throw new Error('INVALID_FILE_PATH');
  return result;
}
const inside = (root: string, candidate: string) => candidate === root || candidate.startsWith(`${root}${sep}`);

export class WorkspaceFiles {
  constructor(private readonly sandbox: Sandbox) {}

  private root(userId: string, agentId: string) { return this.sandbox.workspace(userId, agentId); }

  private async existing(userId: string, agentId: string, path: unknown) {
    const root = await realpath(this.root(userId, agentId));
    const segments = parts(path);
    let branch = root;
    for (const segment of segments) {
      branch = resolve(branch, segment);
      if (!inside(root, branch) || (await lstat(branch)).isSymbolicLink()) throw new Error('INVALID_FILE_PATH');
    }
    const candidate = await realpath(branch);
    if (!inside(root, candidate)) throw new Error('INVALID_FILE_PATH');
    return { root, path: candidate, info: await stat(candidate), segments };
  }

  async list(userId: string, agentId: string, path: unknown): Promise<WorkspaceEntry[]> {
    const found = await this.existing(userId, agentId, path);
    if (!found.info.isDirectory()) throw new Error('NOT_A_DIRECTORY');
    const entries = await readdir(found.path, { withFileTypes: true });
    const result: WorkspaceEntry[] = [];
    for (const entry of entries.slice(0, 501)) {
      if (entry.isSymbolicLink() || (!entry.isDirectory() && !entry.isFile())) continue;
      const info = await stat(resolve(found.path, entry.name));
      result.push({ name: entry.name, size: info.size, modifiedAt: info.mtimeMs, isDir: info.isDirectory(), mimeType: info.isDirectory() ? '' : workspaceMime(entry.name) });
    }
    return result.sort((a, b) => Number(b.isDir) - Number(a.isDir) || a.name.localeCompare(b.name, 'ar'));
  }

  async upload(userId: string, agentId: string, directory: unknown, name: unknown, encoded: unknown, suppliedMime: unknown) {
    if (typeof name !== 'string' || !name || name.length > 160 || name === '.' || name === '..' || name.includes('..') || /[/\\\0]/.test(name)) throw new Error('INVALID_FILE_NAME');
    if (typeof encoded !== 'string' || encoded.length > 14_000_000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) throw new Error('INVALID_FILE_CONTENT');
    const bytes = Buffer.from(encoded, 'base64');
    if (!bytes.length || bytes.length > 10 * 1024 * 1024 || bytes.toString('base64') !== encoded) throw new Error('INVALID_FILE_CONTENT');
    const parent = await this.existing(userId, agentId, directory);
    if (!parent.info.isDirectory()) throw new Error('NOT_A_DIRECTORY');
    const target = resolve(parent.path, name);
    if (!inside(parent.root, target)) throw new Error('INVALID_FILE_PATH');
    try { if ((await lstat(target)).isSymbolicLink()) throw new Error('INVALID_FILE_PATH'); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    await writeFile(target, bytes, { flag: 'wx', mode: 0o600 });
    const info = await stat(target);
    return { name, size: info.size, modifiedAt: info.mtimeMs, isDir: false, mimeType: workspaceMime(name, String(suppliedMime ?? '')) } satisfies WorkspaceEntry;
  }

  async download(userId: string, agentId: string, path: unknown, inline: boolean, reply: FastifyReply) {
    const found = await this.existing(userId, agentId, path);
    if (!found.info.isFile()) throw new Error('FILE_NOT_FOUND');
    const name = basename(found.path);
    const mime = workspaceMime(name);
    const canInline = /^(?:image|video|audio)\//.test(mime) || mime === 'application/pdf' || mime.startsWith('text/') || /^(?:application\/(?:json|xml|yaml|sql))/.test(mime);
    return reply.type(mime).header('content-length', found.info.size).header('cache-control', 'no-store')
      .header('content-disposition', `${inline && canInline ? 'inline' : 'attachment'}; filename="download"; filename*=UTF-8''${encodeURIComponent(name)}`)
      .header('x-content-type-options', 'nosniff').send(createReadStream(found.path));
  }

  async ensure(userId: string, agentId: string) { await mkdir(this.root(userId, agentId), { recursive: true }); }
}
