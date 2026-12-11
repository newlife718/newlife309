# New Life Astro Edition

A template for publishing *New Life* issues. Issue content and images live in
`public/newlife/<issue-folder>/`; the pages are generated from that folder's
Markdown files.

```sh
npm install
npm run dev
npm run build
```

The development server redirects to the latest issue. Its URL is derived from
the issue number in `markdown/issueinfo.md`; the static production site is
written to `dist/`.

To publish another issue, add or replace a numeric folder under
`public/newlife/`. Include `hero.jpg` and a `markdown` folder containing
`issueinfo.md`, `bibleVerses.md`, and one Markdown file per article. Article
files are discovered automatically and ordered by filename. An optional
`contact.md` creates a contact page. Image paths that start with
`/newlife/<number>/` are updated to match the issue folder automatically.

To deploy the static site to Cloudflare Workers:

```sh
npm run build
npx wrangler deploy
```
