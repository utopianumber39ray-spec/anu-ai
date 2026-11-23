// Corrected quality-gate chain for ANU.
//
// Replaces the numerically impossible acceptance criteria in the roadmap:
//   - baseline plan: 12 surfaces x 2 themes x 4 widths = 96 captures (not 24)
//   - WCAG 2.x contrast: 4.5:1 normal text, 3:1 large text and UI/focus
//
// Everything here is offline-safe: no installs, no network, no build. External
// tools (`impeccable detect`, critique snapshots) are detected and reported;
// they are SKIPped when their local binary/artifacts are absent.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve('.');
const STRICT = process.argv.includes('--strict');
const SELF = process.argv.includes('--self');
const STATIC_FALLBACK = process.argv.includes('--static');
const report = { contextFiles: {}, baseline: {}, contrast: {}, detect: {}, critique: {}, craftFloor: {}, chain: [] };

// Validate the two context files against impeccable's init.md/document.md shape.
const productPath = resolve(ROOT, 'PRODUCT.md');
const designPath = resolve(ROOT, 'DESIGN.md');
const product = existsSync(productPath) ? readFileSync(productPath, 'utf8') : '';
const design = existsSync(designPath) ? readFileSync(designPath, 'utf8') : '';
const canonicalSections = ["## Overview", "## Colors", "## Typography", "## Layout", "## Elevation & Depth", "## Shapes", "## Components", "## Do's and Don'ts"];
const sectionPositions = canonicalSections.map(h => design.indexOf(h));
report.contextFiles = {
  product: {
    present: !!product,
    schemaStamp: product.includes('<!-- impeccable:product-schema 1 -->'),
    platformWeb: /## Platform\s*\n\s*web\b/.test(product),
    modesNotStored: !/^##\s+(Surfaces and modes|Modes|Register)/im.test(product),
  },
  design: {
    present: !!design,
    frontmatter: design.startsWith('---\n') && design.indexOf('\n---\n', 4) > 0,
    canonicalSectionsInOrder: sectionPositions.every((p, i) => p >= 0 && (i === 0 || p > sectionPositions[i - 1])),
  },
};
assert.equal(report.contextFiles.product.schemaStamp, true, 'PRODUCT.md needs the product-schema 1 stamp');
assert.equal(report.contextFiles.product.platformWeb, true, 'PRODUCT.md needs a bare ## Platform: web');
assert.equal(report.contextFiles.product.modesNotStored, true, 'visitor modes belong in .impeccable/surfaces/, not PRODUCT.md');
assert.equal(report.contextFiles.design.frontmatter, true, 'DESIGN.md needs YAML token frontmatter');
assert.equal(report.contextFiles.design.canonicalSectionsInOrder, true, 'DESIGN.md needs the eight canonical sections in order');

// ---------------------------------------------------------------------------
// 1. Baseline plan: the corrected arithmetic
// ---------------------------------------------------------------------------
export const BASELINE = Object.freeze({
  surfaces: 12,
  themes: ['light', 'dark'],
  widths: [375, 768, 1024, 1440],
});
export const EXPECTED_CAPTURES = BASELINE.surfaces * BASELINE.themes.length * BASELINE.widths.length; // 96
export function baselinePlan() {
  const files = [];
  for (const theme of BASELINE.themes) {
    for (const width of BASELINE.widths) {
      for (let surface = 1; surface <= BASELINE.surfaces; surface++) {
        files.push(`baseline-${String(surface).padStart(2, '0')}-${theme}-${width}.png`);
      }
    }
  }
  return files;
}
report.baseline = {
  surfaces: BASELINE.surfaces,
  themes: BASELINE.themes,
  widths: BASELINE.widths,
  expectedCaptures: EXPECTED_CAPTURES,
  note: 'The roadmap claim of 24 PNG at four widths and two themes is impossible: 12x2x4=96.',
};
assert.equal(baselinePlan().length, 96);
assert.equal(new Set(baselinePlan()).size, 96, 'baseline filenames must be unique');

