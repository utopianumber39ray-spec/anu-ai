import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const styles = resolve('apps/web/src/styles');
const hash = createHash('sha256');
for (const name of readdirSync(styles).sort()) { hash.update(name); hash.update(readFileSync(resolve(styles, name))); }
assert.equal(hash.digest('hex'), '120532e11560de14d4acb84acfb840f429563ff824c60558039636507c649c51', 'Frontend CSS changed beyond the explicitly approved scope');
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
const { GEOMETRIC_SHAPES } = await import('../apps/web/src/avatar/geometricShapes.ts');
assert.equal(Object.keys(GEOMETRIC_SHAPES).length, 10);
assert.equal(new Set(Object.values(GEOMETRIC_SHAPES).map(def => def.outline)).size, 10, 'Character silhouettes must be distinct');
for (const name of names) {
  const def = GEOMETRIC_SHAPES[name];
  assert.ok(def, `Missing character: ${name}`);
  assert.ok(def.d.startsWith(def.outline), `${name} body outline must be preserved`);
  assert.ok((def.eyes.match(/M/g) ?? []).length >= 2, `${name} must have two eye contours`);
  assert.equal('transform' in def, false, `${name} must be a clean flat character, not a skewed pseudo-3D shape`);
  assert.equal(name === 'gem' ? !def.pupils : !!def.pupils, true, `${name} has the original expression definition`);
}
assert.equal(GEOMETRIC_SHAPES.sprig.pupilColor, undefined, 'Sprig star eyes must use dark centres');
assert.ok(readFileSync('apps/web/src/avatar/geometricShapes.ts', 'utf8').includes('= REFERENCE_AVATARS'), 'Reference avatars must be active');
assert.ok(readFileSync('apps/web/index.html', 'utf8').includes('<html lang="ar" dir="rtl">'), 'The interface language and document direction must be Arabic RTL');
console.log('ANU_FRONTEND_SCOPE_VERIFIED');
