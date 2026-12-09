# New Life 332

A standalone Astro edition of *New Life*, issue 332. The pages, Markdown
articles, and images are self-contained in this repository.

```sh
npm install
npm run dev
npm run build
```

The development server serves the issue at `http://localhost:3000/newlife/332/`.
The static production site is written to `dist/`.

To deploy the static site to Cloudflare Workers:

```sh
npm run build
npx wrangler deploy
```
