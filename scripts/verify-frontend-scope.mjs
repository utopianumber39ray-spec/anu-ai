import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const STRICT = process.argv.includes('--strict');
const styles = resolve('apps/web/src/styles');

// Compare the working tree with the committed baseline instead of hardcoding a
// digest that goes stale on every approved change. `git show` is read-only and
// works offline. Drift is reported in normal mode and fails only in --strict,
// so the gate can run in a multi-agent workspace without hiding the drift.
function digest(files, read) {
  const hash = createHash('sha256');
  for (const name of [...files].sort()) { hash.update(name); hash.update(read(name)); }
  return hash.digest('hex');
}
const workFiles = readdirSync(styles).sort();
const headFiles = workFiles; // compare each working-tree file with its committed copy
const headRead = name => {
  try { return execFileSync('git', ['show', `HEAD:apps/web/src/styles/${name}`], { stdio: ['ignore', 'pipe', 'ignore'] }); }
  catch { return Buffer.alloc(0); }
};
const workHash = digest(workFiles, name => readFileSync(resolve(styles, name)));
const headHash = digest(headFiles, headRead);
const changed = workFiles.filter(name => headRead(name).toString('base64') !== readFileSync(resolve(styles, name)).toString('base64'));
console.log(JSON.stringify({ headHash, workHash, drift: changed }));
if (STRICT) assert.deepEqual(changed, [], 'Frontend CSS changed beyond the committed baseline');

const chat = readFileSync('apps/web/src/styles/chat.css', 'utf8');
for (const required of ['.app.is-mobile-layout:not(.is-mobile-chat-open) .chat', '.app.is-mobile-layout.is-mobile-chat-open .sidebar', '.app.is-mobile-preview', '.chat__header-right .icon-btn { display: none; }', '@keyframes bot-float', '@keyframes mobile-chat-in', '.chat { min-width: 0; }']) assert.ok(chat.includes(required), `Missing approved mobile navigation rule: ${required}`);
const avatar = readFileSync('apps/web/src/avatar/BotAvatar.tsx', 'utf8');
assert.ok(!avatar.includes("from './shapes.gen'"), 'Original bot silhouettes are still active');
assert.ok(avatar.includes('data-avatar-part="body-with-eyes"'), 'Avatar eye holes are not rendered');
assert.ok(/<path d=\{face\.underlay\} fill="#FFFFFF" clipPath=\{`url\(#\$\{clipId\}\)`\} \/>/.test(avatar), 'Avatar eye holes need the clipped source white underlay');
assert.ok(avatar.includes('data-avatar-part="pupils"'), 'Avatar expressions need distinct pupils');
const picker = avatar.match(/PICKER_SHAPES[^=]*= \[([^\]]+)\]/)?.[1] ?? '';
const names = [...picker.matchAll(/'([^']+)'/g)].map(match => match[1]);
assert.deepEqual(names, ['hexa', 'flurry', 'sprig', 'stella', 'wisp', 'rime', 'cairn', 'bloom', 'gem', 'lynx']);

// Source-text checks instead of `await import('../apps/web/src/avatar/geometricShapes.ts')`.
// A runtime TS import forces `node --import tsx ...`, which cannot run here
// (no node_modules, and installing packages is not allowed). Reading the
// generated source keeps this gate runnable with plain `node` in CI and offline.
const generated = readFileSync('apps/web/src/avatar/frostlings.gen.ts', 'utf8');
const variants = readFileSync('apps/web/src/avatar/avatarVariants.ts', 'utf8');
const shapesSource = readFileSync('apps/web/src/avatar/geometricShapes.ts', 'utf8');
const declared = [...(generated.match(/FROSTLING_SHAPES = \[([^\]]+)\]/)?.[1] ?? '').matchAll(/"([^"]+)"/g)].map(m => m[1]);
assert.deepEqual(declared, names, 'Generated shape list must match the picker');
assert.ok(/GEOMETRIC_SHAPES[^=]*= REFERENCE_AVATARS/.test(shapesSource), 'GEOMETRIC_SHAPES must reuse the traced reference avatars');
assert.ok(/REFERENCE_AVATARS = Object\.fromEntries\(/.test(variants), 'Reference avatars must be derived from the traced faces');
assert.ok(/outline:\s*face\.body/.test(variants), 'Outline must be the traced body path');
assert.ok(/eyes:\s*face\.eyes/.test(variants), 'Eyes must be the traced eye path');
assert.ok(/\.\.\.\(face\.pupils \? \{ pupils: face\.pupils \} : \{\}\)/.test(variants), 'Pupils must preserve the original expression definition');
const avatarBlock = variants.slice(variants.indexOf('REFERENCE_AVATARS'), variants.indexOf('GROK_EYES_AVATARS'));
assert.ok(!/transform:/.test(avatarBlock), 'Reference avatars must stay flat, not skewed pseudo-3D');
assert.ok(!/pupilColor/.test(avatarBlock), 'Sprig star eyes must use dark centres');
const outlines = declared.map(name => {
  const start = generated.indexOf(`  ${name}: {`);
  assert.ok(start >= 0, `Missing generated character: ${name}`);
  const end = generated.indexOf('\n  },', start);
  const block = generated.slice(start, end < 0 ? undefined : end);
  const body = /body:\s*"([^"]+)"/.exec(block)?.[1];
  const eyes = /eyes:\s*"([^"]+)"/.exec(block)?.[1] ?? '';
  assert.ok(body, `${name} must have a traced body path`);
  assert.ok((eyes.match(/M/g) ?? []).length >= 2, `${name} must have two eye contours`);
  return body;
});
assert.equal(new Set(outlines).size, 10, 'Character silhouettes must be distinct');
assert.ok(readFileSync('apps/web/src/avatar/geometricShapes.ts', 'utf8').includes('= REFERENCE_AVATARS'), 'Reference avatars must be active');
assert.ok(readFileSync('apps/web/index.html', 'utf8').includes('<html lang="ar" dir="rtl">'), 'The interface language and document direction must be Arabic RTL');
console.log('ANU_FRONTEND_SCOPE_VERIFIED');
