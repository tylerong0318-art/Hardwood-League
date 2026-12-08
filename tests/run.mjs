// Runs every tests/*.test.mjs. Usage: npm test   (or: npm test -- <part of a test name>)
import { readdirSync } from 'node:fs';
import { serve } from './serve.mjs';
import { launch } from './lib.mjs';

const filter = (process.argv[2] || '').toLowerCase();
const dir = new URL('.', import.meta.url);
const suites = readdirSync(dir)
  .filter(f => f.endsWith('.test.mjs'))
  .sort();
const { server, url } = await serve();
let browser = null,
  pass = 0,
  fail = 0;
try {
  for (const file of suites) {
    const tests = (await import(new URL(file, dir))).default;
    for (const t of tests) {
      if (filter && !t.name.toLowerCase().includes(filter)) continue;
      const t0 = Date.now();
      try {
        if (t.fn.length && !browser) browser = await launch();
        await t.fn({ browser, url });
        pass++;
        console.log(`  ✓ ${t.name} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
      } catch (e) {
        fail++;
        console.log(
          `  ✗ ${t.name}\n      ${String(e.message || e)
            .split('\n')
            .join('\n      ')}`
        );
      }
    }
  }
} finally {
  if (browser) await browser.close();
  server.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
