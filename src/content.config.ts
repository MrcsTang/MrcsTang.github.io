import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const notes = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/notes" }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    section: z.enum(["course", "algorithm", "paper", "fragment"]),
    date: z.coerce.date().optional(),
    updatedAt: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    paperTitle: z.string().optional(),
    paperPdf: z.string().optional(),
    hasMermaid: z.boolean().default(false),
  }),
});

export const collections = { notes };
