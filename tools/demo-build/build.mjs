// Builds the demo page into dist/: the app UI filled with demo data (moved here from the app repo).
//   node tools/demo-build/build.mjs <path/to/sweepy/app>
// The UI (app.js, style.css, icons) comes from the app repo so the demo always shows the real app.
// The demo data is a scan of the pretend home in the app's test/fixtures, never of the Mac that builds the site.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname);
const app = path.resolve(process.argv[2] || path.join(here, '../../../cleanmac/app'));
const { copyUi } = await import(path.join(app, 'build.mjs'));
const out = path.join(here, 'dist');
const fixture = path.join(app, 'test/fixtures/home');

copyUi(out, ['i18n.js', 'app.js', 'style.css']);
fs.copyFileSync(path.join(here, 'index.html'), path.join(out, 'index.html'));

const tmp = path.join(out, 'demo.json');
execFileSync('node', [path.join(app, 'scan.mjs'), '--json', tmp], { env: { ...process.env, SWEEPY_HOME: fixture }, stdio: 'pipe' });
const demo = JSON.parse(fs.readFileSync(tmp, 'utf8').replaceAll(fixture, '/Users/you')); // no real folder names in the demo
fs.rmSync(tmp);
// these two read the real Mac even in fixture mode (df, `command -v`): use made-up values
demo.disk = { total: 512e9, used: 474e9, free: 38e9 };
demo.ai.clis = ['Claude Code', 'Codex CLI', 'Ollama', 'Docker', 'uv'];
demo.memory = { total: 16e9, swapTotal: 8e9, swapUsed: 6.9e9, freePct: 31 };
fs.writeFileSync(path.join(out, 'demo.js'), 'window.SCAN = ' + JSON.stringify(demo) + ';\n');

// guard: the site must not contain the builder's home folder
const home = process.env.HOME;
for (const f of fs.readdirSync(out)) if (f.endsWith('.js') && home && fs.readFileSync(path.join(out, f), 'utf8').includes(home)) throw new Error(`${f} contains ${home}`);
console.log('website built in dist/ (demo data)');
