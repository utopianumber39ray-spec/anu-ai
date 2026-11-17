// Generates src/avatar/frostlings.gen.ts from the locally vendored Frostlings SVGs.
// The 90 files under public/assets/avatars/frostlings are the single source of truth:
// each is a potrace trace of the user-supplied reference sheet (10 bodies x 9 expressions).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = resolve(WEB, 'public/assets/avatars/frostlings');
const OUT = resolve(WEB, 'src/avatar/frostlings.gen.ts');

const SHAPES = ['hexa', 'flurry', 'sprig', 'stella', 'wisp', 'rime', 'cairn', 'bloom', 'gem', 'lynx'];
const EXPRESSIONS = ['deadpan', 'fierce', 'curious', 'goofy', 'wide-eyed', 'cozy', 'gentle', 'wink', 'starry'];

const readPaths = svg => [...svg.matchAll(/<path\b([^>]*)>/g)].map(match => {
  const attrs = match[1];
  return {
    d: attrs.match(/\bd="([^"]+)"/)?.[1],
    fill: attrs.match(/\bfill="([^"]+)"/)?.[1],
    rule: attrs.match(/\bfill-rule="([^"]+)"/)?.[1] ?? '',
  };
});

const lines = [];
const push = text => lines.push(text);

push('// GENERATED FILE — run `node apps/web/scripts/gen-frostlings.mjs` after changing assets.');
push('// Source: public/assets/avatars/frostlings/*.svg (traced from the user reference sheet).');
push('export const FROSTLING_VIEWBOX = "-14.4 -14.4 172.8 172.8";');
push('');
push('export interface FrostlingFace {');
push('  /** Body silhouette path (evenodd), painted with the bot palette colour. */');
push('  body: string;');
push('  /** White eye path (evenodd), traced from the reference. */');
push('  eyes: string;');
push('  /** Dark pupil path when the expression has open eyes. */');
push('  pupils?: string;');
push('}');
push('');
push('export const FROSTLING_SHAPES = ' + JSON.stringify(SHAPES) + ' as const;');
push('export const FROSTLING_EXPRESSIONS = ' + JSON.stringify(EXPRESSIONS) + ' as const;');
push('export type FrostlingShape = typeof FROSTLING_SHAPES[number];');
push('export type FrostlingExpression = typeof FROSTLING_EXPRESSIONS[number];');
push('');
push('export const FROSTLING_AVATARS: Record<FrostlingShape, Record<FrostlingExpression, FrostlingFace>> = {');

for (const shape of SHAPES) {
  push(`  ${shape}: {`);
  for (const expression of EXPRESSIONS) {
    const svg = readFileSync(resolve(SRC, `${shape}--${expression}.svg`), 'utf8');
    const paths = readPaths(svg);
    // Every file: [0] white underlay, [1] coloured body (evenodd), [2] white eyes (evenodd), [3] dark pupils (optional).
    const body = paths[1];
    const eyes = paths[2];
    const pupils = paths[3];
    if (!body?.d || !eyes?.d || body.rule !== 'evenodd' || eyes.rule !== 'evenodd') {
      throw new Error(`Unexpected Frostlings SVG structure: ${shape}--${expression}`);
    }
    const face = { body: body.d, eyes: eyes.d, ...(pupils?.d ? { pupils: pupils.d } : {}) };
    push(`    ${expression.includes('-') ? `'${expression}'` : expression}: { body: ${JSON.stringify(face.body)}, eyes: ${JSON.stringify(face.eyes)}${face.pupils ? `, pupils: ${JSON.stringify(face.pupils)}` : ''} },`);
  }
  push('  },');
}
push('};');
push('');

writeFileSync(OUT, lines.join('\n'), 'utf8');
console.log(`FROSTLINGS_GENERATED: ${SHAPES.length} bodies x ${EXPRESSIONS.length} expressions -> ${OUT}`);
