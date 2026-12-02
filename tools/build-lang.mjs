// The site in every language the app speaks. Edit only the English pages, then:
//   node tools/build-lang.mjs            writes /es /fr /de /ja /zh /ko from them, plus hreflang links and the footer switcher
//   node tools/build-lang.mjs --missing  prints the English text that has no translation yet (JSON, for tools/i18n/<lang>.json)
// A unit of text is a whole sentence with its inline tags ("Open <b>x</b> and drag…"), so word order can change per
// language. In the dictionaries inline tags carry no attributes; the build puts the page's own tags back in, in order.
import fs from 'node:fs';
import path from 'node:path';

const site = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const LANGS = { es: 'Español', fr: 'Français', de: 'Deutsch', ja: '日本語', zh: '简体中文', ko: '한국어' };
const PAGES = ['index.html', 'download.html', 'privacy.html'];
const ORIGIN = 'https://sweepy.sh';
// text that stays as it is in every language: names, file names, commands
const SAME = /^(Sweepy|Mac|Windows|Linux|macOS|Mochi|Claude Code|Codex|Cursor|GitHub Copilot|Gemini CLI|OpenCode|Amp|Ollama|LM Studio|Hugging Face|Smart Clean|English|Español|Français|Deutsch|日本語|简体中文|한국어|\.deb · (x86_64|ARM)|\.rpm · (x86_64|ARM)|[\d.]+)$/;
// strings os.js sets at run time
const OS_STRINGS = ['Download for Mac', 'Download for Windows', 'Download for Linux', 'your Mac.', 'your PC.', 'Linux.', 'your computer.', 'Pick .deb or .rpm below.', 'Sweepy runs on your computer. Send yourself the link.', 'Send to my computer', 'Link copied'];

const TOK = /<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<svg\b[\s\S]*?<\/svg>|<pre\b[\s\S]*?<\/pre>|<[^>]+>/g;
const INLINE = /^<\/?(a|b|em|strong|code|span|i|br|button|small|svg|img)\b/i;
const tagName = (t) => (t.match(/^<\/?([a-z0-9]+)/i) || [])[1]?.toLowerCase();
const isText = (t) => !t.startsWith('<');

function tokenize(html) {
  const out = []; let last = 0;
  for (const m of html.matchAll(TOK)) { if (m.index > last) out.push(html.slice(last, m.index)); out.push(m[0]); last = m.index + m[0].length; }
  if (last < html.length) out.push(html.slice(last));
  return out;
}
// the key for a run of tokens: inline tags without attributes, an svg as <svg/>, whitespace squeezed
const keyOf = (toks) => toks.map((t) => (isText(t) ? t : t.startsWith('<svg') ? '<svg/>' : t.startsWith('</') ? `</${tagName(t)}>` : `<${tagName(t)}>`)).join('').replace(/\s+/g, ' ').trim();
const hasWords = (toks) => toks.some((t) => isText(t) && /\p{L}{2}/u.test(t));

