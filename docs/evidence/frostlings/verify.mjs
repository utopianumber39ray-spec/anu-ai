#!/usr/bin/env node
// Validation for the ANU Frostlings SVG asset pack. Node 24+, ESM, built-ins only.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = dirname(fileURLToPath(import.meta.url));
const failures = [];
const fail = (msg) => failures.push(msg);

// Folder -> exact number of .svg files expected.
const EXPECT = [
  ['avatars', 90],
  ['lineup', 10],
  ['dark-row', 10],
  ['expressions', 9],
  ['app-icons', 9],
  ['bodies', 10],
  ['faces', 9],
];

// ---------- config ----------
let config;
try {
  config = JSON.parse(readFileSync(join(BASE, 'config.json'), 'utf8'));
} catch (e) {
  fail(`config.json could not be read/parsed: ${e.message}`);
}

// ---------- collect + count folder SVGs ----------
const svgFiles = []; // { abs, rel, category }
for (const [folder, expected] of EXPECT) {
  const dir = join(BASE, folder);
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    fail(`MISSING DIR: ${folder}/ (expected ${expected} SVG files)`);
    continue;
  }
  const files = readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.svg'));
  if (files.length !== expected) {
    fail(`COUNT: ${folder}/ has ${files.length} SVG files, expected exactly ${expected}`);
  }
  for (const f of files) {
    svgFiles.push({ abs: join(dir, f), rel: `${folder}/${f}`, category: folder });
  }
}

// ---------- structural validation of one SVG ----------
function validateSvg(text, { isAvatar = false } = {}) {
  const errs = [];

  // Root element is <svg> (allow an optional XML declaration / leading comment).
  if (!/^\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--[\s\S]*?-->\s*)?<svg\b/.test(text)) {
    errs.push('does not start with <svg');
  }
  if (!text.includes('xmlns="http://www.w3.org/2000/svg"')) {
    errs.push('missing xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/\bviewBox\s*=/.test(text)) {
    errs.push('missing viewBox=');
  }
  for (const bad of ['NaN', 'Infinity', 'undefined']) {
    if (text.includes(bad)) errs.push(`contains forbidden token "${bad}"`);
  }
  if (/\sd\s*=\s*(["'])\s*\1/.test(text)) {
    errs.push('contains empty d=""');
  }

  // Balanced-tag stack check on the tags the generator is allowed to emit.
  const stack = [];
  const tagRe = /<\/?(svg|g|path|rect|symbol|defs|use)\b([^>]*)>/g;
  let m;
  while ((m = tagRe.exec(text)) !== null) {
    const raw = m[0];
    const name = m[1];
    const attrs = m[2] || '';
    if (raw.startsWith('</')) {
      const top = stack.pop();
      if (top !== name) {
        errs.push(`unbalanced </${name}> (expected </${top ?? 'nothing'}>)`);
        break;
      }
    } else if (!/\/\s*$/.test(attrs)) {
      stack.push(name); // opening tag that is not self-closing
    }
  }
  if (stack.length) errs.push(`unclosed tags: ${stack.join(', ')}`);

  if (isAvatar) {
    const paths = (text.match(/<path\b/g) || []).length;
    if (paths < 2) errs.push(`avatar has only ${paths} <path> elements (need >= 2)`);
  }
  return errs;
}

let structurallyValid = 0;
for (const entry of svgFiles) {
  let text;
  try {
    text = readFileSync(entry.abs, 'utf8');
  } catch (e) {
    fail(`READ: ${entry.rel}: ${e.message}`);
    continue;
  }
  const errs = validateSvg(text, { isAvatar: entry.category === 'avatars' });
  if (errs.length) {
    for (const err of errs) fail(`SVG ${entry.rel}: ${err}`);
  } else {
    structurallyValid++;
  }
}

// ---------- sprite.svg ----------
let spriteSymbols = 0;
const spritePath = join(BASE, 'sprite.svg');
if (!existsSync(spritePath)) {
  fail('MISSING FILE: sprite.svg');
} else {
  const text = readFileSync(spritePath, 'utf8');
  spriteSymbols = (text.match(/<symbol\b/g) || []).length;
  if (spriteSymbols < 99) {
    fail(`sprite.svg has ${spriteSymbols} <symbol> entries, expected at least 99`);
  }
  const errs = validateSvg(text);
  if (errs.length) {
    for (const err of errs) fail(`SVG sprite.svg: ${err}`);
  } else {
    structurallyValid++;
  }
}

// ---------- manifest.json ----------
let manifestCount = 0;
const manifestPath = join(BASE, 'manifest.json');
if (!existsSync(manifestPath)) {
  fail('MISSING FILE: manifest.json');
} else {
  let data;
  try {
    data = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch (e) {
    fail(`manifest.json is not valid JSON: ${e.message}`);
  }
  if (data !== undefined) {
    const paths = [];
    const walk = (v) => {
      if (typeof v === 'string') {
        if (/\.svg$/i.test(v.trim())) paths.push(v.trim());
      } else if (Array.isArray(v)) {
        v.forEach(walk);
      } else if (v && typeof v === 'object') {
        Object.values(v).forEach(walk);
      }
    };
    walk(data);
    manifestCount = paths.length;
    for (const p of paths) {
      let full = isAbsolute(p) ? p : join(BASE, p);
      if (!existsSync(full) && !p.includes('/')) {
        for (const [folder] of EXPECT) {
          const alt = join(BASE, folder, p);
          if (existsSync(alt)) { full = alt; break; }
        }
      }
      if (!existsSync(full)) fail(`manifest entry points to a missing file: ${p}`);
    }
  }
}

// ---------- report ----------
if (failures.length) {
  console.error(`FAILED: ${failures.length} problem(s) found.`);
  for (const f of failures) console.error(`FAIL: ${f}`);
  process.exit(1);
}

const counts = EXPECT.map(([folder]) => `${folder} ${readdirSync(join(BASE, folder)).filter((f) => f.toLowerCase().endsWith('.svg')).length}`).join(', ');
console.log(`VERIFIED: ${counts}`);
console.log(`VERIFIED: ${structurallyValid} SVGs structurally valid (incl. sprite.svg)`);
console.log(`VERIFIED: sprite.svg has ${spriteSymbols} <symbol> entries (>= 99 required)`);
console.log(`VERIFIED: manifest.json parses; ${manifestCount} file entries all exist`);
