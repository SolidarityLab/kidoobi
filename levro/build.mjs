// npm run build            the site, in dist/ (committed, served as it is)
// npm run build -- preview the same without a service worker or page policy, for a framed preview
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';

const preview = process.argv[2] === 'preview', out = preview ? 'preview' : 'dist';
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/fonts`, { recursive: true });
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', loader: { '.svg': 'text' }, outfile: `${out}/app.js`, legalComments: 'eof' });
for (const kind of ['reader', 'writer']) cpSync(`node_modules/zxing-wasm/dist/${kind}/zxing_${kind}.wasm`, `${out}/zxing_${kind}.wasm`);
for (const set of ['latin', 'cyrillic']) for (const weight of [500, 700, 800]) {
  const name = `manrope-${set}-${weight}-normal.woff2`;
  cpSync(`node_modules/@fontsource/manrope/files/${name}`, `${out}/fonts/${name}`);
}
cpSync('static', out, { recursive: true });
if (preview) {
  const page = readFileSync(`${out}/index.html`, 'utf8');
  writeFileSync(`${out}/index.html`, page.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, '').replace(/<link rel="manifest"[^>]*>\n?/, ''));
  rmSync(`${out}/manifest.webmanifest`);
} else {
  const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
    .map((f) => `${f.parentPath}/${f.name}`.slice(out.length + 1)).sort();
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(readFileSync(`${out}/${f}`));
  const worker = readFileSync('src/sw.js', 'utf8');
  hash.update(worker);
  writeFileSync(`${out}/sw.js`, worker.replace('__VERSION__', hash.digest('hex').slice(0, 12))
    .replace('__FILES__', JSON.stringify(['./', ...files.filter((f) => f !== 'index.html')])));
}
console.log(`built ${out}/`);
