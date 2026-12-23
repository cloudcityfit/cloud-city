// Builds the folder that goes online: only the app files, nothing private (no design sources, notes or test tools).
// Run: node build-site.mjs   ->  creates ./site. GitHub builds and publishes this automatically on every push (.github/workflows/pages.yml).
// The offline cache version is set from the file contents, so phones always pick up a new release.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(root, 'site');
const include = ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'img', 'fonts', 'video'];

fs.rmSync(out, { recursive: true, force: true });
const hash = crypto.createHash('sha1');
for (const item of include) {
  fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
}
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
for (const f of walk(out).sort()) if (!f.endsWith('sw.js')) hash.update(fs.readFileSync(f));
const version = 'cc-' + hash.digest('hex').slice(0, 10);
const swPath = path.join(out, 'sw.js');
fs.writeFileSync(swPath, fs.readFileSync(swPath, 'utf8').replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`));
console.log(`Built ${path.relative(root, out)}/ (${walk(out).length} files, offline cache ${version})`);
