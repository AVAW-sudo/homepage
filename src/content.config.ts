import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const posts = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    summary: z.string().optional(),       // TL;DR box at the top of the post
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    lang: z.string().default("zh-CN"),
    widgets: z.boolean().default(false),  // load the VideoGym interactive widgets
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
