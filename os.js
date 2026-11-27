// Sweepy runs on Apple Silicon Macs; Linux and Windows are coming. The Download button stays "Download for Mac"
// everywhere (people often grab it for a Mac), with an honest note on other systems; phones get a share-the-link button.
// ponytail: user-agent sniffing; good enough for a label.
(() => {
  const ua = navigator.userAgent;
  const os = /iPhone|iPad|iPod|Android/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'phone' // iPadOS says "Macintosh"
    : /Windows/.test(ua) ? 'windows' : /Linux|CrOS|X11/.test(ua) && !/Mac/.test(ua) ? 'linux' : 'mac';
  // after a real download click (download page only): one thank-you line with the coffee link
  if (os !== 'phone') document.querySelectorAll('[data-get]').forEach((b) => b.addEventListener('click', () => document.querySelectorAll('[data-thanks]').forEach((t) => { t.hidden = false; })));
  if (os === 'mac') return;
  const note = { phone: 'Sweepy runs on your Mac. Send yourself the link.', windows: 'Mac for now. Windows is coming soon.', linux: 'Mac for now. Linux is coming soon.' }[os];
  document.querySelectorAll('[data-get-note]').forEach((e) => { e.textContent = note; e.hidden = false; });
  if (os !== 'phone') return;
  document.querySelectorAll('[data-get]').forEach((b) => {
    b.removeAttribute('download'); delete b.dataset.tpl; // the download page's version script leaves it alone
    const url = 'https://sweepy.sh/download.html';
    b.lastChild.textContent = 'Send to my computer';
    b.addEventListener('click', async (ev) => {
      ev.preventDefault();
      if (navigator.share) { try { return await navigator.share({ title: 'Sweepy for Mac', url }); } catch (e) { if (e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); b.lastChild.textContent = 'Link copied'; } catch { location.href = url; }
    });
  });
})();
