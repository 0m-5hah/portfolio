// Node loader hooks that let this script import Loopi's interpreter sources straight from a local checkout
// of the (private) app repo, without copying any of that source into this public repository.
//   LOOPI_APP_DIR=path/to/code-trainer node --import ./tools/loopi-data/engine-loader.mjs tools/loopi-data/build-data.mjs
// - resolve: extensionless relative imports ('./parser') become './parser.ts'
// - load: .ts files are transpiled with the app's own `typescript` package (the engines import types
//   without `import type`, which Node's built-in type stripping can't handle).
import { registerHooks, createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const appDir = process.env.LOOPI_APP_DIR;
if (!appDir || !existsSync(path.join(appDir, 'package.json'))) {
  throw new Error('Set LOOPI_APP_DIR to the Loopi app checkout (the folder with package.json).');
}
const ts = createRequire(path.join(appDir, 'package.json'))('typescript');

registerHooks({
  resolve(specifier, context, next) {
    if ((specifier.startsWith('./') || specifier.startsWith('../')) && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
      for (const ext of ['.ts', '.tsx', '/index.ts']) {
        const url = new URL(specifier + ext, context.parentURL);
        if (existsSync(fileURLToPath(url))) return next(url.href, context);
      }
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.startsWith('file:') && url.endsWith('.ts')) {
      const source = readFileSync(fileURLToPath(url), 'utf8');
      const out = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
        fileName: fileURLToPath(url),
      });
      return { format: 'module', source: out.outputText, shortCircuit: true };
    }
    return next(url, context);
  },
});
