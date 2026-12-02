# sweepy-site

Edit the English pages (index.html, download.html, privacy.html), then rebuild the other languages:

    node tools/build-lang.mjs            # writes /es /fr /de /ja /zh /ko, hreflang links, footer switcher, sitemap
    node tools/build-lang.mjs --missing  # new English text that needs translating (add it to tools/i18n/<lang>.json)

The live demo comes from the app: `node tools/sync-demo.mjs ../cleanmac`.
