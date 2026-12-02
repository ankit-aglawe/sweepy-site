// Sweepy runs on Mac (Apple Silicon), Windows and Linux: the Download button follows the system you're on.
// Phones get a share-the-link button instead. window.SWEEPY_OS tells the download page which install steps to show.
// ponytail: user-agent sniffing; good enough for a label.
(() => {
  const T = (s) => window.SWEEPY_T?.[s] || s; // the language pages (tools/build-lang.mjs) set SWEEPY_T
  const ua = navigator.userAgent;
  const os = /iPhone|iPad|iPod|Android/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'phone' // iPadOS says "Macintosh"
    : /Windows/.test(ua) ? 'windows' : /Linux|CrOS|X11/.test(ua) && !/Mac/.test(ua) ? 'linux' : 'mac';
  window.SWEEPY_OS = os;
  const label = T({ mac: 'Download for Mac', windows: 'Download for Windows', linux: 'Download for Linux' }[os]);
  const icon = { mac: '#apple', windows: '#win', linux: '#tux' }[os];
  document.querySelectorAll('[data-os-name]').forEach((e) => (e.textContent = T({ mac: 'your Mac.', windows: 'your PC.', linux: 'Linux.', phone: 'your computer.' }[os])));
  document.querySelectorAll('[data-get]').forEach((b) => {
    if (os === 'phone') return;
    b.lastChild.textContent = label;
    b.querySelector('use')?.setAttribute('href', icon);
    if (b.dataset.asset) { // the download page's big button: the file for this system (Linux has a choice, so it jumps to it)
      if (os === 'windows') { b.dataset.asset = 'win'; b.href = document.querySelector('#windows [data-asset]').href; }
      if (os === 'linux') { delete b.dataset.asset; b.href = '#linux'; }
    }
    // after a real download click: one thank-you line with the coffee link
    if (b.dataset.asset) b.addEventListener('click', () => document.querySelectorAll('[data-thanks]').forEach((t) => { t.hidden = false; }));
  });
  document.querySelectorAll('.files [data-asset]').forEach((a) => a.addEventListener('click', () => document.querySelectorAll('[data-thanks]').forEach((t) => { t.hidden = false; })));
  const note = T({ linux: 'Pick .deb or .rpm below.', phone: 'Sweepy runs on your computer. Send yourself the link.' }[os] || '');
  if (note) document.querySelectorAll('[data-get-note]').forEach((e) => { e.textContent = note; e.hidden = false; });
  if (os !== 'phone') return;
  document.querySelectorAll('[data-get]').forEach((b) => {
    delete b.dataset.asset; // the download page's release script leaves it alone
    const lang = document.documentElement.lang, url = `https://sweepy.sh${lang === 'en' ? '' : '/' + lang}/download.html`;
    b.lastChild.textContent = T('Send to my computer');
    b.addEventListener('click', async (ev) => {
      ev.preventDefault();
      if (navigator.share) { try { return await navigator.share({ title: 'Sweepy', url }); } catch (e) { if (e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); b.lastChild.textContent = T('Link copied'); } catch { location.href = url; }
    });
  });
})();
