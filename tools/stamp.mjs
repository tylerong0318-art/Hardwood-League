#!/usr/bin/env node
// Stamps every local css/js link in index.html with a short hash of that file's contents
// (e.g. js/engine.js?v=3f9a1c2e). When a file changes, its URL changes, so browsers fetch
// the new copy instead of mixing cached old files with new ones. Changing index.html also
// makes the "new version is out" banner fire, since it watches index.html.
//
//   node tools/stamp.mjs          rewrite index.html
//   node tools/stamp.mjs --check  exit 1 if any stamp is out of date
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const indexPath = join(root, 'index.html');
const html = readFileSync(indexPath, 'utf8');
const out = html.replace(/((?:src|href)=")((?:css|js)\/[^"?]+)(?:\?v=[^"]*)?"/g, (_, pre, file) => {
  const hash = createHash('sha1')
    .update(readFileSync(join(root, file)))
    .digest('hex')
    .slice(0, 8);
  return `${pre}${file}?v=${hash}"`;
});

if (process.argv.includes('--check')) {
  if (out !== html) {
    console.error('index.html stamps are out of date: run  node tools/stamp.mjs');
    process.exit(1);
  }
  console.log('stamps up to date');
} else if (out !== html) {
  writeFileSync(indexPath, out);
  console.log('index.html restamped');
}
