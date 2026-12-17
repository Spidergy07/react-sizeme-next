import { build } from 'esbuild';
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');

const shared = {
  bundle: true,
  external: ['react', 'react-dom', 'throttle-debounce'],
  // ES2015 so older bundlers (webpack 4) can still parse the output.
  target: 'es2015',
  platform: 'neutral',
  legalComments: 'none',
  logLevel: 'warning',
};

await build({ ...shared, entryPoints: ['src/index.js'], format: 'esm', outfile: 'dist/react-sizeme.mjs' });
// module.exports = withSize, as upstream's dist/react-sizeme.js did.
await build({ ...shared, entryPoints: ['src/cjs.js'], format: 'cjs', outfile: 'dist/react-sizeme.js' });

copyFileSync('types/react-sizeme.d.ts', 'dist/react-sizeme.d.ts');
copyFileSync('types/react-sizeme.d.mts', 'dist/react-sizeme.d.mts');
