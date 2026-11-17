// Renders the full avatar matrix in a real browser and checks geometry + console.
// Focus: clean cubic outlines and Bloom eyes fitting inside the flower's solid centre.
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import {
  AVATAR_EXPRESSION_NAMES,
  AVATAR_EXPRESSIONS,
  DEFAULT_AVATAR_EXPRESSIONS,
  REFERENCE_AVATARS,
} from '../src/avatar/avatarVariants.ts';

const OUT = '/tmp/opencode';
mkdirSync(OUT, { recursive: true });
const names = Object.keys(REFERENCE_AVATARS);
const expressions = [...AVATAR_EXPRESSION_NAMES];
const fills = ['#2E7CF6', '#8A5CF6', '#EC3F91', '#F2691A', '#F5A623', '#12B39A', '#2E7CF6', '#8A5CF6', '#EC3F91', '#F2691A'];

function svgFor(name, expression, size) {
  const def = REFERENCE_AVATARS[name];
  const face = AVATAR_EXPRESSIONS[name][expression];
  const draw = size * 55.2 / 36;
  const transform = face.transform ? ` transform="${face.transform}"` : '';
  return `<svg width="${draw}" height="${draw}" viewBox="${def.viewBox}" style="overflow:visible" data-char="${name}" data-expr="${expression}">
    <path class="body" d="${def.outline}" fill="#fff"/>
    <path class="colored" d="${def.outline}" fill="${fills[names.indexOf(name)]}"/>
    <g${transform}>
      <path class="eyes" d="${face.eyes}" fill="#fff" fill-rule="evenodd"/>
      ${face.pupils ? `<path class="pupils" d="${face.pupils}" fill="#11162D"/>` : ''}
      ${face.highlights ? `<path class="highlights" d="${face.highlights}" fill="#fff"/>` : ''}
    </g>
  </svg>`;
}

const cells = names.flatMap(name => expressions.map((expression, i) =>
  `<div class="cell" data-grid="${i < 5 ? 'large' : 'small'}">${svgFor(name, expression, i < 5 ? 120 : 24)}<b>${name} · ${expression}</b></div>`)).join('');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
* { box-sizing: border-box; } body { margin: 0; background: #eef2f8; font-family: Arial, sans-serif; }
main { padding: 16px; } h1 { font-size: 16px; }
.grid { display: grid; grid-template-columns: repeat(10, 1fr); gap: 4px; }
.cell { background: #fff; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding: 6px; min-height: 120px; }
.cell b { font-size: 8px; color: #556; }
svg { display: block; pointer-events: none; }
</style></head><body><main><h1>ANU avatar visual proof — 10 bodies × 9 expressions, large + small</h1><div class="grid">${cells}</div></main></body></html>`;
writeFileSync(`${OUT}/avatar-visual-proof.html`, html);

const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium' });
const page = await browser.newPage({ viewport: { width: 1180, height: 1400 }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(e.message));
try {
  await page.goto(`file://${OUT}/avatar-visual-proof.html`);
  await page.waitForSelector('.cell svg');
  assert.equal(await page.locator('.cell').count(), names.length * expressions.length, 'full matrix rendered');

  const geometry = await page.locator('.cell svg').evaluateAll(svgs => svgs.map(svg => {
    const vb = svg.viewBox.baseVal;
    const body = svg.querySelector('.colored').getBBox();
    const eyePath = svg.querySelector('.eyes');
    const faceGroup = eyePath.parentElement;
    const t = faceGroup?.getAttribute('transform')?.match(/translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\)/);
    const tx = t ? Number(t[1]) : 0, ty = t ? Number(t[2]) : 0, sc = t ? Number(t[3]) : 1;
    const e = eyePath.getBBox();
    const corners = [[e.x, e.y], [e.x + e.width, e.y], [e.x, e.y + e.height], [e.x + e.width, e.y + e.height]]
      .map(([x, y]) => ({ x: x * sc + tx, y: y * sc + ty }));
    const eyes = {
      x: Math.min(...corners.map(c => c.x)), y: Math.min(...corners.map(c => c.y)),
      w: Math.max(...corners.map(c => c.x)) - Math.min(...corners.map(c => c.x)),
      h: Math.max(...corners.map(c => c.y)) - Math.min(...corners.map(c => c.y)),
    };
    const inside = b => b.x >= vb.x && b.y >= vb.y && b.x + b.w <= vb.x + vb.width && b.y + b.h <= vb.y + vb.height;
    return {
      char: svg.dataset.char, expr: svg.dataset.expr,
      bodyInside: body.x >= vb.x && body.y >= vb.y && body.x + body.width <= vb.x + vb.width && body.y + body.height <= vb.y + vb.height,
      eyesInside: inside(eyes),
      body: { x: body.x, y: body.y, w: body.width, h: body.height },
      eyes,
    };
  }));
  const bad = geometry.filter(g => !g.bodyInside || !g.eyesInside);
  assert.deepEqual(bad, [], 'all bodies and eyes stay inside the unclipped viewBox');

  // Bloom's face must sit in the flower's solid centre, clear of the concave notches.
  const bloom = geometry.filter(g => g.char === 'bloom');
  for (const g of bloom) {
    assert.ok(g.eyes.x >= 52 && g.eyes.x + g.eyes.w <= 92,
      `bloom.${g.expr}: eyes clear of side notches (got ${g.eyes.x.toFixed(1)}..${(g.eyes.x + g.eyes.w).toFixed(1)})`);
    assert.ok(g.eyes.y >= 68 && g.eyes.y + g.eyes.h <= 94,
      `bloom.${g.expr}: eyes within flower centre vertically (got ${g.eyes.y.toFixed(1)}..${(g.eyes.y + g.eyes.h).toFixed(1)})`);
  }

  // Clean, hand-authored cubic outlines: bounded curve count, no noisy 3+ decimal coordinates.
  for (const name of names) {
    const outline = REFERENCE_AVATARS[name].outline;
    assert.ok((outline.match(/C/g) ?? []).length <= 60, `${name}: hand-authored outline segment count`);
    assert.doesNotMatch(outline, /\d+\.\d{3,}/, `${name}: outline coordinates use <= 2 decimals`);
    for (const expression of expressions) {
      const eyes = AVATAR_EXPRESSIONS[name][expression].eyes;
      assert.ok((eyes.match(/C/g) ?? []).length <= 70, `${name}.${expression}: clean eye contours`);
    }
  }
  assert.equal(DEFAULT_AVATAR_EXPRESSIONS.bloom, 'gentle', 'Bloom default expression unchanged');

  await page.locator('.grid').screenshot({ path: `${OUT}/avatar-visual-proof.png`, animations: 'disabled' });
  assert.deepEqual(errors, [], 'no browser console or page errors');
  console.log('AVATAR_VISUAL_VERIFIED: 90 avatars, clean cubic outlines, Bloom eyes inside flower centre, no clipping or console errors');
} finally {
  await browser.close();
}
