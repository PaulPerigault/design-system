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

export const collections = { pages };
