// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { fileURLToPath } from "node:url";

// On Windows, a build started from a lowercase drive (c:\, as some terminals report it) silently emits no CSS.
// Pin the project root with an upper-case drive letter so the build does not depend on the terminal.
const ROOT = fileURLToPath(new URL(".", import.meta.url)).replace(/^[a-z]:/, (d) => d.toUpperCase());

// SITE / BASE: for a user site (https://<user>.github.io) keep BASE = "/".
// For a project site (https://<user>.github.io/<repo>/) set BASE = "/<repo>/".
const SITE = process.env.SITE_URL ?? "https://example.github.io";
const BASE = process.env.BASE_PATH ?? "/";

export default defineConfig({
  root: ROOT,
  site: SITE,
  base: BASE,
  trailingSlash: "always",
  integrations: [mdx(), sitemap()],
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
    shikiConfig: { themes: { light: "github-light", dark: "github-dark" }, wrap: true },
  },
});
