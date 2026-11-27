// Records a short X clip of the real Sweepy UI (the website demo build: made-up data, never this Mac).
//   node tools/clips/record.mjs <clip>      e.g. ai-sessions  ->  tools/clips/out/<clip>.mp4
// Headless Chrome draws the page, a scripted cursor clicks through it, captions and an end card are page overlays,
// and the screencast frames become a 1920x1080 MP4 with ffmpeg. Build the demo first: node tools/demo-build/build.mjs
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const site = path.join(here, '../demo-build/dist');
const name = process.argv[2] || 'ai-sessions';
const clip = (await import(path.join(here, 'clips.mjs')))[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())];
if (!clip) throw new Error(`no clip "${name}" in clips.mjs`);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// static server for the demo build (its pages use absolute /paths)
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const f = path.join(site, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(site) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const port = server.address().port;

const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'sweepy-clip-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${prof}`, '--hide-scrollbars', '--force-color-profile=srgb', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = new Map(), on = {};
ws.onmessage = (m) => { const j = JSON.parse(m.data); if (j.id) wait.get(j.id)?.(j); else on[j.method]?.(j.params); };
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, (j) => { if (j.error) throw new Error(method + ': ' + j.error.message); r(j.result); }); ws.send(JSON.stringify({ id, method, params })); });

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1.5, mobile: false });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
// a pretend Mac app backend: stops "succeed", the rescan after a clean never finishes (so the page doesn't reload mid-clip)
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__TAURI__ = { core: { invoke: (cmd, a) => cmd === 'run_actions' ? new Promise((r) => setTimeout(() => r(a.actions.map(() => ({ ok: true, output: '' }))), 500)) : cmd === 'rescan' ? new Promise(() => {}) : Promise.resolve(null) } };
  try { localStorage.clear(); } catch {}` });
await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?app=1#${clip.start}` });
await sleep(2500);
await send('Runtime.evaluate', { expression: fs.readFileSync(path.join(here, 'overlay.js'), 'utf8') });

const frames = [];
on['Page.screencastFrame'] = (p) => { frames.push([p.metadata.timestamp, Buffer.from(p.data, 'base64')]); send('Page.screencastFrameAck', { sessionId: p.sessionId }); };
await send('Page.startScreencast', { format: 'png', maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
const r = await send('Runtime.evaluate', { expression: `(${clip.run})(window.__clip)`, awaitPromise: true });
if (r.exceptionDetails) throw new Error('clip script: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
await sleep(300);
await send('Page.stopScreencast');
ws.close(); chrome.kill(); server.close();

// frames arrive only when the page changes: each one lasts until the next (ffmpeg concat with durations)
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sweepy-frames-'));
const list = frames.map(([t, b], i) => { const f = path.join(dir, `${String(i).padStart(5, '0')}.png`); fs.writeFileSync(f, b); return [f, ((frames[i + 1]?.[0] ?? t + 0.5) - t)]; });
fs.writeFileSync(path.join(dir, 'list.txt'), list.map(([f, d]) => `file '${f}'\nduration ${d.toFixed(4)}`).join('\n') + `\nfile '${list.at(-1)[0]}'\n`);
fs.mkdirSync(path.join(here, 'out'), { recursive: true });
const out = path.join(here, 'out', name + '.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-vf', 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:white,fps=30,format=yuv420p',
  '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-movflags', '+faststart', out]);
fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(prof, { recursive: true, force: true });
console.log(`${out}  (${frames.length} frames, ${(frames.at(-1)[0] - frames[0][0]).toFixed(1)} s)`);