// split a run into translatable units: drop wrappers around the whole run, and when its words all sit inside
// separate links or buttons (a nav, a row of tabs) make each one its own unit
function units(toks) {
  let a = 0, b = toks.length;
  for (;;) {
    while (a < b && (!isText(toks[a]) ? toks[a].startsWith('<svg') || /^<(br|img)\b/i.test(toks[a]) || toks[a].startsWith('<!--') : !toks[a].trim())) a++;
    while (b > a && (!isText(toks[b - 1]) ? toks[b - 1].startsWith('<svg') || /^<(br|img)\b/i.test(toks[b - 1]) || toks[b - 1].startsWith('<!--') : !toks[b - 1].trim())) b--;
    if (b - a >= 2 && !isText(toks[a]) && !toks[a].startsWith('</') && toks[b - 1] === `</${tagName(toks[a])}>` && matchEnd(toks, a) === b - 1) { a++; b--; continue; }
    break;
  }
  const run = toks.slice(a, b);
  if (!hasWords(run)) return [];
  // top-level words outside any element? then it's one sentence
  let depth = 0, outside = false; const kids = []; let start = -1;
  run.forEach((t, i) => {
    if (isText(t)) { if (depth === 0 && /\p{L}/u.test(t)) outside = true; return; }
    if (t.startsWith('<svg') || /^<(br|img)\b/i.test(t)) return;
    if (t.startsWith('</')) { depth--; if (depth === 0) kids.push(run.slice(start, i + 1)); } else { if (depth === 0) start = i; depth++; }
  });
  if (outside || kids.length < 2) return [{ toks: run, offset: a }].map((u) => ({ ...u, key: keyOf(u.toks) }));
  return kids.flatMap((k) => units(k).map((u) => ({ ...u, offset: u.offset + a + run.indexOf(k[0]) })));
}
function matchEnd(toks, i) {
  const n = tagName(toks[i]); let d = 0;
  for (let j = i; j < toks.length; j++) { const t = toks[j]; if (isText(t) || tagName(t) !== n || /\/>$/.test(t)) continue; d += t.startsWith('</') ? -1 : 1; if (d === 0) return j; }
  return -1;
}
// every run of text + inline tags between block tags
function runs(tokens) {
  const out = []; let cur = [], at = 0;
  const flush = () => { if (cur.length) for (const u of units(cur)) out.push({ ...u, start: at + u.offset, end: at + u.offset + u.toks.length }); cur = []; };
  tokens.forEach((t, i) => {
    const inline = isText(t) || (INLINE.test(t) && !/^<(script|style|pre|!--)/i.test(t));
    if (inline) { if (!cur.length) at = i; cur.push(t); } else flush();
  });
  flush();
  return out;
}
// put the page's own tags (with their attributes) back into a translation, in order per tag name
function rebuild(src, tr, where) {
  const queue = {}; for (const t of src) if (!isText(t) && !t.startsWith('</')) (queue[t.startsWith('<svg') ? 'svg' : tagName(t)] ||= []).push(t);
  const out = tr.replace(/<svg\/>|<([a-z0-9]+)>/gi, (m, n) => { const q = queue[n ? n.toLowerCase() : 'svg']; if (!q?.length) throw new Error(`${where}: "${tr}" has a <${n || 'svg/'}> the English doesn't`); return q.shift(); });
  const left = Object.entries(queue).filter(([, q]) => q.length); if (left.length) throw new Error(`${where}: "${tr}" is missing <${left[0][0]}>`);
  return out;
}

const ATTRS = /\s(content|alt|title|aria-label|placeholder|data-line)="([^"]*)"/g;
const dict = Object.fromEntries(Object.keys(LANGS).map((l) => { const f = path.join(site, 'tools/i18n', l + '.json'); return [l, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}]; }));
const missing = Object.fromEntries(Object.keys(LANGS).map((l) => [l, new Set()]));
const tr = (l, k) => { if (SAME.test(k.replace(/<[^>]+>/g, '').trim())) return k; const v = dict[l][k]; if (v == null) missing[l].add(k); return v ?? k; };

