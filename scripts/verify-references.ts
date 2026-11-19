import assert from 'node:assert/strict';
import { extractReferences, fileKind, referenceFor } from '../apps/web/src/lib/references.ts';
import { iconName } from '../apps/web/src/lib/fileIcons.ts';

assert.equal(referenceFor('https://github.com/utopianumber39ray-spec/anu-ai')?.kind, 'github');
assert.equal(referenceFor('github.com/utopianumber39ray-spec')?.kind, 'github');
assert.equal(referenceFor('/home/ai/work/main.py')?.kind, 'python');
assert.equal(referenceFor('reports/summary.xlsx')?.kind, 'excel');
assert.equal(referenceFor('/home/ai/work/')?.kind, 'folder');
assert.equal(referenceFor('https://example.com/docs')?.kind, 'web');
assert.equal(extractReferences('افتح example.com/docs ثم راجع النتيجة')[0]?.url, 'https://example.com/docs');
assert.equal(extractReferences('راجع وexample.com/docs الآن')[0]?.url, 'https://example.com/docs');
assert.equal(extractReferences('راسل user@example.com').length, 0);
assert.deepEqual(extractReferences('الملفات analysis.mjs وworker.cts وdata/file.unknownext').map(reference => reference.kind), ['code', 'code', 'file']);
assert.equal(referenceFor('document.pdf')?.kind, 'document');
assert.equal(referenceFor('screenshot.png')?.kind, 'image');
assert.equal(referenceFor('component.tsx')?.kind, 'code');
assert.equal(referenceFor('@javascript:alert(1)'), null);
assert.equal(referenceFor('@hello'), null);
assert.equal(fileKind('book.csv'), 'excel');
assert.equal(fileKind('pixel', 'image/png'), 'image');
assert.equal(fileKind('demo.mp4'), 'video');
assert.equal(fileKind('voice.ogg'), 'audio');
assert.equal(fileKind('project.zip'), 'archive');
assert.equal(fileKind('deck.pptx'), 'presentation');
assert.equal(fileKind('styles.scss'), 'code');
assert.equal(fileKind('notebook.ipynb'), 'code');
assert.equal(fileKind('track', 'audio/mpeg'), 'audio');
const text = 'راجع https://github.com/example/repo ثم src/main.py وdata.xlsx وsrc/main.py';
const references = extractReferences(text);
assert.deepEqual(references.map(reference => reference.kind), ['github', 'python', 'excel', 'python']);
assert.equal(references.length, 4, 'Every inline occurrence must remain clickable');
assert.equal(references[0].start, text.indexOf('https'));
assert.equal(references[1].start, text.indexOf('src/main.py'));
assert.equal(references[3].start, text.lastIndexOf('src/main.py'));

// Ruby files, including the `.ry` alias from the user's example, stay inline files with a Ruby icon.
assert.equal(fileKind('ddd.rb'), 'code');
assert.equal(fileKind('ddd.ry'), 'code');
assert.equal(referenceFor('ddd.rb')?.kind, 'code');
assert.equal(referenceFor('ddd.ry')?.kind, 'code');
assert.equal(referenceFor('ddd.ry')?.path, 'ddd.ry');
assert.equal(referenceFor('ddd.ry')?.url, undefined, 'ddd.ry must not become a web link');
assert.deepEqual(extractReferences('راجع ddd.rb ثم ddd.ry').map(reference => [reference.raw, reference.kind, reference.path]), [['ddd.rb', 'code', 'ddd.rb'], ['ddd.ry', 'code', 'ddd.ry']]);
assert.equal(iconName('ddd.rb', 'code'), 'ruby');
assert.equal(iconName('ddd.ry', 'code'), 'ruby');

// Common extensions get their real icon instead of a generic file glyph.
for (const [name, expected] of [['main.cxx', 'code'], ['data.db', 'code'], ['notes.ipynb', 'code'], ['Cargo.lock', 'code'], ['run.bat', 'code'], ['build.gradle', 'code']] as const) assert.equal(fileKind(name), expected, name);
assert.equal(iconName('data.db', 'code'), 'database');
assert.equal(iconName('notes.ipynb', 'code'), 'jupyter');
assert.equal(iconName('build.gradle', 'code'), 'gradle');
assert.equal(iconName('worker.mjs', 'code'), 'javascript');

// Unknown filenames stay inline as files with an extension fallback, never as a hosted chip/link.
assert.equal(referenceFor('file.unknownext')?.kind, 'file');
assert.equal(referenceFor('file.unknownext')?.url, undefined);
assert.equal(iconName('file.unknownext', 'file'), 'file');
assert.equal(iconName('notes.txt', 'document'), 'document');
assert.equal(iconName('notes.md', 'document'), 'markdown');
assert.equal(iconName('worker.js', 'code'), 'javascript');
assert.equal(iconName('document.pdf', 'document'), 'pdf');
assert.equal(referenceFor('example.com')?.kind, 'web', 'Real hosts are still links');
console.log('ANU_REFERENCES_VERIFIED');
