import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const research = readFileSync(new URL('../docs/research.md', import.meta.url), 'utf8');
for (const source of ['manus.im', 'cue.im', 'docs.x.ai', 'x.ai']) assert.ok(research.includes(source), `Missing primary source: ${source}`);
for (const principle of ['personal-agent', 'geometric', 'memory', 'stop controls']) assert.ok(research.includes(principle));
console.log('RESEARCH_VERIFIED');
