import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Une page = un fichier Markdown de `src/content/pages/`. Le nom du fichier fait l'adresse.
const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string().min(1).max(70),
    description: z.string().min(1).max(160),
  }),
});

// Un article = un fichier Markdown de `src/content/blog/`. `draft: true` le garde hors du site.
const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().min(1).max(70),
    description: z.string().min(1).max(160),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { pages, blog };
