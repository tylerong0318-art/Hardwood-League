// Checks that need no browser: syntax, load order of the classic scripts, and asset stamps.
import * as acorn from 'acorn';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT } from './serve.mjs';
import { assert } from './lib.mjs';

const html = () => readFileSync(join(ROOT, 'index.html'), 'utf8');
const gameFiles = () => [...html().matchAll(/<script src="(js\/[^"?]+)/g)].map(m => m[1]);

export default [
  {
    name: 'every script parses',
    fn() {
      for (const f of gameFiles())
        acorn.parse(readFileSync(join(ROOT, f), 'utf8'), { ecmaVersion: 'latest', sourceType: 'script' });
    },
  },
  {
    name: 'asset stamps in index.html are up to date',
    fn() {
      execFileSync('node', [join(ROOT, 'tools/stamp.mjs'), '--check'], { stdio: 'pipe' });
    },
  },
  {
    // The game scripts share one global scope and load in order. Code that runs while a file loads
    // must not call into a later file (it would not exist yet). Event handlers and the frame loop are fine.
    name: 'no load-time code uses a later file',
    fn() {
      const files = gameFiles().filter(f => !/party|update-check/.test(f));
      const declIn = new Map(),
        fnBody = new Map(),
        asts = [];
      files.forEach((f, i) => {
        const ast = acorn.parse(readFileSync(join(ROOT, f), 'utf8'), { ecmaVersion: 'latest', sourceType: 'script' });
        asts.push(ast);
        for (const st of ast.body) {
          if (st.type === 'FunctionDeclaration') {
            declIn.set(st.id.name, i);
            fnBody.set(st.id.name, st.body);
          }
          if (st.type === 'VariableDeclaration')
            for (const d of st.declarations)
              if (d.id.type === 'Identifier') {
                declIn.set(d.id.name, i);
                if (d.init && /Function/.test(d.init.type)) fnBody.set(d.id.name, d.init.body);
              }
        }
      });
      // identifiers a node calls right away: skips nested functions unless they are invoked on the spot
      const calls = (node, out = new Set()) => {
        (function walk(n, key, parent) {
          if (!n || typeof n.type !== 'string') return;
          if (
            /Function/.test(n.type) &&
            n !== node &&
            !(parent && parent.type === 'CallExpression' && key === 'callee')
          )
            return;
          if (n.type === 'CallExpression' && n.callee.type === 'Identifier') out.add(n.callee.name);
          if (n.type === 'NewExpression' && n.callee.type === 'Identifier') out.add(n.callee.name);
          for (const k in n) {
            const v = n[k];
            if (Array.isArray(v)) v.forEach(x => walk(x, k, n));
            else if (v && typeof v === 'object' && typeof v.type === 'string') walk(v, k, n);
          }
        })(node);
        return out;
      };
      const reach = (name, seen = new Set()) => {
        if (seen.has(name)) return seen;
        seen.add(name);
        const b = fnBody.get(name);
        if (b) for (const c of calls(b)) reach(c, seen);
        return seen;
      };
      const bad = [];
      asts.forEach((ast, i) => {
        for (const st of ast.body) {
          if (st.type === 'FunctionDeclaration') continue;
          const roots = new Set();
          if (st.type === 'VariableDeclaration') {
            for (const d of st.declarations) if (d.init && !/Function/.test(d.init.type)) calls(d.init, roots);
          } else calls(st, roots);
          for (const r of roots)
            for (const x of reach(r)) {
              const j = declIn.get(x);
              if (j !== undefined && j > i) bad.push(`${files[i]} calls ${x}() from ${files[j]} while loading`);
            }
        }
      });
      assert(!bad.length, [...new Set(bad)].join('\n'));
    },
  },
];
