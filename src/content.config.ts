import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { languages } from "./site";
export const collections = {
  articles: defineCollection({
    loader: glob({
      pattern: "**/*.md",
      base: "./src/articles",
      generateId: ({ entry }) => entry.replace(/\.md$/, ""),
    }),
    schema: z.object({
      lang: z.enum(languages),
      title: z.string(),
      summary: z.string(),
      slug: z.string(),
      topic: z.string(),
      category: z.enum([
        "cv",
        "tracker",
        "letter",
        "tailor",
        "reminders",
        "assess",
      ]),
      tags: z.array(z.string()),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      source: z.url(),
    }),
  }),
};
