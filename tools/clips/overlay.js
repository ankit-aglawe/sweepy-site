// Page overlays for a clip: a cursor that glides and clicks, captions, an end card. Runs inside the demo page.
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #clip-cursor{position:fixed;left:900px;top:560px;z-index:2147483647;width:30px;height:30px;pointer-events:none;transition:left var(--d,900ms) cubic-bezier(.45,0,.2,1),top var(--d,900ms) cubic-bezier(.45,0,.2,1);filter:drop-shadow(0 3px 5px rgba(0,0,0,.35))}
  #clip-cursor.tap::after{content:'';position:absolute;left:-14px;top:-14px;width:30px;height:30px;border-radius:50%;background:rgba(124,92,255,.45);animation:clipTap .45s ease-out forwards}
  @keyframes clipTap{from{transform:scale(.3);opacity:1}to{transform:scale(1.8);opacity:0}}
  #clip-cap{position:fixed;left:50%;bottom:44px;transform:translate(-50%,12px);z-index:2147483646;max-width:900px;padding:16px 30px;border-radius:24px;background:rgba(22,18,40,.92);color:#fff;
    font-size:34px;font-weight:600;line-height:1.22;letter-spacing:-.01em;text-align:center;opacity:0;transition:opacity .28s,transform .28s;box-shadow:0 18px 50px -14px rgba(20,10,60,.6)}
  #clip-cap.on{opacity:1;transform:translate(-50%,0)}
  #clip-cap b{color:#FBD34D;font-weight:700}
  #clip-end{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:linear-gradient(140deg,#7C5CFF,#5B3FE0);color:#fff;opacity:0;transition:opacity .45s}
  #clip-end.on{opacity:1}
  #clip-end svg{width:120px;height:120px}
  #toast,.sb-disk{display:none!important} /* the demo's own disk card shows the pretend home's tiny numbers */
  #clip-end h1{margin:0;font-size:72px;letter-spacing:-.03em}
  #clip-end p{margin:0;font-size:30px;opacity:.92}
  #clip-end .url{margin-top:10px;padding:12px 26px;border-radius:999px;background:#FBD34D;color:#1C1530;font-weight:700;font-size:28px}`;
  document.head.append(css);
  const cur = Object.assign(document.createElement('div'), { id: 'clip-cursor', innerHTML: '<svg viewBox="0 0 24 24"><path d="M4 2l15 9-6.5 1.5L16 20l-3 1.5-3.5-7.5L4 18z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>' });
  const cap = Object.assign(document.createElement('div'), { id: 'clip-cap' });
  document.body.append(cur, cap);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const el = (sel) => { const e = document.querySelector(sel); if (!e) throw new Error('clip: nothing matches ' + sel); return e; };
  const at = (sel, dx = 0.5, dy = 0.5) => { const r = el(sel).getBoundingClientRect(); return [r.left + r.width * dx, r.top + r.height * dy]; };
  window.__clip = {
    wait,
    // popups sit above everything, so while the side panel is open the caption moves to the part of the screen it leaves free
    caption: async (html) => { cap.classList.remove('on'); await wait(html ? 180 : 0); if (!html) return; const sheet = document.querySelector('dialog.sheet[open]'); cap.style.left = sheet ? sheet.getBoundingClientRect().left / 2 + 'px' : '50%'; cap.style.maxWidth = sheet ? sheet.getBoundingClientRect().left - 60 + 'px' : ''; cap.innerHTML = html; cap.classList.add('on'); },
    move: async (sel, ms = 900, dx, dy) => { const [x, y] = at(sel, dx, dy); cur.style.setProperty('--d', ms + 'ms'); cur.style.left = x + 'px'; cur.style.top = y + 'px'; await wait(ms + 60); },
    click: async (sel) => { cur.classList.remove('tap'); void cur.offsetWidth; cur.classList.add('tap'); await wait(140); el(sel).click(); await wait(80); },
    scroll: async (sel, by, ms = 900) => { const e = el(sel), from = e.scrollTop, t0 = performance.now(); while (performance.now() - t0 < ms) { const k = (performance.now() - t0) / ms; e.scrollTop = from + by * (k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2); await wait(16); } e.scrollTop = from + by; },
    // camera: zoom the app window toward an element (overlays and popups stay at normal size)
    zoom: async (sel, k = 1.6, ms = 800, dx = 0.5, dy = 0.5) => {
      const w = document.querySelector('.window'), [x, y] = sel ? at(sel, dx, dy) : [0, 0], r = w.getBoundingClientRect();
      w.style.transition = `transform ${ms}ms cubic-bezier(.45,0,.2,1)`; w.style.transformOrigin = sel ? `${x - r.left}px ${y - r.top}px` : '50% 50%';
      w.style.transform = sel ? `scale(${k})` : 'none'; await wait(ms + 40);
    },
    end: async (title, line) => {
      const svg = document.querySelector('.fs-face svg')?.outerHTML || '';
      const end = Object.assign(document.createElement('div'), { id: 'clip-end', innerHTML: `${svg}<h1>Sweepy</h1><p>${title}</p><p>${line}</p><span class="url">sweepy.sh</span>` });
      cap.classList.remove('on'); cur.style.opacity = 0; document.body.append(end); await wait(30); end.classList.add('on');
    },
  };
})();
