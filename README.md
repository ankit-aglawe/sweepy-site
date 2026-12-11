<div align="center">
  <img src="assets/app-icon.png" width="96" alt="Sweepy logo">
  <h1>sweepy.sh</h1>
  <p><b>The website for <a href="https://github.com/ankit-aglawe/sweepy">Sweepy</a>, the free cleaner for AI coding tools.</b></p>
  <p>
    <a href="https://sweepy.sh"><b>Visit sweepy.sh</b></a> · <a href="https://sweepy.sh/demo.html">Live demo</a> · <a href="https://sweepy.sh/download.html">Download</a> · <a href="https://github.com/ankit-aglawe/sweepy">App repo</a>
  </p>
</div>

<p align="center">
  <a href="https://sweepy.sh"><img src=".github/home.webp" alt="The sweepy.sh home page: Your AI coding tools, tidied up, with the live Sweepy demo below" width="900"></a>
</p>

> [!NOTE]
> Looking for the app itself, its issues or its releases? They live in **[ankit-aglawe/sweepy](https://github.com/ankit-aglawe/sweepy)**. If Sweepy helps you, a ⭐ there helps other developers find it.

## What's here

A plain static site: hand-written HTML and CSS, no framework, no build step to serve it, no analytics or tracking scripts. GitHub Pages serves this repo as it is.

| File | What it is |
|---|---|
| `index.html` | Home page, with the live demo embedded |
| `download.html` | Picks the right file for the visitor's computer (`os.js`) and shows the latest release |
| `privacy.html` | What Sweepy does and doesn't collect (nothing) |
| `demo.html` | The real app UI running on a made-up scan, so you can click around without installing |
| `es/ fr/ de/ ja/ zh/ ko/` | The same pages in 6 more languages, generated from the English ones |
| `tools/` | Scripts that build the languages and the demo (not served) |

## Edit the site

Only edit the English pages (`index.html`, `download.html`, `privacy.html`), then rebuild the other languages:

```bash
node tools/build-lang.mjs            # writes /es /fr /de /ja /zh /ko, hreflang links, language switcher, sitemap
node tools/build-lang.mjs --missing  # new English text without a translation yet
```

New sentences go into `tools/i18n/<lang>.json`, one entry per sentence, then run the build again.

## Refresh the live demo

The demo is built from the app's own UI, with a realistic made-up scan instead of anyone's real computer:

```bash
node tools/sync-demo.mjs ../sweepy   # path to a checkout of the app repo
```

## Preview locally

```bash
python3 -m http.server 8000          # then open http://localhost:8000
```

## Deploy

Push to `main`. GitHub Pages publishes it to [sweepy.sh](https://sweepy.sh) (custom domain in `CNAME`, HTTPS on).

## License

Site content and design © 2026 Sweepy. The Sweepy app is open source under the MIT license in [its repo](https://github.com/ankit-aglawe/sweepy).