const switcher = (page, cur) => `<!-- langs --><label class="lang-pick"><span class="sr">Language</span><select onchange="location.href=this.value" aria-label="Language">${[['en', 'English'], ...Object.entries(LANGS)].map(([l, name]) => `<option value="${l === 'en' ? '' : '/' + l}/${page === 'index.html' ? '' : page}"${l === cur ? ' selected' : ''}>${name}</option>`).join('')}</select></label><!-- /langs -->`;
const alternates = (page) => `<!-- hreflang -->\n${[['en', ''], ...Object.keys(LANGS).map((l) => [l, '/' + l])].map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${ORIGIN}${p}/${page === 'index.html' ? '' : page}">`).join('\n')}\n<link rel="alternate" hreflang="x-default" href="${ORIGIN}/${page === 'index.html' ? '' : page}">\n<!-- /hreflang -->`;
// the English page gets the shared parts too (written back in place, so running this again changes nothing)
function shared(html, page, lang) {
  html = html.replace(/<!-- hreflang -->[\s\S]*?<!-- \/hreflang -->\n?/, '').replace(/(<link rel="canonical"[^>]*>)/, `$1\n${alternates(page)}`);
  html = html.replace(/<!-- langs -->[\s\S]*?<!-- \/langs -->/, '').replace(/(<footer>[\s\S]*?<\/nav>)/, `$1${switcher(page, lang)}`);
  return html;
}

function translate(html, page, l) {
  const tokens = tokenize(html);
  for (const r of runs(tokens).reverse()) {
    const v = tr(l, r.key);
    if (v === r.key) continue;
    tokens.splice(r.start, r.end - r.start, rebuild(r.toks, v, `${l}/${page}`));
  }
  let out = tokens.join('');
  // attributes people read or search engines show
  out = out.replace(/<(meta|img|iframe|button|a|video|div|section|label|select)\b[^>]*>/g, (tag) => tag.replace(ATTRS, (m, a, v) => {
    if (a === 'content' && !/(name="description"|property="og:(title|description)"|name="twitter:(title|description)")/.test(tag)) return m;
    return /\p{L}{2}/u.test(v) ? ` ${a}="${tr(l, v.replace(/\s+/g, ' ').trim()).replace(/"/g, '&quot;')}"` : m;
  }));
  // structured data: the description in this language
  out = out.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (m, a, json, c) => { const j = JSON.parse(json); j.description = tr(l, j.description); j.inLanguage = l; return a + '\n' + JSON.stringify(j, null, 1) + '\n' + c; });
  // links stay in this language; the demo opens in it
  const here = (p) => `/${l}/${p === 'index.html' ? '' : p}`;
  out = out.replace(/<html lang="en"/, `<html lang="${l}"`)
    .replace(/(href|content)="(https:\/\/sweepy\.sh)?\/(download\.html|privacy\.html)?"/g, (m, a, o, p) => `${a}="${o || ''}${here(p || 'index.html')}"`)
    .replace(/src="\/demo\.html\?app=1/g, `src="/demo.html?lang=${l}&app=1`)
    .replace(/(<script src="\/os\.js)/, `<script>window.SWEEPY_T = ${JSON.stringify(Object.fromEntries(OS_STRINGS.map((s) => [s, tr(l, s)])))};</script>\n$1`)
    .replace(/<meta property="og:type"/, `<meta property="og:locale" content="${{ es: 'es_ES', fr: 'fr_FR', de: 'de_DE', ja: 'ja_JP', zh: 'zh_CN', ko: 'ko_KR' }[l]}">\n<meta property="og:type"`);
  return out;
}

for (const page of PAGES) {
  const file = path.join(site, page);
  const en = shared(fs.readFileSync(file, 'utf8'), page, 'en');
  fs.writeFileSync(file, en);
  for (const l of Object.keys(LANGS)) {
    const out = translate(shared(en, page, l), page, l);
    fs.mkdirSync(path.join(site, l), { recursive: true });
    fs.writeFileSync(path.join(site, l, page), out);
  }
}
OS_STRINGS.forEach((s) => Object.keys(LANGS).forEach((l) => tr(l, s)));
// the sitemap lists every page in every language
fs.writeFileSync(path.join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...Object.keys(LANGS).map((l) => '/' + l)].flatMap((p) => PAGES.map((pg) => `  <url><loc>${ORIGIN}${p}/${pg === 'index.html' ? '' : pg}</loc></url>`)).join('\n')}\n</urlset>\n`);

const gaps = Object.fromEntries(Object.entries(missing).filter(([, s]) => s.size).map(([l, s]) => [l, [...s]]));
if (process.argv.includes('--missing')) { const all = [...new Set(Object.values(gaps).flat())]; console.log(JSON.stringify(Object.fromEntries(all.map((k) => [k, ''])), null, 1)); }
else if (Object.keys(gaps).length) { console.error('Not translated yet:', JSON.stringify(gaps, null, 1).slice(0, 3000)); process.exit(1); }
else console.log(`Built ${Object.keys(LANGS).length} languages × ${PAGES.length} pages`);
