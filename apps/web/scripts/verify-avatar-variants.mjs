import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AVATAR_EXPRESSION_NAMES,
  AVATAR_EXPRESSIONS,
  DEFAULT_AVATAR_EXPRESSIONS,
  GROK_EYES_AVATARS,
  REFERENCE_AVATARS,
  getAvatarFace,
} from '../src/avatar/avatarVariants.ts';

const names = ['hexa', 'flurry', 'sprig', 'stella', 'wisp', 'rime', 'cairn', 'bloom', 'gem', 'lynx'];
const expressions = ['deadpan', 'fierce', 'curious', 'goofy', 'wide-eyed', 'cozy', 'gentle', 'wink', 'starry'];
const allowedKeys = new Set(['viewBox', 'outline', 'eyes', 'pupils', 'pupilColor', 'd']);

function subpaths(d) {
  return d.match(/M/g) ?? [];
}

assert.deepEqual([...AVATAR_EXPRESSION_NAMES], expressions, 'Reference expression order');
assert.equal(Object.keys(AVATAR_EXPRESSIONS).length, names.length, 'Every body has an expression map');

for (const [setName, variants] of Object.entries({ REFERENCE_AVATARS, GROK_EYES_AVATARS })) {
  assert.deepEqual(Object.keys(variants), names, `${setName}: character order`);
  for (const name of names) {
    const def = variants[name];
    assert.equal(def.viewBox, '-14.4 -14.4 172.8 172.8', `${setName}.${name}: viewBox`);
    assert.ok(Object.keys(def).every(key => allowedKeys.has(key)), `${setName}.${name}: ShapeDef keys`);
    assert.ok(def.d.startsWith(def.outline), `${setName}.${name}: body starts d`);
    assert.ok(def.d.endsWith(def.eyes), `${setName}.${name}: eyes end d`);
    assert.ok(subpaths(def.eyes).length >= 2, `${setName}.${name}: eye contours`);
    assert.equal(subpaths(def.outline).length, 1, `${setName}.${name}: one continuous silhouette`);
    assert.ok(def.outline.length < 1600, `${setName}.${name}: smooth hand-drawn curves, not an autotraced pixel staircase`);
    assert.ok((def.outline.match(/C/g) ?? []).length < 70, `${setName}.${name}: bounded curve count`);
    assert.doesNotMatch(def.outline, /\d+\.\d{3,}/, `${setName}.${name}: no dense autotrace coordinates`);
    assert.doesNotMatch(Object.values(def).join(' '), /NaN|Infinity|undefined|url\(|filter|gradient/i, `${setName}.${name}: invalid or heavy SVG`);
  }
}

for (const name of names) {
  assert.equal(GROK_EYES_AVATARS[name].outline, REFERENCE_AVATARS[name].outline, `${name}: identical body`);
  assert.ok(GROK_EYES_AVATARS[name].pupils, `${name}: Grok dark pupils`);
  assert.equal(GROK_EYES_AVATARS[name].pupilColor, undefined, `${name}: default dark pupil color`);

  const faces = AVATAR_EXPRESSIONS[name];
  assert.deepEqual(Object.keys(faces), expressions, `${name}: complete expression matrix`);
  const signatures = new Set();
  for (const expression of expressions) {
    const face = faces[expression];
    assert.ok(face.eyes && subpaths(face.eyes).length >= 2, `${name}.${expression}: two eye contours`);
    assert.doesNotMatch(Object.values(face).join(' '), /NaN|Infinity|url\(|filter|gradient/i, `${name}.${expression}: clean SVG`);
    if (expression === 'cozy') assert.equal(face.pupils, undefined, `${name}.cozy: closed eyes have no pupils`);
    else assert.ok(face.pupils, `${name}.${expression}: visible clean pupils`);
    if (expression === DEFAULT_AVATAR_EXPRESSIONS[name]) {
      assert.equal(face, getAvatarFace(name), `${name}: original expression is the default`);
      assert.equal(face.transform, undefined, `${name}: original face keeps its native coordinates`);
    } else {
      assert.match(face.transform ?? '', /^translate\(-?\d+(?:\.\d+)? -?\d+(?:\.\d+)?\) scale\(\d+(?:\.\d+)?\)$/, `${name}.${expression}: bounded placement transform`);
    }
    signatures.add(`${face.eyes}|${face.pupils}|${face.transform}`);
  }
  assert.equal(signatures.size, expressions.length, `${name}: expressions are distinct`);
}

assert.equal(getAvatarFace('not-a-body'), AVATAR_EXPRESSIONS.hexa.deadpan, 'Unknown body falls back safely');
assert.equal(REFERENCE_AVATARS.gem.pupils, undefined, 'Reference Gem has closed eyes');
assert.equal(REFERENCE_AVATARS.sprig.pupilColor, undefined, 'Reference Sprig has dark star pupils');
assert.equal(REFERENCE_AVATARS.sprig.pupils, AVATAR_EXPRESSIONS.sprig.starry.pupils, 'Sprig stars remain visible as pupils');
assert.ok(REFERENCE_AVATARS.bloom.pupils, 'Reference Bloom has two visible pupils');
assert.ok(REFERENCE_AVATARS.lynx.pupils, 'Reference Lynx has two half-lidded pupils');

const shapes = readFileSync('apps/web/src/avatar/geometricShapes.ts', 'utf8');
assert.ok(shapes.includes('GEOMETRIC_SHAPES: Record<string, ShapeDef> = REFERENCE_AVATARS'), 'Reference set is active');
assert.ok(!shapes.includes('= GROK_EYES_AVATARS'), 'Alternative Grok eyes remain inactive');

const component = readFileSync('apps/web/src/avatar/BotAvatar.tsx', 'utf8');
assert.match(component, /speaking\?: boolean/, 'Speaking prop remains available');
assert.match(component, /reacting\?: boolean/, 'Reacting prop remains available');
assert.match(component, /expression\?: AvatarExpression/, 'Optional expression prop');
assert.match(component, /data-avatar-part="eyes"/, 'Blinkable eye group is rendered');
assert.match(component, /\.\.\/styles\/avatar\.css/, 'Avatar styles are loaded without main.tsx changes');

const css = readFileSync('apps/web/src/styles/avatar.css', 'utf8');
for (const animation of ['avatar-float', 'avatar-blink', 'avatar-react', 'avatar-speaking', 'avatar-talk']) {
  assert.ok(css.includes(`@keyframes ${animation}`), `${animation} exists`);
}
assert.match(css, /@media \(prefers-reduced-motion: reduce\)/, 'Reduced motion is respected');

console.log('AVATAR_VARIANTS_VERIFIED: 10 bodies × 9 expressions (90 faces), reference active, motion contracts present');
