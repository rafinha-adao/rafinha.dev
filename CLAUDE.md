# rafinha.dev: notes for AI assistants

Personal site and CV of Rafael de Oliveira Adão, in Portuguese (`/`), English (`/en`) and Spanish (`/es`).
Astro 7 static output served by a Cloudflare Worker with static assets, same stack and layout as
`~/Dev/criarmeu.site` and `~/Dev/raduh/site`. Read `README.md` before larger changes; deploy steps are in
`docs/DEPLOY.md`.

## Hard rules

- **Static only.** No server code, forms or backends. Output is HTML, inline CSS, fonts, images, minimal inline JS.
- **One source for site and CV.** The YAML in `src/content/profile/` feeds the page, and the page's print
  stylesheet (`@media print` in `src/styles/global.css`) is the A4 CV. `npm run curriculo` prints it to the PDFs in
  `public/`. After any change to content, components, styles or config, run `npm run build && npm run curriculo`;
  each CV must stay one page (the script fails otherwise) and the build test fails on a stale PDF.
- **Three languages in sync.** Every content change goes to `pt.yaml`, `en.yaml` and `es.yaml`. Build tests compare
  companies, dates, links and images across languages.
- **Copy rules:**
  - no em dashes (the schema rejects them); short sentences;
  - no counts that go stale ("10.000 usuários"): use "milhares", "centenas", "dezenas";
  - public information only about employers, nothing internal;
  - company products (escritorio.ai, BluePex Cybersecurity Assessment) go in `projects.work` with the company as
    owner, never presented as his own;
  - never say he is looking for a job or open to offers.
- **E-mail is the main call to action** (hero, contact band, sticky bar), with the CV download next to it.
  WhatsApp, LinkedIn and GitHub are secondary links.
- **Strict CSP:** the build hashes every inline script into `script-src` in `dist/_headers`
  (`src/integrations/optimize-html.ts`). Never add inline event handlers or `javascript:` links. Cloudflare's
  Email Address Obfuscation, Rocket Loader and automatic Web Analytics injection must stay off.
- **Comments:** none, except a one-line why the code can't express.

## Where things live

- Content schema and limits: `src/content.config.ts`. Profile loader: `src/lib/profile.ts`.
- Business data: `src/config/site.ts`. Locales, CV paths, month names and interface copy: `src/config/i18n.ts`.
  Section anchors per language: `src/config/sections.ts`.
- Pages: `src/pages/[...lang].astro` (the three languages) and `src/pages/404.astro`. Crawl files are endpoints:
  `sitemap.xml.ts`, `robots.txt.ts`, `llms.txt.ts`, `og/[locale].png.ts`.
- SEO: head in `src/components/BaseHead.astro`, JSON-LD in `src/lib/schema.ts`, share images in `src/lib/og.ts`.
- Icons: `npm run icons` draws `public/favicon.*` and `public/apple-touch-icon.png` from `src/lib/logo.ts`.
- Imports use the `@/` alias, except in `tests/e2e` and `scripts/`.

## Commands

- `npm test` runs everything (unit, build, build tests, e2e); `npm run check` for types.
- `npm run test:lighthouse` and `npm run screenshots` need `npm run preview` running.
- `npm run deploy` builds, regenerates the PDFs, runs the build tests and deploys with wrangler.
