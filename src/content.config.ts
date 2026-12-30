import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const notes = defineCollection({
  // NOTES_DIR 只给测试用
  loader: glob({ pattern: '**/*.md', base: process.env.NOTES_DIR ?? './src/content/notes' }),
  schema: z.object({
    title: z.string().trim().min(1),
    date: z.coerce.date(),
    summary: z.string().optional(),
    tags: z.array(z.string().trim().min(1).regex(/^[^/?#%]+$/, '标签里不能有 / ? # %')).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { notes };