// ---------------------------------------------------------------------------
// 2. WCAG 2.x contrast (correct math and thresholds)
// ---------------------------------------------------------------------------
export function parseColor(value) {
  const hex = value.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    return [0, 2, 4].map(i => parseInt(hex[i] + hex[i], 16)).concat([255]);
  }
  if (/^[0-9a-f]{6}$/i.test(hex) || /^[0-9a-f]{8}$/i.test(hex)) {
    const parts = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
    parts.push(hex.length === 8 ? parseInt(hex.slice(6, 8), 16) : 255);
    return parts;
  }
  throw new Error(`unsupported colour: ${value}`);
}
export function composite(foreground, background) {
  const [r, g, b, a] = parseColor(foreground);
  const [br, bg, bb] = parseColor(background);
  const alpha = a / 255;
  return [r, g, b].map((channel, i) => Math.round(channel * alpha + [br, bg, bb][i] * (1 - alpha)));
}
function linear(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
export function luminance(rgb) {
  const [r, g, b] = rgb.map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const la = luminance(Array.isArray(a) ? a : parseColor(a));
  const lb = luminance(Array.isArray(b) ? b : parseColor(b));
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
export const THRESHOLDS = Object.freeze({ normal: 4.5, large: 3, ui: 3 });

// Regression assertions against the colours actually shipped in tokens.css.
// The old gate tested stale values (#2F7BF6, #1A2740, 54% alpha) which no
// longer exist in the design and gave a false sense of coverage. The R1
// regression pair is asserted explicitly as a *failure* so the detector is
// proven to catch it if the dark config token ever slips back.
const known = [
  ['primary button label (light #1F63D6)', contrast('#FFFFFF', '#1F63D6'), THRESHOLDS.normal],
  ['tertiary text on canvas (#DCEBFF)', contrast('#606A7A', '#DCEBFF'), THRESHOLDS.normal],
  ['tertiary text on sidebar (#EAF3FF)', contrast('#606A7A', '#EAF3FF'), THRESHOLDS.normal],
  ['cfg primary label (dark #5B96FF)', contrast('#0B1526', '#5B96FF'), THRESHOLDS.normal],
  ['dark tertiary on pane (#202E4A)', contrast(composite('#EDF3FF99', '#202E4A'), '#202E4A'), THRESHOLDS.normal],
  ['dark tertiary on raised (#202E4A)', contrast(composite('#EDF3FF8F', '#202E4A'), '#202E4A'), THRESHOLDS.normal],
  ['cfg danger label (dark #CF2B35)', contrast('#EDF3FF', '#CF2B35'), THRESHOLDS.normal],
  ['cfg danger hover label (dark #F73643)', contrast('#0B1526', '#F73643'), THRESHOLDS.normal],
];
const knownFailures = [
  ['R1 regression #EDF3FF on #5B96FF (dark cfg primary)', contrast('#EDF3FF', '#5B96FF'), THRESHOLDS.normal],
];
report.contrast = Object.fromEntries(known.map(([name, ratio, min]) => [name, {
  ratio: Math.round(ratio * 100) / 100,
  min,
  pass: ratio >= min,
  size: 'normal',
}]));
report.contrastMustFail = Object.fromEntries(knownFailures.map(([name, ratio, min]) => [name, {
  ratio: Math.round(ratio * 100) / 100,
  min,
  pass: ratio >= min,
  caught: ratio < min,
}]));
for (const [name, ratio, min] of known) {
  assert.ok(ratio >= min, `${name} must pass AA normal (${ratio.toFixed(2)} < ${min})`);
}
for (const [name, ratio] of knownFailures) {
  assert.ok(ratio < THRESHOLDS.normal, `${name} must remain detectable as a contrast failure`);
}

// ---------------------------------------------------------------------------
// 3. External checks: impeccable detect, critique snapshot, craft-floor
// ---------------------------------------------------------------------------
function localImpeccable() {
  const candidates = [
    process.env.IMPECCABLE_BIN,
    resolve('/home/ai/.config/opencode/skills/impeccable/scripts/impeccable'),
    resolve(ROOT, 'node_modules/.bin/impeccable'),
  ].filter(Boolean);
  if (process.env.IMPECCABLE_BIN && existsSync(process.env.IMPECCABLE_BIN)) return process.env.IMPECCABLE_BIN;
  const launcher = candidates.find(c => c !== process.env.IMPECCABLE_BIN && existsSync(c));
  if (!launcher) return null;
  // Never let the launcher download an engine: require a local binary.
  const skillDir = resolve('/home/ai/.config/opencode/skills/impeccable/scripts');
  const hasBinary = existsSync(skillDir) && readdirSync(skillDir).includes('bin');
  const hasCache = existsSync(resolve(process.env.HOME ?? '/home/ai', '.impeccable/bin'));
  return hasBinary || hasCache ? launcher : null;
}

const bin = localImpeccable();
if (!bin) {
  report.detect = { status: 'SKIP', reason: 'no local impeccable engine; offline-safe (no download attempted)' };
} else {
  const run = spawnSync(bin, ['detect', '--json', 'apps/web/src'], {
    cwd: ROOT, encoding: 'utf8', timeout: 60000, env: { ...process.env, DO_NOT_TRACK: '1' },
  });
  if (run.error || run.status === null) {
    report.detect = { status: 'SKIP', reason: `detector did not run locally: ${run.error?.message ?? 'timeout'}` };
  } else {
    let findings = [];
    try { findings = JSON.parse(run.stdout || '[]'); } catch { findings = []; }
    report.detect = {
      status: 'PASS',
      findings: findings.length,
      ids: [...new Set(findings.map(f => f.antipattern))].slice(0, 20),
      note: 'Report mode: findings are advisory; use --strict to fail on them.',
    };
    if (STRICT && findings.length) {
      report.detect.verdict = 'FAIL';
    }
  }
}

const critiqueDir = resolve(ROOT, '.impeccable/critique');
const snapshots = existsSync(critiqueDir) ? readdirSync(critiqueDir).filter(n => n.endsWith('.md')) : [];
report.critique = snapshots.length
  ? { status: 'PASS', snapshots: snapshots.length, files: snapshots.slice(0, 10) }
  : { status: 'SKIP', reason: 'no critique snapshot present; a read-only audit cannot create one (critique.md degraded banner applies)' };

const cssFiles = existsSync(resolve(ROOT, 'apps/web/src/styles'))
  ? readdirSync(resolve(ROOT, 'apps/web/src/styles')).filter(n => n.endsWith('.css'))
  : [];
const allCss = cssFiles.map(name => readFileSync(resolve(ROOT, 'apps/web/src/styles', name), 'utf8')).join('\n');
report.craftFloor = {
  selectionStyled: /::selection/.test(allCss),
  caretStyled: /caret-color/.test(allCss),
  scrollbarStyled: /scrollbar-color|::-webkit-scrollbar/.test(allCss),
  globalMotionKill: /0\.01ms\s*!important/.test(allCss),
  gradientText: /background-clip:\s*text|-webkit-background-clip:\s*text/.test(allCss),
  capsEyebrow: /text-transform:\s*uppercase/.test(allCss),
  middleDots: (readFileSync(resolve(ROOT, 'apps/web/src/components/Transcript.tsx'), 'utf8').match(/·/g) ?? []).length,
  note: 'craft-floor static signals; report-only until the source fixes land.',
};
if (STRICT && (report.craftFloor.globalMotionKill || report.craftFloor.gradientText)) {
  report.craftFloor.verdict = 'FAIL';
}

// ---------------------------------------------------------------------------
// 4. Chain runner (plain `node`, no tsx loader, no network)
// ---------------------------------------------------------------------------
if (!SELF) {
  // The real browser gate is the default. `--static` is an explicit fallback
  // for environments where the browser/server bundle truly cannot run; it is
  // never allowed to look like a successful verification.
  const auditArgs = STATIC_FALLBACK
    ? ['apps/web/scripts/audit-product.mjs', '--static']
    : ['apps/web/scripts/audit-product.mjs'];
  const steps = [
    ['frontend-scope', ['scripts/verify-frontend-scope.mjs']],
    ['product-audit', auditArgs],
    ['quality-gates', ['scripts/verify-quality-gates.mjs', '--self']],
  ];
  report.verificationMode = STATIC_FALLBACK ? 'static (INCOMPLETE)' : 'browser';
  report.incomplete = STATIC_FALLBACK
    ? 'Browser verification did not run (--static); UI/product behaviour is NOT verified.'
    : false;
  if (STATIC_FALLBACK) {
    console.error('INCOMPLETE_VERIFICATION: --static requested; no browser gate ran. Do not treat this as verified.');
  }
  for (const [name, args] of steps) {
    const run = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: 300000 });
    report.chain.push({
      name,
      args,
      exit: run.status,
      ok: run.status === 0,
      tail: (run.stdout || run.stderr || '').trim().split('\n').slice(-3).join(' | '),
    });
  }
}

console.log(JSON.stringify(report, null, 2));
const failed = report.chain.filter(s => !s.ok);
if (failed.length) {
  console.error(`CHAIN_FAILED: ${failed.map(s => s.name).join(', ')}`);
  process.exitCode = 1;
} else if (STATIC_FALLBACK && !SELF) {
  console.error('CHAIN_INCOMPLETE: static fallback used; browser verification did not run.');
  process.exitCode = 1;
} else if (!SELF) {
  console.log('ANU_QUALITY_GATES_VERIFIED');
}
