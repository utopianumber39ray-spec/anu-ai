// Verifies the active avatar set is the traced Frostlings pack, not the old generated shapes.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  AVATAR_EXPRESSIONS,
  AVATAR_EXPRESSION_NAMES,
  DEFAULT_AVATAR_EXPRESSIONS,
  GROK_EYES_AVATARS,
  REFERENCE_AVATARS,
  getAvatarFace,
} from '../src/avatar/avatarVariants.ts';
import {
  FROSTLING_AVATARS,
  FROSTLING_EXPRESSIONS,
  FROSTLING_SHAPES,
  FROSTLING_VIEWBOX,
} from '../src/avatar/frostlings.gen.ts';

const names = [...FROSTLING_SHAPES];
const expressions = [...FROSTLING_EXPRESSIONS];
const assetDir = resolve('apps/web/public/assets/avatars/frostlings');

assert.deepEqual(names, ['hexa', 'flurry', 'sprig', 'stella', 'wisp', 'rime', 'cairn', 'bloom', 'gem', 'lynx']);
assert.deepEqual([...AVATAR_EXPRESSION_NAMES], ['deadpan', 'fierce', 'curious', 'goofy', 'wide-eyed', 'cozy', 'gentle', 'wink', 'starry']);
assert.equal(FROSTLING_VIEWBOX, '-14.4 -14.4 172.8 172.8', 'Design viewBox preserved for slot sizing');
assert.equal(readdirSync(assetDir).filter(file => file.endsWith('.svg')).length, 90, '90 vendored source SVGs');

const pathsOf = svg => [...svg.matchAll(/<path\b([^>]*)>/g)].map(match => ({
  d: match[1].match(/\bd="([^"]+)"/)?.[1],
  rule: match[1].match(/\bfill-rule="([^"]+)"/)?.[1] ?? '',
}));

const area = path => {
  const nums = (path.match(/-?\d+\.?\d*/g) ?? []).map(Number);
  const xs = [];
  const ys = [];
  for (let i = 0; i < nums.length; i += 2) {
    xs.push(nums[i]);
    ys.push(nums[i + 1] ?? 0);
  }
  return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
};

for (const name of names) {
  assert.equal(Object.keys(FROSTLING_AVATARS[name]).length, 9, `${name}: nine traced expressions`);
  assert.deepEqual(Object.keys(AVATAR_EXPRESSIONS[name]), expressions, `${name}: expression matrix`);
  assert.ok(DEFAULT_AVATAR_EXPRESSIONS[name], `${name}: has a lineup default`);

  const seen = new Set();
  for (const expression of expressions) {
    const face = FROSTLING_AVATARS[name][expression];
    assert.ok(face?.body && face?.eyes, `${name}.${expression}: body and eyes present`);
    assert.notEqual(face.body, face.eyes, `${name}.${expression}: traced body is not the eye path`);
    assert.doesNotMatch(`${face.body}${face.eyes}${face.pupils ?? ''}`, /NaN|Infinity|undefined|url\(|filter|gradient/i, `${name}.${expression}: clean SVG`);

    // Fidelity: the rendered data must be byte-for-byte the vendored traced asset.
    const source = readFileSync(resolve(assetDir, `${name}--${expression}.svg`), 'utf8');
    const paths = pathsOf(source);
    assert.equal(face.underlay, paths[0].d, `${name}.${expression}: white underlay matches source SVG`);
    assert.equal(face.body, paths[1].d, `${name}.${expression}: body matches source SVG`);
    assert.equal(face.eyes, paths[2].d, `${name}.${expression}: eyes match source SVG`);
    assert.equal(face.pupils, paths[3]?.d, `${name}.${expression}: pupils match source SVG`);
    // The clip contour must be the body's own outer subpath, so the underlay can
    // never paint outside the coloured silhouette.
    const contours = face.body.match(/M[^M]*/g) ?? [];
    assert.ok(contours.includes(face.silhouette), `${name}.${expression}: silhouette is a body contour`);
    assert.equal(face.silhouette, [...contours].sort((a, b) => area(b) - area(a))[0], `${name}.${expression}: silhouette is the outer contour`);
    assert.equal(paths[1].rule, 'evenodd', `${name}.${expression}: evenodd body`);
    assert.equal(paths[2].rule, 'evenodd', `${name}.${expression}: evenodd eyes`);
    if (expression === 'cozy') assert.equal(face.pupils, undefined, `${name}.cozy: closed eyes have no pupils`);
    else assert.ok(face.pupils, `${name}.${expression}: open eyes have traced pupils`);
    seen.add(`${face.body}|${face.eyes}|${face.pupils ?? ''}`);
    assert.equal(getAvatarFace(name, expression), face, `${name}.${expression}: resolver returns the traced face`);
  }
  assert.equal(seen.size, 9, `${name}: expressions are distinct`);
  assert.equal(getAvatarFace(name), FROSTLING_AVATARS[name][DEFAULT_AVATAR_EXPRESSIONS[name]], `${name}: default is the lineup expression`);
}

assert.equal(getAvatarFace('not-a-body'), FROSTLING_AVATARS.hexa.deadpan, 'Unknown body falls back safely');
assert.equal(REFERENCE_AVATARS.hexa.viewBox, FROSTLING_VIEWBOX, 'Active shape viewBox comes from Frostlings');
assert.equal(REFERENCE_AVATARS.hexa.outline, FROSTLING_AVATARS.hexa.deadpan.body, 'Active shape body is traced');
assert.equal(GROK_EYES_AVATARS, REFERENCE_AVATARS, 'Grok eyes remain an inactive alias of the traced set');

const shapes = readFileSync('apps/web/src/avatar/geometricShapes.ts', 'utf8');
assert.ok(shapes.includes('GEOMETRIC_SHAPES: Record<string, ShapeDef> = REFERENCE_AVATARS'), 'Reference set is active');

const component = readFileSync('apps/web/src/avatar/BotAvatar.tsx', 'utf8');
assert.match(component, /speaking\?: boolean/, 'Speaking prop remains available');
assert.match(component, /reacting\?: boolean/, 'Reacting prop remains available');
assert.match(component, /expression\?: AvatarExpression/, 'Optional expression prop');
assert.match(component, /data-avatar-part="eyes"/, 'Blinkable eye group is rendered');
assert.match(component, /FROSTLING_VIEWBOX/, 'Frostlings viewBox drives the SVG');
assert.match(component, /\.\.\/styles\/avatar\.css/, 'Avatar styles are loaded without main.tsx changes');

const css = readFileSync('apps/web/src/styles/avatar.css', 'utf8');
for (const animation of ['avatar-float', 'avatar-blink', 'avatar-react', 'avatar-speaking', 'avatar-talk', 'avatar-working']) {
  assert.ok(css.includes(`@keyframes ${animation}`), `${animation} exists`);
}
assert.match(css, /@media \(prefers-reduced-motion: reduce\)/, 'Reduced motion is respected');

assert.ok(!existsSync('apps/web/src/avatar/shapes.gen.ts'), 'Old generated shape data removed');
assert.ok(!existsSync('apps/web/scripts/gen-shapes.mjs'), 'Old shape generator removed');

console.log('AVATAR_VARIANTS_VERIFIED: 10 traced Frostlings x 9 expressions (90 faces), old generated shapes removed, motion contracts present');
