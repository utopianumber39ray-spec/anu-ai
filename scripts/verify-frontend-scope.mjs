import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const styles = resolve('apps/web/src/styles');
const hash = createHash('sha256');
for (const name of readdirSync(styles).sort()) {
  hash.update(name);
  hash.update(readFileSync(resolve(styles, name)));
}
assert.equal(hash.digest('hex'), '2cf5069083db0e295653a6cf7c2a340a00e6c194a8cf55019d82451999a2d395', 'Frontend CSS changed beyond the explicitly approved scope');
const chat = readFileSync('apps/web/src/styles/chat.css', 'utf8');
for (const required of ['.app.is-mobile-layout:not(.is-mobile-chat-open) .chat', '.app.is-mobile-layout.is-mobile-chat-open .sidebar', '.app.is-mobile-preview', '.chat__header-right .icon-btn { display: none; }', '@keyframes bot-float', '@keyframes mobile-chat-in', '.chat { min-width: 0; }']) {
  assert.ok(chat.includes(required), `Missing approved mobile navigation rule: ${required}`);
}
const avatar = readFileSync('apps/web/src/avatar/BotAvatar.tsx', 'utf8');
assert.ok(!avatar.includes("from './shapes.gen'"), 'Original bot silhouettes are still active');
assert.ok(avatar.includes('data-avatar-part="body-with-eyes"'), 'Avatar eye holes are not rendered');
assert.ok(avatar.includes('<path d={def.outline} fill="#FFFFFF" />'), 'Avatar eye holes need a white underlay');
const picker = avatar.match(/PICKER_SHAPES[^=]*= \[([^\]]+)\]/)?.[1] ?? '';
const names = [...picker.matchAll(/'([^']+)'/g)].map(match => match[1]);
assert.deepEqual(names, ['rounded', 'hex', 'diamond', 'oval', 'capsule', 'arch', 'shield', 'cube', 'crystal', 'prism', 'kite', 'octagon']);
const { GEOMETRIC_SHAPES } = await import('../apps/web/src/avatar/geometricShapes.ts');
assert.equal(Object.keys(GEOMETRIC_SHAPES).length, 12);
assert.equal(new Set(Object.values(GEOMETRIC_SHAPES).map(def => def.outline)).size, 12, 'Geometric silhouettes must be distinct');
for (const name of names) {
  const def = GEOMETRIC_SHAPES[name];
  assert.ok(def, `Missing geometric shape: ${name}`);
  assert.ok(def.d.endsWith(def.eyes), `${name} eyes must be evenodd holes in its body`);
  assert.equal((def.eyes.match(/M/g) ?? []).length, 2, `${name} must have two eyes`);
  assert.equal('transform' in def, false, `${name} must draw depth in its path rather than skewing a flat shape`);
}
console.log('ANU_FRONTEND_SCOPE_VERIFIED');
