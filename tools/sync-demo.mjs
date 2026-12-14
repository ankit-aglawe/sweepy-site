// Refresh sweepy.sh's live demo (demo.html, embedded on the home page) from the app repo, outside the repo:
//   node tools/sync-demo.mjs [path/to/sweepy]
// 1. builds the demo page (tools/demo-build) from the app's UI, 2. copies it here, 3. swaps in the realistic made-up scan
// (tools/make-demo.mjs; never a real Mac), 4. adds the Download button, footer links and page meta.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const site = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const repo = path.resolve(process.argv[2] || path.join(site, '../sweepy'));
const dist = path.join(site, 'tools/demo-build/dist');

execFileSync(process.execPath, [path.join(site, 'tools/demo-build/build.mjs'), path.join(repo, 'app')], { stdio: 'inherit' });
for (const f of ['app.js', 'style.css', 'i18n.js']) fs.copyFileSync(path.join(dist, f), path.join(site, f));
for (const d of ['icons', 'fonts']) fs.cpSync(path.join(dist, d), path.join(site, d), { recursive: true });
execFileSync(process.execPath, [path.join(site, 'tools/make-demo.mjs'), path.join(dist, 'demo.js'), path.join(site, 'demo.js')], { stdio: 'inherit' });

let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const swap = (from, to) => { if (!html.includes(from)) throw new Error('demo page changed, update sync-demo.mjs: ' + from.slice(0, 60)); html = html.replace(from, to); };
swap(/<title>[^<]*<\/title>/.exec(html)[0], `<title>Sweepy · Your AI coding tools, tidied up</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="https://sweepy.sh/">
<style>
.frame-top .dl{background:var(--yellow);color:var(--yellow-ink);border-color:transparent;font-weight:700;text-decoration:none}
.frame-top .lnk{text-decoration:none;color:inherit}
.foot a{color:inherit}
@media (max-width:576px){.card.alert{flex-wrap:wrap}.card.alert>div{flex:1 1 calc(100% - 64px)}.card.alert .btn.sm{flex:1}} /* phones: buttons under the text */
</style>`);
swap('<span class="frame-right"><span class="ghost-pill">AI Tools</span><span class="ghost-pill on">Dev Cleanup</span></span>',
  '<span class="frame-right"><a class="ghost-pill lnk" href="/">Home</a><a class="ghost-pill dl" href="/download.html">Download</a></span>');
swap(/<footer class="foot promo">[\s\S]*?<\/footer>/.exec(html)[0],
  '<footer class="foot promo">This is a live demo with made-up data: click around. · <a href="/download.html">Download</a> · <a href="/privacy.html">Privacy</a> · Your real scan stays on your computer</footer>');
// the demo is always light and opens on Home (visitors can still flip the theme in its Settings for that visit)
// and in the language of the page that embeds it (/de/ passes ?lang=de)
swap('<script src="/app.js"></script>', '<script>try { localStorage.setItem("sweepy-theme", "light"); const l = new URLSearchParams(location.search).get("lang"); localStorage.setItem("sweepy-lang", l || "en"); } catch {}</script>\n<script src="/app.js"></script>');
// version stamps so browsers fetch fresh files after each sync (no stale styles or data)
const v = Date.now().toString(36);
for (const f of ['/style.css', '/i18n.js', '/demo.js', '/app.js']) html = html.split(`"${f}"`).join(`"${f}?v=${v}"`);
fs.writeFileSync(path.join(site, 'demo.html'), html);
// the home page's iframe gets the same stamp, or browsers keep showing the old demo
const idx = path.join(site, 'index.html');
fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace(/src="\/demo\.html\?app=1[^"]*"/, `src="/demo.html?app=1&v=${v}"`)); // the home page embeds it as /demo.html?app=1 (app mode: no promo frame)
console.log('sweepy.sh live demo refreshed from', repo);
