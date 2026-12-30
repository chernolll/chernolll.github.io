import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parse } from 'yaml';

// NOTES_DIR 只给测试用：笔记、错题和同桌都从那个目录读
const testDir = process.env.NOTES_DIR;

/** YAML 里写的是列表，按顺序编号当作 id；只有注释时当作空列表 */
const list = (name: string) =>
  file(`${testDir ?? 'src/content'}/${name}.yaml`, {
    parser: (text) => ((parse(text) ?? []) as object[]).map((item, i) => ({ ...item, id: String(i).padStart(4, '0') })),
  });
const text = z.string().trim().min(1);

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: testDir ?? './src/content/notes' }),
  schema: z.object({
    title: text,
    date: z.coerce.date(),
    summary: z.string().optional(),
    tags: z.array(text.regex(/^[^/?#%]+$/, '标签里不能有 / ? # %')).default([]),
    draft: z.boolean().default(false),
  }),
});

const mistakes = defineCollection({
  loader: list('mistakes'),
  schema: z.object({ title: text, date: z.coerce.date(), wrong: text, right: text }),
});

const friends = defineCollection({
  loader: list('friends'),
  schema: z.object({ name: text, url: z.string().regex(/^https?:\/\/\S+$/, '要写完整网址，以 https:// 开头'), note: z.string().optional() }),
});

export const collections = { notes, mistakes, friends };
