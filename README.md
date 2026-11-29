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
| Language toggle (EN / 中) | `src/components/T.astro`, `src/lib/i18n.ts`, script in `src/layouts/Base.astro` |

## English / 中文

The site chrome, home page and About page are bilingual; the EN / 中 button in the nav switches them in place.
Both languages are in the HTML and CSS shows the one matching `<html data-lang>`, so URLs stay the same.

- Text fields in `src/data/profile.ts` and nav labels in `src/config.ts` are `{ en, zh }`; a plain string reads the same in both.
- In a page, write `<T en="About" zh="关于" />` or `<T t={profile.role} />`. For a block element, put both versions side by side
  with `data-i18n="en"` / `data-i18n="zh"` on each.
- First visit follows the browser language; the choice is saved in `localStorage`. `?lang=zh` or `?lang=en` on any URL forces it.
- Posts keep their own language (`lang` in front matter); only the nav and footer around them switch.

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
