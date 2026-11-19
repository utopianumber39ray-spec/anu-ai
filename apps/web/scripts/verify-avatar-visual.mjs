// Renders the full traced-Frostlings matrix in a real browser and checks geometry + console.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { AVATAR_EXPRESSION_NAMES, DEFAULT_AVATAR_EXPRESSIONS, REFERENCE_AVATARS } from '../src/avatar/avatarVariants.ts';
import { cueEyePaths } from '../src/avatar/cueEyes.ts';
import { FROSTLING_AVATARS, FROSTLING_SHAPES, FROSTLING_VIEWBOX } from '../src/avatar/frostlings.gen.ts';

const OUT = '/tmp/opencode';
mkdirSync(OUT, { recursive: true });
const names = [...FROSTLING_SHAPES];
const expressions = [...AVATAR_EXPRESSION_NAMES];
const fills = ['#2E86E0', '#7B68E6', '#E2588B', '#E96D39', '#E1A920', '#1FA189'];
const assetDir = resolve('apps/web/public/assets/avatars/frostlings');

function svgFor(name, expression, size) {
  const face = FROSTLING_AVATARS[name][expression];
  const draw = size * 55.2 / 36;
  const clip = `clip-${name}-${expression}`;
  // Render the SAME unified Cue eye layer BotAvatar paints on top of the traced body.
  const cue = cueEyePaths(face.eyes, face.pupils, face.body);
  return `<svg width="${draw}" height="${draw}" viewBox="${FROSTLING_VIEWBOX}" style="overflow:visible" data-char="${name}" data-expr="${expression}">
    <defs>
      <clipPath id="${clip}"><path d="${face.silhouette}"/></clipPath>
      <clipPath id="${clip}-cue"><path d="${cue.rings}"/></clipPath>
    </defs>
    <path class="body" d="${face.underlay}" fill="#fff" clip-path="url(#${clip}-cue)"/>
    <path class="colored" d="${face.body}" fill="${fills[names.indexOf(name) % fills.length]}" fill-rule="evenodd"/>
    <path class="eyes" d="${cue.rings}" fill="#fff"/>
    <path class="pupils" d="${cue.ovals}" fill="#11162D" stroke="#11162D" stroke-width="${cue.open ? 0 : 1.6}" stroke-linecap="round"/>
  </svg>`;
}

const cells = names.flatMap(name => expressions.map((expression, i) =>
  `<div class="cell">${svgFor(name, expression, i < 5 ? 120 : 24)}<b>${name} · ${expression}</b></div>`)).join('');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
* { box-sizing: border-box; } body { margin: 0; background: #eef2f8; font-family: Arial, sans-serif; }
main { padding: 16px; } h1 { font-size: 16px; }
.grid { display: grid; grid-template-columns: repeat(9, 1fr); gap: 3px; }
.cell { background: #fff; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding: 5px; min-height: 118px; }
.cell b { font-size: 8px; color: #556; }
svg { display: block; pointer-events: none; }
</style></head><body><main><h1>ANU Frostlings visual proof — 10 traced bodies × 9 expressions, large + small</h1><div class="grid">${cells}</div></main></body></html>`;
writeFileSync(`${OUT}/avatar-visual-proof.html`, html);

const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1500 }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('pageerror', error => errors.push(error.message));
try {
  await page.goto(`file://${OUT}/avatar-visual-proof.html`);
  await page.waitForSelector('.cell svg');
  assert.equal(await page.locator('.cell').count(), 90, 'full matrix rendered');

  const geometry = await page.locator('.cell svg').evaluateAll(svgs => svgs.map(svg => {
    const vb = svg.viewBox.baseVal;
    const body = svg.querySelector('.colored').getBBox();
    const eyes = svg.querySelector('.eyes').getBBox();
    const inside = box => box.x >= vb.x && box.y >= vb.y && box.x + box.width <= vb.x + vb.width && box.y + box.height <= vb.y + vb.height;
    return {
      char: svg.dataset.char,
      expr: svg.dataset.expr,
      bodyInside: inside(body),
      eyesInside: inside(eyes),
      eyesOnBody: eyes.x >= body.x - 1 && eyes.y >= body.y - 1
        && eyes.x + eyes.width <= body.x + body.width + 1
        && eyes.y + eyes.height <= body.y + body.height + 1,
      body: { x: body.x, y: body.y, w: body.width, h: body.height },
      eyes: { x: eyes.x, y: eyes.y, w: eyes.width, h: eyes.height },
    };
  }));

  const bad = geometry.filter(g => !g.bodyInside || !g.eyesInside || !g.eyesOnBody);
  assert.deepEqual(bad.map(g => `${g.char}.${g.expr}`), [], 'all traced bodies and eyes stay inside the viewBox and on the body');

  // The active shape descriptors must be the traced lineup faces, not the old generated ones.
  for (const name of names) {
    assert.equal(
      REFERENCE_AVATARS[name].outline,
      FROSTLING_AVATARS[name][DEFAULT_AVATAR_EXPRESSIONS[name]].body,
      `${name}: active shape uses the traced lineup face`,
    );
    const source = readFileSync(resolve(assetDir, `${name}--deadpan.svg`), 'utf8');
    assert.ok(source.includes('data-source="reference-original.png"'), `${name}: source SVG is a reference trace`);
  }
  assert.equal(REFERENCE_AVATARS.bloom.viewBox, FROSTLING_VIEWBOX, 'Bloom uses the traced viewBox');

  await page.locator('.grid').screenshot({ path: `${OUT}/avatar-visual-proof.png`, animations: 'disabled' });
  assert.deepEqual(errors, [], 'no browser console or page errors');
  console.log('AVATAR_VISUAL_VERIFIED: 90 traced Frostlings, eyes on body, no clipping or console errors');
} finally {
  await browser.close();
}
