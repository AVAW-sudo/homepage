# homepage

Personal site and technical blog of Jing Wang (王婧). Astro 5 static site: About page, Markdown/MDX posts,
interactive figures reused from the VideoGym project page.

## Run

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # static output in dist/
```

## Where things live

| What | File |
|---|---|
| Name, email, external links (GitHub, Scholar, …) | `src/config.ts` |
| About page content (bio, research, experience, papers, education, honors) | `src/data/profile.ts` |
| Colors, fonts, nav, buttons | `src/styles/global.css` |
| Article typography | `src/styles/prose.css` |
| Posts | `src/content/posts/*.md` or `*.mdx` |
| VideoGym widgets in posts | `src/components/vg/*.astro`, styles in `src/styles/vg.css` |

## Write a post

Add `src/content/posts/<slug>.md` (or `.mdx` to embed components):

```md
---
title: "标题"
description: "列表页和 RSS 里的一句话摘要"
summary: "文章顶部 TL;DR（可选）"
date: 2026-12-01
category: "Agentic RL"
tags: ["GRPO"]
lang: "zh-CN"        # or "en"
---
正文。行内公式 $x^2$，块公式 $$...$$，代码块自动高亮。
```

It appears at `/posts/<slug>/`, on the home page, in `/posts/` and in `rss.xml`.

## VideoGym widgets

`public/widgets/videogym/videogym.js` is generated from the VideoGym repo. After changing
`VideoGym/site/static/js/videogym.js`, run `npm run widgets` (set `VIDEOGYM_DIR` if the repo is not at `../VideoGym`).

## Deploy (GitHub Pages)

`.github/workflows/deploy.yml` builds and publishes on every push to `main`.
Name the repo `<user>.github.io` to serve at `https://<user>.github.io/`; any other name serves at `/<repo>/`
(the workflow sets the base path). Enable it once in *Settings → Pages → Source: GitHub Actions*.
