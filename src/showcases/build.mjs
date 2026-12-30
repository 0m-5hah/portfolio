// Builds the Loopi showcases as a standalone package for sites without a bundler (such as the
// static learnloopi.com):
//   npm run build:showcases
// Output, in dist-showcases/:
//   loopi-showcases.js    every element, one ES module (data included)
//   loopi-showcases.css   their styles
//   media/                the films and stills
//   index.html            a standalone walkthrough using all of them (open with any static server)
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const out = path.join(root, 'dist-showcases');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: [path.join(here, 'loopi', 'index.ts')],
  bundle: true,
  format: 'esm',
  target: 'es2020',
  minify: true,
  sourcemap: true,
  outfile: path.join(out, 'loopi-showcases.js'),
  loader: { '.json': 'json' },
  legalComments: 'none',
});
cpSync(path.join(here, 'loopi', 'showcases.css'), path.join(out, 'loopi-showcases.css'));
cpSync(path.join(root, 'public', 'showcases', 'loopi', 'media'), path.join(out, 'media'), { recursive: true });
cpSync(path.join(here, 'demo', 'index.html'), path.join(out, 'index.html'));
console.log('Built', path.relative(root, out));
