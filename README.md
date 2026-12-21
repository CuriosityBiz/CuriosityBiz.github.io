# CuriosityBiz.github.io — Curiosity Labs

The showcase website for [CuriosityBiz](https://github.com/CuriosityBiz):
fun side projects built by Anish and Bowen — just building stuff for fun.

Built with [Docusaurus v3](https://docusaurus.io) (classic template, custom
Infima palette: primary `#2160fd`, orange accent `#f13e1b`, light bg
`#f9f9f9`, dark bg `#191919`, dark-mode default with a working toggle).

## Local development

```bash
npm ci          # install dependencies
npm start       # dev server at http://localhost:3000
npm run build   # production build into build/
npm run serve   # serve the production build locally
```

## Content map

- `src/pages/index.js` — homepage (hero + showcase grid)
- `src/data/projects.js` — the projects grid data; add an entry to grow the homepage
- `src/components/HomepageProjects/` — the cards grid component
- `docs/` — showcase write-ups (`mem-core.md`, `loci.md`)
- `src/css/custom.css` — design tokens (Infima variables)

## Deploy flow

1. Push to `main`.
2. `.github/workflows/deploy.yml` runs `npm ci` + `npm run build`, then deploys
   `build/` to GitHub Pages with the **official GitHub Pages Actions pattern**
   (`actions/upload-pages-artifact` + `actions/deploy-pages`, with
   `actions/configure-pages`) — the pattern documented in the Docusaurus
   deployment guide for Pages repos.
3. Pages source must be set to **GitHub Actions** (Settings → Pages → Build
   and deployment → Source). It can be enabled once via the API:

   ```bash
   gh api -X POST repos/CuriosityBiz/CuriosityBiz.github.io/pages \
     -f build_type=workflow
   ```

   or by hand in the repo settings if the API call is denied.

Live site: <https://curiositybiz.github.io>